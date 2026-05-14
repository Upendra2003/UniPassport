"""Run from backend/: python scripts/seed_travel_history.py"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from dotenv import load_dotenv
load_dotenv()

from pymongo import MongoClient
from datetime import datetime, timezone, timedelta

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

now = datetime.now(timezone.utc)

travel_history = [
    {
        "country":      "JP",
        "countryLabel": "Japan",
        "flag":         "JP",
        "visaType":     "Tourism",
        "entryDate":    (now - timedelta(days=90)).isoformat(),
        "exitDate":     (now - timedelta(days=83)).isoformat(),
        "nightsStayed": 7,
        "port":         "Narita International Airport",
        "status":       "completed",
    },
    {
        "country":      "DE",
        "countryLabel": "Germany",
        "flag":         "DE",
        "visaType":     "Business",
        "entryDate":    (now - timedelta(days=180)).isoformat(),
        "exitDate":     (now - timedelta(days=176)).isoformat(),
        "nightsStayed": 4,
        "port":         "Frankfurt Airport",
        "status":       "completed",
    },
    {
        "country":      "AE",
        "countryLabel": "UAE",
        "flag":         "AE",
        "visaType":     "Tourism",
        "entryDate":    (now - timedelta(days=365)).isoformat(),
        "exitDate":     (now - timedelta(days=355)).isoformat(),
        "nightsStayed": 10,
        "port":         "Dubai International Airport",
        "status":       "completed",
    },
]

db.passports.update_one(
    {"_id": passport["_id"]},
    {"$set": {"travelHistory": travel_history}},
)

print(f"Seeded {len(travel_history)} travel history entries for {user['email']}")
for t in travel_history:
    print(f"  {t['countryLabel']:15s} {t['visaType']:10s}  {t['nightsStayed']} nights  ({t['entryDate'][:10]})")
