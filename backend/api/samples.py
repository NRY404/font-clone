import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from database import get_db
from models.user import User
from models.sample import HandwritingSample
from api.auth import get_current_user
from utils.image_processing import preprocess_image
from config import settings
from uuid import uuid4

router = APIRouter(prefix="/samples", tags=["samples"])

@router.post("/upload")
async def upload_sample(
    character: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_extensions = {"jpg", "jpeg", "png", "bmp"}
    file_ext = file.filename.split(".")[-1].lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Invalid file format")
    
    user_dir = os.path.join(settings.upload_dir, str(current_user.id))
    os.makedirs(user_dir, exist_ok=True)
    
    file_id = str(uuid4())
    original_path = os.path.join(user_dir, f"{file_id}_original.{file_ext}")
    processed_path = os.path.join(user_dir, f"{file_id}_processed.png")
    
    with open(original_path, "wb") as f:
        f.write(await file.read())
    
    if not preprocess_image(original_path, processed_path):
        raise HTTPException(status_code=500, detail="Image processing failed")
    
    sample = HandwritingSample(
        user_id=current_user.id,
        character=character,
        image_path=processed_path,
        status="processed"
    )
    db.add(sample)
    db.commit()
    db.refresh(sample)
    
    return {"id": sample.id, "character": sample.character, "status": sample.status}

@router.get("/")
def get_samples(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    samples = db.query(HandwritingSample).filter(HandwritingSample.user_id == current_user.id).all()
    return [{"id": s.id, "character": s.character, "status": s.status, "created_at": s.created_at} for s in samples]

@router.delete("/{sample_id}")
def delete_sample(sample_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    sample = db.query(HandwritingSample).filter(
        HandwritingSample.id == sample_id,
        HandwritingSample.user_id == current_user.id
    ).first()
    
    if not sample:
        raise HTTPException(status_code=404, detail="Sample not found")
    
    if os.path.exists(sample.image_path):
        os.remove(sample.image_path)
    
    db.delete(sample)
    db.commit()
    return {"message": "Sample deleted successfully"}