import os
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from database import get_db
from models.user import User
from models.sample import HandwritingSample, FontModel, GenerationTask
from api.auth import get_current_user
from config import settings
from services.font_generator import generate_handwriting_image
from uuid import uuid4
from pydantic import BaseModel

router = APIRouter(prefix="/generation", tags=["generation"])

class GenerateRequest(BaseModel):
    text: str
    style_params: dict = None

@router.post("/generate")
async def generate_text(
    request: GenerateRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    font_model = db.query(FontModel).filter(FontModel.user_id == current_user.id).first()
    
    if not font_model or font_model.status != "completed":
        raise HTTPException(status_code=400, detail="No trained font model found")
    
    task = GenerationTask(
        user_id=current_user.id,
        text=request.text,
        status="pending",
        style_params=request.style_params or {}
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    
    background_tasks.add_task(
        process_generation_task,
        task.id,
        request.text,
        font_model,
        request.style_params or {}
    )
    
    return {"task_id": task.id, "status": "processing"}

@router.get("/tasks/{task_id}")
def get_task_status(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(GenerationTask).filter(
        GenerationTask.id == task_id,
        GenerationTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    result = {
        "id": task.id,
        "text": task.text,
        "status": task.status,
        "created_at": task.created_at,
        "completed_at": task.completed_at
    }
    
    if task.status == "completed" and task.output_path:
        result["download_url"] = f"/api/v1/generation/download/{task.id}"
    
    return result

@router.get("/download/{task_id}")
async def download_generated_image(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(GenerationTask).filter(
        GenerationTask.id == task_id,
        GenerationTask.user_id == current_user.id
    ).first()
    
    if not task or not task.output_path or not os.path.exists(task.output_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    from fastapi.responses import FileResponse
    return FileResponse(task.output_path, media_type="image/png")

def process_generation_task(task_id: int, text: str, font_model: FontModel, style_params: dict):
    from database import SessionLocal
    db = SessionLocal()
    
    try:
        task = db.query(GenerationTask).filter(GenerationTask.id == task_id).first()
        if not task:
            return
        
        task.status = "processing"
        db.commit()
        
        output_dir = os.path.join(settings.generated_dir, str(font_model.user_id))
        os.makedirs(output_dir, exist_ok=True)
        
        output_path = os.path.join(output_dir, f"{task_id}_output.png")
        generate_handwriting_image(text, font_model, output_path, style_params)
        
        task.status = "completed"
        task.output_path = output_path
        from datetime import datetime
        task.completed_at = datetime.utcnow()
        db.commit()
    except Exception as e:
        task = db.query(GenerationTask).filter(GenerationTask.id == task_id).first()
        if task:
            task.status = "failed"
            db.commit()
    finally:
        db.close()