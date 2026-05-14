from flask import Blueprint, request, jsonify
from functools import wraps
from datetime import datetime, timezone
from bson import ObjectId
import jwt as pyjwt

from app import db
from app.services.jwt_service import decode_token, is_blacklisted

notifications_bp = Blueprint("notifications", __name__)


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
        except (pyjwt.ExpiredSignatureError, pyjwt.InvalidTokenError):
            return jsonify({"error": "Invalid token"}), 401
        request.user_id = payload["sub"]
        return f(*args, **kwargs)
    return decorated


def _serialize_notif(n: dict) -> dict:
    n = dict(n)
    n["_id"] = str(n["_id"])
    if n.get("createdAt") and not isinstance(n["createdAt"], str):
        n["createdAt"] = n["createdAt"].isoformat()
    return n


@notifications_bp.post("/push-token")
@jwt_required
def save_push_token():
    data = request.get_json(silent=True) or {}
    token = data.get("token", "").strip()
    if not token:
        return jsonify({"error": "token required"}), 400

    db.users.update_one(
        {"_id": ObjectId(request.user_id)},
        {"$set": {"pushToken": token, "pushTokenUpdatedAt": datetime.now(timezone.utc)}},
    )
    return jsonify({"saved": True}), 200


@notifications_bp.get("/notifications")
@jwt_required
def list_notifications():
    notifs = list(
        db.notifications.find({"userId": request.user_id})
        .sort("createdAt", -1)
        .limit(50)
    )
    return jsonify([_serialize_notif(n) for n in notifs]), 200


@notifications_bp.post("/notifications/<notif_id>/read")
@jwt_required
def mark_read(notif_id: str):
    try:
        oid = ObjectId(notif_id)
    except Exception:
        return jsonify({"error": "Invalid ID"}), 400
    db.notifications.update_one(
        {"_id": oid, "userId": request.user_id},
        {"$set": {"read": True, "readAt": datetime.now(timezone.utc)}},
    )
    return jsonify({"read": True}), 200


@notifications_bp.delete("/notifications/read-all")
@jwt_required
def mark_all_read():
    db.notifications.update_many(
        {"userId": request.user_id, "read": False},
        {"$set": {"read": True, "readAt": datetime.now(timezone.utc)}},
    )
    return jsonify({"done": True}), 200


@notifications_bp.get("/notifications/unread-count")
@jwt_required
def unread_count():
    count = db.notifications.count_documents({"userId": request.user_id, "read": False})
    return jsonify({"count": count}), 200
