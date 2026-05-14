"""Run from backend/: python scripts/seed_visas.py"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from dotenv import load_dotenv
load_dotenv()

from pymongo import MongoClient
from datetime import datetime, timezone, timedelta
import os

MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27017/adaptive_passport")
client = MongoClient(MONGO_URI)
db = client.get_default_database()

user = db.users.find_one()
if not user:
    print("No users found. Register in the app first, then re-run.")
    sys.exit(1)

user_id = str(user["_id"])
passport = db.passports.find_one({"userId": user_id})
if not passport:
    print("No passport found.")
    sys.exit(1)

passport_id = passport["passportId"]
now = datetime.now(timezone.utc)

db.visas.delete_many({"userId": user_id, "_seeded": True})

visas = [
    {   # ── Approved Japan Tourism ───────────────────────────────────────────
        "passportId": passport_id, "userId": user_id,
        "destinationCountry": "JP", "countryLabel": "Japan", "visaType": "Tourism",
        "status": "approved", "stayDuration": 60, "daysRemaining": 45,
        "issueDate": (now - timedelta(days=15)).isoformat(),
        "expiryDate": (now + timedelta(days=45)).isoformat(),
        "documents": [
            {"type": "Return Ticket", "url": "/uploads/sample.jpg", "verified": True, "uploadedAt": (now - timedelta(days=16)).isoformat()},
            {"type": "Hotel Booking", "url": "/uploads/sample.jpg", "verified": True, "uploadedAt": (now - timedelta(days=16)).isoformat()},
            {"type": "Bank Statement", "url": "/uploads/sample.jpg", "verified": True, "uploadedAt": (now - timedelta(days=16)).isoformat()},
        ],
        "approvalHistory": [
            {"action": "submitted",   "by": "applicant", "timestamp": (now - timedelta(days=17)).isoformat(), "note": "Application submitted"},
            {"action": "under_review","by": "system",    "timestamp": (now - timedelta(days=16)).isoformat(), "note": "Documents under embassy review"},
            {"action": "approved",    "by": "embassy",   "timestamp": (now - timedelta(days=15)).isoformat(), "note": "Approved. Welcome to Japan!"},
        ],
        "gtcsAtApplication": 82, "estimatedProcessingDays": 7,
        "createdAt": now - timedelta(days=17), "updatedAt": now - timedelta(days=15), "_seeded": True,
    },
    {   # ── Pending Germany Business ─────────────────────────────────────────
        "passportId": passport_id, "userId": user_id,
        "destinationCountry": "DE", "countryLabel": "Germany", "visaType": "Business",
        "status": "pending", "stayDuration": 60, "daysRemaining": None,
        "issueDate": None, "expiryDate": None,
        "documents": [
            {"type": "Travel Insurance", "url": "/uploads/sample.jpg", "verified": False, "uploadedAt": (now - timedelta(days=2)).isoformat()},
            {"type": "Bank Statement",   "url": "/uploads/sample.jpg", "verified": False, "uploadedAt": (now - timedelta(days=2)).isoformat()},
            {"type": "Invitation Letter","url": None,                  "verified": False, "uploadedAt": None},
        ],
        "approvalHistory": [
            {"action": "submitted",   "by": "applicant", "timestamp": (now - timedelta(days=2)).isoformat(), "note": "Application submitted"},
            {"action": "under_review","by": "system",    "timestamp": (now - timedelta(days=1)).isoformat(), "note": "Documents under verification"},
        ],
        "gtcsAtApplication": 82, "estimatedProcessingDays": 10,
        "createdAt": now - timedelta(days=2), "updatedAt": now - timedelta(days=1), "_seeded": True,
    },
    {   # ── Expired UAE Tourism ──────────────────────────────────────────────
        "passportId": passport_id, "userId": user_id,
        "destinationCountry": "AE", "countryLabel": "UAE", "visaType": "Tourism",
        "status": "expired", "stayDuration": 90, "daysRemaining": 0,
        "issueDate": (now - timedelta(days=120)).isoformat(),
        "expiryDate": (now - timedelta(days=30)).isoformat(),
        "documents": [
            {"type": "Sponsor Letter",   "url": "/uploads/sample.jpg", "verified": True, "uploadedAt": (now - timedelta(days=121)).isoformat()},
            {"type": "Employment Proof", "url": "/uploads/sample.jpg", "verified": True, "uploadedAt": (now - timedelta(days=121)).isoformat()},
            {"type": "Bank Statement",   "url": "/uploads/sample.jpg", "verified": True, "uploadedAt": (now - timedelta(days=121)).isoformat()},
        ],
        "approvalHistory": [
            {"action": "submitted","by": "applicant","timestamp": (now - timedelta(days=123)).isoformat(),"note": "Application submitted"},
            {"action": "approved", "by": "embassy",  "timestamp": (now - timedelta(days=121)).isoformat(),"note": "Approved for tourism"},
            {"action": "expired",  "by": "system",   "timestamp": (now - timedelta(days=30)).isoformat(), "note": "Visa expired"},
        ],
        "gtcsAtApplication": 78, "estimatedProcessingDays": 3,
        "createdAt": now - timedelta(days=123), "updatedAt": now - timedelta(days=30), "_seeded": True,
    },
]

result = db.visas.insert_many(visas)
print(f"Seeded {len(result.inserted_ids)} visas for {user['email']}")
for v, id_ in zip(visas, result.inserted_ids):
    print(f"  {v['destinationCountry']} {v['visaType']:10s} [{v['status']:8s}] id={id_}")
