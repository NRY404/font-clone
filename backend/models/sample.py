from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, JSON
from sqlalchemy.sql import func
from database import Base

class HandwritingSample(Base):
    __tablename__ = "handwriting_samples"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    character = Column(String(10), nullable=False)
    image_path = Column(String, nullable=False)
    status = Column(String(20), default="pending")
    metadata = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class FontModel(Base):
    __tablename__ = "font_models"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    model_path = Column(String)
    status = Column(String(20), default="training")
    trained_chars = Column(JSON)
    feature_vector = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class GenerationTask(Base):
    __tablename__ = "generation_tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    text = Column(String, nullable=False)
    output_path = Column(String)
    status = Column(String(20), default="pending")
    style_params = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))