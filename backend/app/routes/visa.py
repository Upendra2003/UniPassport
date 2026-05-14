from flask import Blueprint, request, jsonify, current_app
from functools import wraps
from bson import ObjectId
from datetime import datetime, timezone, timedelta
import jwt as pyjwt
import base64, os, uuid

from app.extensions import limiter
from app.services.jwt_service import decode_token, is_blacklisted
from app.services.gtcs_engine import calculate_gtcs
from app.models.visa import new_visa

visa_bp = Blueprint("visa", __name__)

UPLOADS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)

GTCS_MINIMUMS = {"JP": 70, "DE": 65, "AE": 60, "US": 75, "GB": 65, "IN": 0}
REQUIRED_DOCS = {
    "JP": ["Return Ticket", "Hotel Booking", "Bank Statement"],
    "DE": ["Travel Insurance", "Bank Statement", "Invitation Letter"],
    "AE": ["Sponsor Letter", "Employment Proof", "Bank Statement"],
    "US": ["Bank Statement", "Employment Letter", "Travel Itinerary"],
    "GB": ["Bank Statement", "Accommodation Proof", "Travel History"],
    "IN": ["ID Proof", "Address Proof"],
}
PROCESSING_DAYS = {"JP": 7, "DE": 10, "AE": 3, "US": 14, "GB": 8, "IN": 2}
STAY_DURATIONS = {"Tourism": 30, "Business": 60, "Education": 180, "Medical": 90}
COUNTRY_LABELS = {"JP": "Japan", "DE": "Germany", "AE": "UAE", "US": "United States", "GB": "United Kingdom", "IN": "India"}
COUNTRY_FLAGS = {"JP": "🇯🇵", "DE": "🇩🇪", "AE": "🇦🇪", "US": "🇺🇸", "GB": "🇬🇧", "IN": "🇮🇳"}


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


def _serialize(v: dict) -> dict:
    v = dict(v)
    v["_id"] = str(v["_id"])
    for k in ("issueDate", "expiryDate", "createdAt", "updatedAt"):
        if v.get(k) and not isinstance(v[k], str):
            v[k] = v[k].isoformat()
    if v.get("expiryDate") and v.get("status") == "approved":
        try:
            expiry = datetime.fromisoformat(v["expiryDate"].replace("Z", "+00:00"))
            v["daysRemaining"] = max(0, (expiry - datetime.now(timezone.utc)).days)
        except Exception:
            v["daysRemaining"] = None
    else:
        v["daysRemaining"] = v.get("daysRemaining")
    v["flag"] = COUNTRY_FLAGS.get(v.get("destinationCountry", ""), "🌍")
    return v


# ── POST /visa/apply ──────────────────────────────────────────────────────────

@visa_bp.post("/apply")
@jwt_required
@limiter.limit("10 per day")
def apply_visa():
    from app import db
    data = request.get_json(silent=True) or {}
    country_code = (data.get("destinationCountry") or "").upper()
    visa_type = data.get("visaType", "")

    if not country_code or not visa_type:
        return jsonify({"error": "destinationCountry and visaType required"}), 400

    passport = db.passports.find_one({"userId": request.user_id})
    if not passport:
        return jsonify({"error": "Passport not found"}), 404

    user       = db.users.find_one({"_id": __import__("bson").ObjectId(request.user_id)})
    gtcs_data  = calculate_gtcs(passport, user or {}, db)
    gtcs_score = gtcs_data["score"]
    min_score  = GTCS_MINIMUMS.get(country_code, 50)
    if gtcs_score < min_score:
        return jsonify({"error": f"GTCS score {gtcs_score} below minimum {min_score} required for {COUNTRY_LABELS.get(country_code, country_code)}"}), 422

    stay = STAY_DURATIONS.get(visa_type, 30)
    days = PROCESSING_DAYS.get(country_code, 7)
    label = COUNTRY_LABELS.get(country_code, country_code)
    required = REQUIRED_DOCS.get(country_code, [])
    doc_list = [{"type": d, "url": None, "verified": False, "uploadedAt": None} for d in required]

    visa_doc = new_visa(
        passport_id=passport["passportId"],
        user_id=request.user_id,
        destination_country=country_code,
        country_label=label,
        visa_type=visa_type,
        documents=doc_list,
        gtcs_score=gtcs_score,
        stay_duration=stay,
        processing_days=days,
    )
    result = db.visas.insert_one(visa_doc)

    return jsonify({
        "visaId": str(result.inserted_id),
        "status": "pending",
        "estimatedProcessingDays": days,
        "passportId": passport["passportId"],
    }), 201


# ── GET /visa/list ────────────────────────────────────────────────────────────

@visa_bp.get("/list")
@jwt_required
def list_visas():
    from app import db
    visas = list(db.visas.find({"userId": request.user_id}).sort("createdAt", -1))
    return jsonify([_serialize(v) for v in visas]), 200


# ── GET /visa/:id ─────────────────────────────────────────────────────────────

@visa_bp.get("/<visa_id>")
@jwt_required
def get_visa(visa_id):
    from app import db
    try:
        oid = ObjectId(visa_id)
    except Exception:
        return jsonify({"error": "Invalid visa ID"}), 400
    visa = db.visas.find_one({"_id": oid, "userId": request.user_id})
    if not visa:
        return jsonify({"error": "Visa not found"}), 404
    return jsonify(_serialize(visa)), 200


# ── POST /visa/upload-document ────────────────────────────────────────────────

@visa_bp.post("/upload-document")
@jwt_required
def upload_document():
    from app import db
    data = request.get_json(silent=True) or {}
    visa_id = data.get("visaId")
    doc_type = data.get("documentType")
    file_b64 = data.get("fileBase64", "")
    file_name = data.get("fileName", "document.jpg")

    if not visa_id or not doc_type:
        return jsonify({"error": "visaId and documentType required"}), 400

    try:
        oid = ObjectId(visa_id)
    except Exception:
        return jsonify({"error": "Invalid visa ID"}), 400

    visa = db.visas.find_one({"_id": oid, "userId": request.user_id})
    if not visa:
        return jsonify({"error": "Visa not found"}), 404

    ext = file_name.rsplit(".", 1)[-1] if "." in file_name else "jpg"
    saved_name = f"{uuid.uuid4().hex}.{ext}"
    if file_b64:
        try:
            with open(os.path.join(UPLOADS_DIR, saved_name), "wb") as f:
                f.write(base64.b64decode(file_b64))
        except Exception:
            pass

    url = f"/visa/documents/{saved_name}"
    now = datetime.now(timezone.utc)

    db.visas.update_one(
        {"_id": oid, "documents.type": doc_type},
        {"$set": {"documents.$.url": url, "documents.$.uploadedAt": now.isoformat(), "updatedAt": now}},
    )
    return jsonify({"url": url, "verified": False}), 200


# ── DELETE /visa/:id/cancel ───────────────────────────────────────────────────

@visa_bp.delete("/<visa_id>/cancel")
@jwt_required
def cancel_visa(visa_id):
    from app import db
    try:
        oid = ObjectId(visa_id)
    except Exception:
        return jsonify({"error": "Invalid visa ID"}), 400
    visa = db.visas.find_one({"_id": oid, "userId": request.user_id})
    if not visa:
        return jsonify({"error": "Visa not found"}), 404
    if visa["status"] not in ("pending",):
        return jsonify({"error": "Only pending visas can be cancelled"}), 422
    now = datetime.now(timezone.utc)
    db.visas.update_one(
        {"_id": oid},
        {
            "$set": {"status": "cancelled", "updatedAt": now},
            "$push": {"approvalHistory": {"action": "cancelled", "by": "applicant", "timestamp": now.isoformat(), "note": "Cancelled by applicant"}},
        },
    )
    return jsonify({"status": "cancelled"}), 200
