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


def _iso(val):
    if val is None:
        return None
    return val if isinstance(val, str) else val.isoformat()


# ── GET /profile/me ───────────────────────────────────────────────────────────

@profile_bp.get("/me")
@jwt_required
def get_profile():
    from app import db

    user     = db.users.find_one({"_id": ObjectId(request.user_id)})
    passport = db.passports.find_one({"userId": request.user_id})
    if not user or not passport:
        return jsonify({"error": "Not found"}), 404

    travel = []
    for entry in passport.get("travelHistory", []):
        travel.append({
            "country":      entry.get("country", ""),
            "countryLabel": entry.get("countryLabel", ""),
            "flag":         entry.get("flag", ""),
            "visaType":     entry.get("visaType", ""),
            "entryDate":    entry.get("entryDate", ""),
            "exitDate":     entry.get("exitDate", ""),
            "nightsStayed": entry.get("nightsStayed", 0),
            "port":         entry.get("port", ""),
            "status":       entry.get("status", "completed"),
        })

    return jsonify({
        "user": {
            "userId":      str(user["_id"]),
            "fullName":    user["fullName"],
            "email":       user["email"],
            "dateOfBirth": user["dateOfBirth"],
            "nationality": user["nationality"],
            "phone":       user.get("phone", ""),
            "homeAddress": user.get("homeAddress", ""),
        },
        "passport": {
            "passportId":      passport["passportId"],
            "type":            passport.get("type", "ordinary"),
            "status":          passport.get("status", "active"),
            "issueDate":       _iso(passport["issueDate"]),
            "expiryDate":      _iso(passport["expiryDate"]),
            "hasFace":         bool(passport.get("biometricHash")),
            "hasFingerprint":  bool(passport.get("fingerprintToken")),
        },
        "biometricStatus": {
            "faceVerified":       bool(passport.get("biometricHash")),
            "fingerprintEnrolled": bool(passport.get("fingerprintToken")),
            "lastVerified":       _iso(passport.get("lastBiometricAt")),
        },
        "travelHistory": sorted(travel, key=lambda x: x.get("entryDate", ""), reverse=True),
    }), 200


# ── PUT /profile/me ───────────────────────────────────────────────────────────

@profile_bp.put("/me")
@jwt_required
def update_profile():
    from app import db

    data    = request.get_json(silent=True) or {}
    allowed = {"fullName", "phone", "homeAddress"}
    updates = {
        k: v.strip()
        for k, v in data.items()
        if k in allowed and isinstance(v, str) and v.strip()
    }

    if not updates:
        return jsonify({"error": "No valid fields to update"}), 400

    db.users.update_one({"_id": ObjectId(request.user_id)}, {"$set": updates})

    user = db.users.find_one({"_id": ObjectId(request.user_id)})
    return jsonify({
        "userId":      str(user["_id"]),
        "fullName":    user["fullName"],
        "email":       user["email"],
        "dateOfBirth": user["dateOfBirth"],
        "nationality": user["nationality"],
        "phone":       user.get("phone", ""),
        "homeAddress": user.get("homeAddress", ""),
    }), 200


# ── GET /profile/travel-history ───────────────────────────────────────────────

@profile_bp.get("/travel-history")
@jwt_required
def get_travel_history():
    from app import db

    passport = db.passports.find_one({"userId": request.user_id})
    if not passport:
        return jsonify({"error": "Passport not found"}), 404

    history = sorted(
        passport.get("travelHistory", []),
        key=lambda x: x.get("entryDate", ""),
        reverse=True,
    )
    return jsonify(history), 200


# ── GET /profile/gtcs ─────────────────────────────────────────────────────────

@profile_bp.get("/gtcs")
@jwt_required
def get_gtcs():
    from app import db

    user     = db.users.find_one({"_id": ObjectId(request.user_id)})
    passport = db.passports.find_one({"userId": request.user_id})
    if not passport or not user:
        return jsonify({"error": "Passport not found"}), 404

    result = calculate_gtcs(passport, user, db)
    return jsonify(result), 200
