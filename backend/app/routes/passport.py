from flask import Blueprint, request, jsonify, current_app
from functools import wraps
import jwt as pyjwt
import json, os, hmac, hashlib, base64, time
from bson import ObjectId

from app.services.jwt_service import decode_token, is_blacklisted

passport_bp = Blueprint("passport", __name__)
compliance_bp = Blueprint("compliance", __name__)

_RULES_PATH = os.path.join(
    os.path.dirname(__file__), "..", "..", "data", "compliance_rules.json"
)


def _load_rules():
    with open(_RULES_PATH, encoding="utf-8") as f:
        return json.load(f)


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


# ── /passport/me ─────────────────────────────────────────────────────────────

@passport_bp.get("/me")
@jwt_required
def get_my_passport():
    from app import db

    user = db.users.find_one({"_id": ObjectId(request.user_id)})
    passport = db.passports.find_one({"userId": request.user_id})
    if not passport or not user:
        return jsonify({"error": "Not found"}), 404

    return jsonify({
        "passportId": passport["passportId"],
        "type": passport.get("type", "ordinary"),
        "issueDate": passport["issueDate"].isoformat(),
        "expiryDate": passport["expiryDate"].isoformat(),
        "status": passport.get("status", "active"),
        "hasFace": bool(passport.get("biometricHash")),
        "hasFingerprint": bool(passport.get("fingerprintToken")),
        "fullName": user["fullName"],
        "nationality": user["nationality"],
        "dateOfBirth": user["dateOfBirth"],
        "email": user["email"],
    }), 200


# ── /passport/qr/:passportId ─────────────────────────────────────────────────

@passport_bp.get("/qr/<passport_id>")
@jwt_required
def get_qr(passport_id):
    from app import db

    passport = db.passports.find_one(
        {"passportId": passport_id, "userId": request.user_id}
    )
    if not passport:
        return jsonify({"error": "Passport not found"}), 404

    expiry = int(time.time()) + 900  # 15 minutes

    payload_str = json.dumps({
        "passportId": passport_id,
        "biometricHash": passport.get("biometricHash", ""),
        "exp": expiry,
    }, separators=(",", ":"))

    secret = current_app.config["JWT_SECRET"].encode()
    sig = hmac.new(secret, payload_str.encode(), hashlib.sha256).hexdigest()

    qr_data = base64.b64encode(
        json.dumps({"payload": payload_str, "sig": sig}).encode()
    ).decode()

    return jsonify({"qrData": qr_data, "expiresAt": expiry}), 200


# ── /compliance/:countryCode ──────────────────────────────────────────────────

@compliance_bp.get("/<country_code>")
@jwt_required
def get_compliance(country_code):
    try:
        rules = _load_rules()
    except FileNotFoundError:
        return jsonify({"error": "Rules file not found"}), 500

    code = country_code.upper()
    rule = rules.get(code)
    if not rule:
        return jsonify({"error": f"No rules for country: {code}"}), 404

    return jsonify(rule), 200


# ── POST /compliance/check ────────────────────────────────────────────────────

@compliance_bp.post("/check")
@jwt_required
def check_compliance_route():
    from app import db
    from app.services.compliance_engine import get_rules, check_compliance

    data = request.get_json(silent=True) or {}
    country_code = (data.get("destinationCountry") or "").upper()

    if not country_code:
        return jsonify({"error": "destinationCountry required"}), 400

    rules = get_rules(country_code)
    if not rules:
        return jsonify({"error": f"No rules for country: {country_code}"}), 404

    passport = db.passports.find_one({"userId": request.user_id})
    if not passport:
        return jsonify({"error": "Passport not found"}), 404

    passport_dict = {
        "hasFace":         bool(passport.get("biometricHash")),
        "hasFingerprint":  bool(passport.get("fingerprintToken")),
        "biometricHash":   passport.get("biometricHash"),
        "fingerprintToken": passport.get("fingerprintToken"),
    }

    result = check_compliance(passport_dict, rules)
    result["minGtcsScore"]  = rules.get("minGtcsScore", 50)
    result["countryLabel"]  = rules.get("label", country_code)
    result["countryFlag"]   = rules.get("flag", "🌍")
    result["privacyLevel"]  = rules.get("privacy_level", "standard")
    result["entryRequirements"] = rules.get("entry_requirements", "")

    return jsonify(result), 200
