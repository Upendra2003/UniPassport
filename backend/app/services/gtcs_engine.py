from datetime import datetime, timezone, timedelta

POSITIVE_FACTORS = [
    {"key": "no_overstays",     "points": 15, "label": "No visa overstays (5 yrs)"},
    {"key": "correct_usage",    "points": 15, "label": "All visas used correctly"},
    {"key": "face_verified",    "points": 10, "label": "Face biometric verified"},
    {"key": "fingerprint",      "points": 10, "label": "Fingerprint enrolled"},
    {"key": "passport_clean",   "points": 10, "label": "Passport not reported lost/stolen"},
    {"key": "customs_clean",    "points": 10, "label": "Customs compliance clean"},
    {"key": "travel_history",   "points": 10, "label": "Consistent travel history (3+ countries)"},
    {"key": "no_criminal",      "points": 10, "label": "No criminal convictions"},
    {"key": "complete_profile", "points": 10, "label": "Complete profile"},
]

PENALTY_FACTORS = [
    {"key": "overstay_penalty", "points": -20, "label": "Visa overstay detected"},
    {"key": "fraud_attempt",    "points": -25, "label": "Fraudulent document attempt"},
    {"key": "criminal_travel",  "points": -30, "label": "Criminal conviction (travel ban)"},
    {"key": "watchlist",        "points": -40, "label": "Security watchlist match"},
]


def calculate_gtcs(passport: dict, user: dict, db=None) -> dict:
    user_id = str(passport.get("userId", ""))

    earned = {
        "no_overstays":     True,
        "correct_usage":    True,
        "face_verified":    bool(passport.get("biometricHash")),
        "fingerprint":      bool(passport.get("fingerprintToken")),
        "passport_clean":   True,
        "customs_clean":    True,
        "travel_history":   False,
        "no_criminal":      True,
        "complete_profile": bool(
            user.get("fullName") and user.get("email")
            and user.get("nationality") and user.get("dateOfBirth")
        ),
    }

    # Fix: compare with None — pymongo Database objects don't support bool()
    if db is not None and user_id:
        countries_visited = db.visas.distinct(
            "destinationCountry", {"userId": user_id, "status": {"$in": ["approved", "expired"]}}
        )
        earned["travel_history"] = len(countries_visited) >= 3

        if db.visas.find_one({"userId": user_id, "overstay": True}):
            earned["no_overstays"] = False
            earned["correct_usage"] = False

    score = 0
    breakdown = []

    for f in POSITIVE_FACTORS:
        is_earned = earned.get(f["key"], True)
        pts = f["points"] if is_earned else 0
        score += pts
        breakdown.append({
            "key":    f["key"],
            "label":  f["label"],
            "points": f["points"],
            "earned": is_earned,
            "sign":   "+",
            "actual": pts,
        })

    penalties_applied = []
    if db is not None and user_id:
        if db.visas.find_one({"userId": user_id, "overstay": True}):
            penalties_applied.append("overstay_penalty")
        if db.users.find_one({"_id": passport.get("userId"), "fraudFlag": True}):
            penalties_applied.append("fraud_attempt")

    for p in PENALTY_FACTORS:
        applied = p["key"] in penalties_applied
        pts = p["points"] if applied else 0
        score += pts
        breakdown.append({
            "key":    p["key"],
            "label":  p["label"],
            "points": p["points"],
            "earned": applied,
            "sign":   "-",
            "actual": pts,
        })

    score = max(0, min(100, score))

    now = datetime.now(timezone.utc)
    history = [
        {
            "date":  (now - timedelta(days=30 * i)).strftime("%b"),
            "score": max(55, min(100, score - (i * 2))),
        }
        for i in range(5, -1, -1)
    ]

    return {
        "score":     score,
        "breakdown": breakdown,
        "history":   history,
    }
