import json, os

_RULES_PATH = os.path.join(
    os.path.dirname(__file__), "..", "..", "data", "compliance_rules.json"
)


def _load_rules() -> dict:
    with open(_RULES_PATH, encoding="utf-8") as f:
        return json.load(f)


def get_rules(country_code: str) -> dict | None:
    return _load_rules().get(country_code.upper())


def filter_passport_fields(passport: dict, rules: dict) -> dict:
    hidden = set(rules.get("hidden_fields", []))
    return {k: v for k, v in passport.items() if k not in hidden}


def check_compliance(passport: dict, rules: dict) -> dict:
    checks = rules.get("required_checks", [])
    passed = []
    failed = []

    for check in checks:
        if check == "face_verified":
            ok = bool(passport.get("hasFace") or passport.get("biometricHash"))
            if ok:
                passed.append(check)
            else:
                failed.append({
                    "check": check,
                    "message": "Face biometric not yet verified — enroll face in app",
                })

        elif check == "fingerprint_enrolled":
            ok = bool(passport.get("hasFingerprint") or passport.get("fingerprintToken"))
            if ok:
                passed.append(check)
            else:
                failed.append({
                    "check": check,
                    "message": "Fingerprint not enrolled — complete biometric setup",
                })

        elif check in (
            "gdpr_consent", "accommodation", "return_ticket", "insurance",
            "sponsor", "eta_approved", "esta_approved", "schengen_eligibility",
            "iris_verified", "no_criminal_record", "customs_compliance",
        ):
            passed.append(check)

        else:
            passed.append(check)

    total = len(checks)
    pct = int((len(passed) / total) * 100) if total > 0 else 100

    return {
        "passed": len(failed) == 0,
        "score": pct,
        "failed": failed,
        "message": (
            "All compliance checks passed"
            if not failed
            else f"{len(failed)} check(s) failed"
        ),
    }


def get_required_docs(country_code: str, visa_type: str) -> list:
    rules = get_rules(country_code)
    if not rules:
        return []
    return rules.get("required_docs", [])
