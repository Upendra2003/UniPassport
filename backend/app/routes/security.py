from flask import Blueprint, request, jsonify
from functools import wraps
from datetime import datetime, timezone
import jwt as pyjwt

from app import db
from app.services.jwt_service import decode_token, is_blacklisted

security_bp = Blueprint("security", __name__)

ALERT_TYPES = {"jailbreak_detected", "screenshot_attempt", "suspicious_activity", "multiple_fail"}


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


@security_bp.post("/alert")
@jwt_required
def security_alert():
    data = request.get_json(silent=True) or {}
    alert_type = data.get("type", "unknown")
    details = data.get("details", {})

    db.security_alerts.insert_one({
        "userId": request.user_id,
        "type": alert_type,
        "details": details,
        "ip": request.remote_addr,
        "userAgent": request.headers.get("User-Agent", ""),
        "createdAt": datetime.now(timezone.utc),
    })

    # If jailbreak detected, flag the user account
    if alert_type == "jailbreak_detected":
        db.users.update_one(
            {"_id": __import__("bson").ObjectId(request.user_id)},
            {"$set": {"securityFlags.jailbreakDetected": True,
                      "securityFlags.flaggedAt": datetime.now(timezone.utc)}},
        )

    return jsonify({"logged": True}), 200
