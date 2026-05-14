from datetime import datetime, timezone, timedelta
import random
import string


def _generate_passport_id(nationality: str) -> str:
    country_code = (nationality[:2]).upper() if nationality else "XX"
    suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=5))
    return f"{country_code}-O-{suffix}"


def new_passport(user_id: str, nationality: str) -> dict:
    now = datetime.now(timezone.utc)
    return {
        "userId": user_id,
        "passportId": _generate_passport_id(nationality),
        "type": "ordinary",
        "issueDate": now,
        "expiryDate": now + timedelta(days=3650),  # 10 years
        "biometricHash": None,
        "fingerprintToken": None,
        "digitalSignature": None,
        "gtcs": [],
        "status": "pending_biometrics",
        "createdAt": now,
    }


def passport_to_dict(passport: dict) -> dict:
    return {
        "passportId": passport["passportId"],
        "type": passport["type"],
        "issueDate": passport["issueDate"].isoformat(),
        "expiryDate": passport["expiryDate"].isoformat(),
        "status": passport["status"],
        "hasFace": passport.get("biometricHash") is not None,
        "hasFingerprint": passport.get("fingerprintToken") is not None,
    }
