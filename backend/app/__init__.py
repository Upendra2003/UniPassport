from flask import Flask, jsonify
from flask_cors import CORS
from pymongo import MongoClient

from config import Config
from app.extensions import limiter

mongo_client: MongoClient = None
db = None


def create_app() -> Flask:
    global mongo_client, db

    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, origins=Config.CORS_ORIGINS)

    mongo_client = MongoClient(Config.MONGO_URI)
    db = mongo_client.get_default_database()

    # Rate limiter (in-memory for dev; set RATELIMIT_STORAGE_URI=redis://... for prod)
    limiter.init_app(app)

    # Indexes
    db.users.create_index("email", unique=True)
    db.passports.create_index("userId", unique=True)
    db.passports.create_index("passportId", unique=True)
    db.token_blacklist.create_index("token", unique=True)
    db.notifications.create_index([("userId", 1), ("createdAt", -1)])

    from app.routes.auth import auth_bp
    from app.routes.biometric import biometric_bp
    from app.routes.passport import passport_bp, compliance_bp
    from app.routes.visa import visa_bp
    from app.routes.profile import profile_bp
    from app.routes.documents import documents_bp
    from app.routes.security import security_bp
    from app.routes.notifications_bp import notifications_bp
    from app.routes.errors_bp import errors_bp

    app.register_blueprint(auth_bp, url_prefix="/auth")
    app.register_blueprint(biometric_bp, url_prefix="/biometric")
    app.register_blueprint(passport_bp, url_prefix="/passport")
    app.register_blueprint(compliance_bp, url_prefix="/compliance")
    app.register_blueprint(visa_bp, url_prefix="/visa")
    app.register_blueprint(profile_bp, url_prefix="/profile")
    app.register_blueprint(documents_bp, url_prefix="/documents")
    app.register_blueprint(security_bp, url_prefix="/security")
    app.register_blueprint(notifications_bp, url_prefix="/profile")
    app.register_blueprint(errors_bp, url_prefix="/errors")

    @app.get("/health")
    def health():
        return {"status": "ok", "version": "1.0.0"}

    @app.errorhandler(429)
    def ratelimit_handler(e):
        retry_after = getattr(e, "retry_after", 60)
        return jsonify({"error": "Too many requests", "retryAfter": int(retry_after)}), 429

    return app
