import re
from flask import Blueprint, request, jsonify
import bcrypt
from bson import ObjectId
import jwt as pyjwt
from marshmallow import Schema, fields, validate, validates, ValidationError

from app import db
from app.extensions import limiter
from app.models.user import new_user, user_to_dict
from app.models.passport import new_passport
from app.services.jwt_service import (
    create_access_token,
    create_refresh_token,
    decode_token,
    blacklist_token,
    is_blacklisted,
)

auth_bp = Blueprint("auth", __name__)


# ── Marshmallow schemas ───────────────────────────────────────────────────────

class RegisterSchema(Schema):
    fullName  = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    email     = fields.Email(required=True)
    password  = fields.Str(required=True, validate=validate.Length(min=8, max=128))
    dateOfBirth = fields.Str(required=True)
    nationality = fields.Str(required=True, validate=validate.Length(equal=2))
    phone     = fields.Str(required=True, validate=validate.Length(min=7, max=20))

    @validates("dateOfBirth")
    def validate_dob(self, value):
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", value):
            raise ValidationError("Must be YYYY-MM-DD")

    @validates("phone")
    def validate_phone(self, value):
        if not re.match(r"^\+?[\d\s\-(). ]{7,20}$", value):
            raise ValidationError("Invalid phone format")


class LoginSchema(Schema):
    email    = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=1, max=128))


def _validate(schema_cls, data: dict):
    errors = schema_cls().validate(data)
    if errors:
        field_errors = [
            {"field": k, "message": (v[0] if isinstance(v, list) else str(v))}
            for k, v in errors.items()
        ]
        return None, (jsonify({"errors": field_errors}), 422)
    return schema_cls().load(data), None


# ── Register ──────────────────────────────────────────────────────────────────
@auth_bp.post("/register")
@limiter.limit("10 per hour")
def register():
    data, err = _validate(RegisterSchema, request.get_json(silent=True) or {})
    if err:
        return err

    if db.users.find_one({"email": data["email"].lower().strip()}):
        return jsonify({"error": "Email already registered"}), 409

    pw_hash = bcrypt.hashpw(data["password"].encode(), bcrypt.gensalt()).decode()
    user_doc = new_user(
        email=data["email"],
        password_hash=pw_hash,
        full_name=data["fullName"],
        date_of_birth=data["dateOfBirth"],
        nationality=data["nationality"],
        phone=data["phone"],
    )
    result   = db.users.insert_one(user_doc)
    user_id  = str(result.inserted_id)
    passport_doc = new_passport(user_id, data["nationality"])
    db.passports.insert_one(passport_doc)

    return jsonify({
        "userId":       user_id,
        "passportId":   passport_doc["passportId"],
        "accessToken":  create_access_token(user_id),
        "refreshToken": create_refresh_token(user_id),
        "user":         user_to_dict({**user_doc, "_id": result.inserted_id}),
    }), 201


# ── Login ─────────────────────────────────────────────────────────────────────
@auth_bp.post("/login")
@limiter.limit("5 per minute")
def login():
    data, err = _validate(LoginSchema, request.get_json(silent=True) or {})
    if err:
        return err

    user = db.users.find_one({"email": data["email"].lower().strip()})
    if not user or not bcrypt.checkpw(data["password"].encode(), user["passwordHash"].encode()):
        return jsonify({"error": "Invalid email or password"}), 401

    user_id = str(user["_id"])
    return jsonify({
        "accessToken":  create_access_token(user_id),
        "refreshToken": create_refresh_token(user_id),
        "user":         user_to_dict(user),
    }), 200


# ── Refresh ───────────────────────────────────────────────────────────────────
@auth_bp.post("/refresh")
@limiter.limit("30 per minute")
def refresh():
    data  = request.get_json(silent=True) or {}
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
    if token := data.get("refreshToken"):
        blacklist_token(token)
    return jsonify({"message": "Logged out"}), 200
