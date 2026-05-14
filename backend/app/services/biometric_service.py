import base64
from app.utils.crypto import sha256_b64
from app import db


def process_face_image(image_base64: str) -> str:
    """Decode base64 image, return SHA-256 hex digest. Never persists raw image."""
    try:
        image_bytes = base64.b64decode(image_base64)
    except Exception:
        raise ValueError("Invalid base64 image data")
    return sha256_b64(image_bytes)


def store_face_hash(user_id: str, face_hash: str) -> None:
    db.passports.update_one(
        {"userId": user_id},
        {"$set": {"biometricHash": face_hash, "status": "pending_fingerprint"}},
    )


def store_fingerprint_token(user_id: str, device_token: str) -> None:
    token_hash = sha256_b64(device_token.encode())
    db.passports.update_one(
        {"userId": user_id},
        {"$set": {"fingerprintToken": token_hash, "status": "active"}},
    )
