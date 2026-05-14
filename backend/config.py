import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017/adaptive_passport")
    JWT_SECRET = os.environ.get("JWT_SECRET", "change-me-in-production")
    JWT_ACCESS_EXPIRES = int(os.environ.get("JWT_ACCESS_EXPIRES", 3600))       # 1 hour
    JWT_REFRESH_EXPIRES = int(os.environ.get("JWT_REFRESH_EXPIRES", 2592000))  # 30 days
    CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*")
