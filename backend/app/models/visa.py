from datetime import datetime, timezone


def new_visa(
    passport_id: str,
    user_id: str,
    destination_country: str,
    country_label: str,
    visa_type: str,
    documents: list,
    gtcs_score: int,
    stay_duration: int,
    processing_days: int,
) -> dict:
    now = datetime.now(timezone.utc)
    return {
        "passportId": passport_id,
        "userId": user_id,
        "destinationCountry": destination_country,
        "countryLabel": country_label,
        "visaType": visa_type,
        "status": "pending",
        "issueDate": None,
        "expiryDate": None,
        "stayDuration": stay_duration,
        "documents": documents,
        "approvalHistory": [
            {
                "action": "submitted",
                "by": "applicant",
                "timestamp": now.isoformat(),
                "note": "Application submitted",
            }
        ],
        "gtcsAtApplication": gtcs_score,
        "estimatedProcessingDays": processing_days,
        "createdAt": now,
        "updatedAt": now,
    }
