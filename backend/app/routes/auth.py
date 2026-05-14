from flask import Blueprint, request, jsonify
import bcrypt
from bson import ObjectId
import jwt as pyjwt

from app import db
from app.models.user import new_user, user_to_dict
from app.models.passport import new_passport, passport_to_dict
from app.services.jwt_service import (
    create_access_token,
    create_refresh_token,
    decode_token,
    blacklist_token,
    is_blacklisted,
)

auth_bp = Blueprint("auth", __name__)


def _require_json(*fields):
    data = request.get_json(silent=True) or {}
    missing = [f for f in fields if not data.get(f)]
    if missing:
        return None, (jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400)
    return data, None


# ── Register ──────────────────────────────────────────────────────────────────
@auth_bp.post("/register")
def register():
    data, err = _require_json("fullName", "email", "password", "dateOfBirth", "nationality", "phone")
    if err:
        return err

    if db.users.find_one({"email": data["email"].lower().strip()}):
        return jsonify({"error": "Email already registered"}), 409

    password_hash = bcrypt.hashpw(data["password"].encode(), bcrypt.gensalt()).decode()
    user_doc = new_user(
        email=data["email"],
        password_hash=password_hash,
        full_name=data["fullName"],
        date_of_birth=data["dateOfBirth"],
        nationality=data["nationality"],
        phone=data["phone"],
    )
    result = db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)

    passport_doc = new_passport(user_id, data["nationality"])
    db.passports.insert_one(passport_doc)

    return jsonify({
        "userId": user_id,
        "passportId": passport_doc["passportId"],
        "accessToken": create_access_token(user_id),
        "refreshToken": create_refresh_token(user_id),
        "user": user_to_dict({**user_doc, "_id": result.inserted_id}),
    }), 201


# ── Login ─────────────────────────────────────────────────────────────────────
@auth_bp.post("/login")
def login():
    data, err = _require_json("email", "password")
    if err:
        return err

    user = db.users.find_one({"email": data["email"].lower().strip()})
    if not user or not bcrypt.checkpw(data["password"].encode(), user["passwordHash"].encode()):
        return jsonify({"error": "Invalid email or password"}), 401

    user_id = str(user["_id"])
    return jsonify({
        "accessToken": create_access_token(user_id),
        "refreshToken": create_refresh_token(user_id),
        "user": user_to_dict(user),
    }), 200


# ── Refresh ───────────────────────────────────────────────────────────────────
@auth_bp.post("/refresh")
def refresh():
    data = request.get_json(silent=True) or {}
    token = data.get("refreshToken")
    if not token:
        return jsonify({"error": "refreshToken required"}), 400

    if is_blacklisted(token):
        return jsonify({"error": "Token revoked"}), 401

    try:
        payload = decode_token(token)
    except pyjwt.ExpiredSignatureError:
        return jsonify({"error": "Token expired"}), 401
    except pyjwt.InvalidTokenError:
        return jsonify({"error": "Invalid token"}), 401

    if payload.get("type") != "refresh":
        return jsonify({"error": "Not a refresh token"}), 400

    return jsonify({"accessToken": create_access_token(payload["sub"])}), 200


# ── Logout ────────────────────────────────────────────────────────────────────
@auth_bp.post("/logout")
def logout():
    data = request.get_json(silent=True) or {}
    token = data.get("refreshToken")
    if token:
        blacklist_token(token)
    return jsonify({"message": "Logged out"}), 200
