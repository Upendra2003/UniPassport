from flask import Blueprint, request, jsonify
from functools import wraps
import jwt as pyjwt
from bson import ObjectId

from app.services.jwt_service import decode_token, is_blacklisted

documents_bp = Blueprint("documents", __name__)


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


# ── GET /documents/list ───────────────────────────────────────────────────────

@documents_bp.get("/list")
@jwt_required
def list_documents():
    from app import db

    visas = list(db.visas.find({"userId": request.user_id}))
    docs  = []
    for visa in visas:
        visa_id = str(visa["_id"])
        for doc in visa.get("documents", []):
            if doc.get("deleted"):
                continue
            doc_key = doc["type"].replace(" ", "_")
            docs.append({
                "_id":             f"{visa_id}_{doc_key}",
                "visaId":          visa_id,
                "visaCountry":     visa.get("countryLabel", ""),
                "visaCountryCode": visa.get("destinationCountry", ""),
                "visaType":        visa.get("visaType", ""),
                "type":            doc["type"],
                "url":             doc.get("url"),
                "verified":        doc.get("verified", False),
                "uploadedAt":      doc.get("uploadedAt"),
            })

    docs.sort(key=lambda x: x.get("uploadedAt") or "", reverse=True)
    return jsonify(docs), 200


# ── DELETE /documents/:id ─────────────────────────────────────────────────────

@documents_bp.delete("/<doc_id>")
@jwt_required
def delete_document(doc_id):
    from app import db

    # doc_id = "{24-char-visa-hex}_{doc_type_underscored}"
    if len(doc_id) < 26 or doc_id[24] != "_":
        return jsonify({"error": "Invalid document ID"}), 400

    visa_id_hex = doc_id[:24]
    doc_key     = doc_id[25:]
    doc_type    = doc_key.replace("_", " ")

    try:
        oid = ObjectId(visa_id_hex)
    except Exception:
        return jsonify({"error": "Invalid visa ID"}), 400

    visa = db.visas.find_one({"_id": oid, "userId": request.user_id})
    if not visa:
        return jsonify({"error": "Visa not found"}), 404

    db.visas.update_one(
        {"_id": oid, "documents.type": doc_type},
        {"$set": {"documents.$.deleted": True, "documents.$.url": None}},
    )
    return jsonify({"status": "deleted"}), 200
