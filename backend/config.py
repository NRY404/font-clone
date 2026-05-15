from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    app_name: str = "AI手写体复刻系统"
    api_prefix: str = "/api/v1"
    secret_key: str = "your-secret-key-here-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    database_url: str = "sqlite:///./font_clone.db"
    redis_url: str = "redis://localhost:6379/0"
    upload_dir: str = "../data/uploads"
    generated_dir: str = "../data/generated"
    model_dir: str = "../data/models"

    class Config:
        env_file = ".env"

settings = Settings()