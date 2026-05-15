import os
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from database import get_db
from models.user import User
from models.sample import HandwritingSample, FontModel
from api.auth import get_current_user
from config import settings
from services.font_generator import train_font_model
from uuid import uuid4

router = APIRouter(prefix="/models", tags=["models"])

@router.post("/train")
async def train_model(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    samples = db.query(HandwritingSample).filter(HandwritingSample.user_id == current_user.id).all()
    
    if len(samples) < 50:
        raise HTTPException(status_code=400, detail="至少需要50个手写样本才能训练模型")
    
    existing_model = db.query(FontModel).filter(FontModel.user_id == current_user.id).first()
    if existing_model and existing_model.status == "training":
        raise HTTPException(status_code=400, detail="已有模型正在训练中")
    
    model = FontModel(
        user_id=current_user.id,
        status="training",
        trained_chars=[s.character for s in samples]
    )
    db.add(model)
    db.commit()
    db.refresh(model)
    
    background_tasks.add_task(
        process_training_task,
        model.id,
        [s.image_path for s in samples],
        [s.character for s in samples]
    )
    
    return {"model_id": model.id, "status": "training", "sample_count": len(samples)}

@router.get("/")
def get_models(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    models = db.query(FontModel).filter(FontModel.user_id == current_user.id).all()
    return [{"id": m.id, "status": m.status, "created_at": m.created_at, "updated_at": m.updated_at} for m in models]

@router.get("/{model_id}")
def get_model(model_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    model = db.query(FontModel).filter(
        FontModel.id == model_id,
        FontModel.user_id == current_user.id
    ).first()
    
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    
    return {
        "id": model.id,
        "status": model.status,
        "trained_chars": model.trained_chars,
        "created_at": model.created_at,
        "updated_at": model.updated_at
    }

def process_training_task(model_id: int, sample_paths: list, characters: list):
    from database import SessionLocal
    db = SessionLocal()
    
    try:
        model = db.query(FontModel).filter(FontModel.id == model_id).first()
        if not model:
            return
        
        model_dir = os.path.join(settings.model_dir, str(model.user_id))
        os.makedirs(model_dir, exist_ok=True)
        
        model_path = os.path.join(model_dir, f"font_model_{model_id}.pth")
        feature_vector = train_font_model(sample_paths, characters, model_path)
        
        model.model_path = model_path
        model.status = "completed"
        model.feature_vector = feature_vector
        from datetime import datetime
        model.updated_at = datetime.utcnow()
        db.commit()
    except Exception as e:
        model = db.query(FontModel).filter(FontModel.id == model_id).first()
        if model:
            model.status = "failed"
            db.commit()
    finally:
        db.close()