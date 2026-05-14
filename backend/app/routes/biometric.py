from flask import Blueprint, request, jsonify
from functools import wraps
import jwt as pyjwt

from app import db
from app.extensions import limiter
from app.services.jwt_service import decode_token, is_blacklisted
from app.services.biometric_service import process_face_image, store_face_hash, store_fingerprint_token

biometric_bp = Blueprint("biometric", __name__)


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


# ── Face ──────────────────────────────────────────────────────────────────────
@biometric_bp.post("/face")
@jwt_required
@limiter.limit("3 per hour")
def enroll_face():
    data       = request.get_json(silent=True) or {}
    image_b64  = data.get("imageBase64")
    if not image_b64:
        return jsonify({"error": "imageBase64 required"}), 400
    try:
        face_hash = process_face_image(image_b64)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    store_face_hash(request.user_id, face_hash)
    return jsonify({"faceHash": face_hash, "status": "verified"}), 200


# ── Fingerprint ───────────────────────────────────────────────────────────────
@biometric_bp.post("/fingerprint")
@jwt_required
@limiter.limit("10 per hour")
def enroll_fingerprint():
    data         = request.get_json(silent=True) or {}
    device_token = data.get("deviceToken")
    if not device_token:
        return jsonify({"error": "deviceToken required"}), 400
    store_fingerprint_token(request.user_id, device_token)
    return jsonify({"status": "enrolled"}), 200
