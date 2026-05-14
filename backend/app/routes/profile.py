from flask import Blueprint, request, jsonify
from functools import wraps
import jwt as pyjwt
from bson import ObjectId

from app.services.jwt_service import decode_token, is_blacklisted
from app.services.gtcs_engine import calculate_gtcs

profile_bp = Blueprint("profile", __name__)


def jwt_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth = request.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return jsonify({"error": "Missing token"}), 401
        token = auth.split(" ", 1)[1]
        if is_blacklisted(token):
            return jsonify({"error": "Token revoked"}), 401
        try:
            payload = decode_token(token)
        except pyjwt.ExpiredSignatureError:
            return jsonify({"error": "Token expired"}), 401
        except pyjwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401
        request.user_id = payload["sub"]
        return f(*args, **kwargs)
    return decorated


@profile_bp.get("/gtcs")
@jwt_required
def get_gtcs():
    from app import db

    user = db.users.find_one({"_id": ObjectId(request.user_id)})
    passport = db.passports.find_one({"userId": request.user_id})
    if not passport or not user:
        return jsonify({"error": "Passport not found"}), 404

    result = calculate_gtcs(passport, user, db)
    return jsonify(result), 200
