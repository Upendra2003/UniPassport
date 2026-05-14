from flask import Flask
from flask_cors import CORS
from pymongo import MongoClient

from config import Config

mongo_client: MongoClient = None
db = None


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, origins=Config.CORS_ORIGINS)

    global mongo_client, db
    mongo_client = MongoClient(Config.MONGO_URI)
    db = mongo_client.get_default_database()

    # Ensure indexes
    db.users.create_index("email", unique=True)
    db.passports.create_index("userId", unique=True)
    db.passports.create_index("passportId", unique=True)
    db.token_blacklist.create_index("token", unique=True)

    from app.routes.auth import auth_bp
    from app.routes.biometric import biometric_bp
    from app.routes.passport import passport_bp, compliance_bp
    from app.routes.visa import visa_bp
    from app.routes.profile import profile_bp
    from app.routes.documents import documents_bp

    app.register_blueprint(auth_bp, url_prefix="/auth")
    app.register_blueprint(biometric_bp, url_prefix="/biometric")
    app.register_blueprint(passport_bp, url_prefix="/passport")
    app.register_blueprint(compliance_bp, url_prefix="/compliance")
    app.register_blueprint(visa_bp, url_prefix="/visa")
    app.register_blueprint(profile_bp, url_prefix="/profile")
    app.register_blueprint(documents_bp, url_prefix="/documents")

    @app.get("/health")
    def health():
        return {"status": "ok"}

    return app
