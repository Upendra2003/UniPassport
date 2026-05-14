from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId


def new_user(
    email: str,
    password_hash: str,
    full_name: str,
    date_of_birth: str,
    nationality: str,
    phone: str,
) -> dict:
    return {
        "email": email.lower().strip(),
        "passwordHash": password_hash,
        "fullName": full_name.strip(),
        "dateOfBirth": date_of_birth,
        "nationality": nationality,
        "phone": phone,
        "createdAt": datetime.now(timezone.utc),
        "isVerified": False,
    }


def user_to_dict(user: dict) -> dict:
    return {
        "userId": str(user["_id"]),
        "email": user["email"],
        "fullName": user["fullName"],
        "dateOfBirth": user["dateOfBirth"],
        "nationality": user["nationality"],
        "phone": user["phone"],
        "isVerified": user["isVerified"],
    }
