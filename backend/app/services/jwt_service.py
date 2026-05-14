import jwt
import time
from flask import current_app
from app import db


def _secret() -> str:
    return current_app.config["JWT_SECRET"]


def create_access_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "type": "access",
        "iat": int(time.time()),
        "exp": int(time.time()) + current_app.config["JWT_ACCESS_EXPIRES"],
    }
    return jwt.encode(payload, _secret(), algorithm="HS256")


def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "type": "refresh",
        "iat": int(time.time()),
        "exp": int(time.time()) + current_app.config["JWT_REFRESH_EXPIRES"],
    }
    return jwt.encode(payload, _secret(), algorithm="HS256")


def decode_token(token: str) -> dict:
    return jwt.decode(token, _secret(), algorithms=["HS256"])


def blacklist_token(token: str) -> None:
    db.token_blacklist.insert_one({"token": token})


def is_blacklisted(token: str) -> bool:
    return db.token_blacklist.find_one({"token": token}) is not None
