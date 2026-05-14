from flask import Blueprint, request, jsonify
from datetime import datetime, timezone

from app import db

errors_bp = Blueprint("errors", __name__)


@errors_bp.post("/report")
def report_error():
    data = request.get_json(silent=True) or {}
    db.error_reports.insert_one({
        "message": str(data.get("message", ""))[:500],
        "stack": str(data.get("stack", ""))[:2000],
        "screen": data.get("screen"),
        "userId": data.get("userId"),
        "platform": data.get("platform"),
        "appVersion": data.get("appVersion"),
        "ip": request.remote_addr,
        "createdAt": datetime.now(timezone.utc),
    })
    return jsonify({"received": True}), 200
