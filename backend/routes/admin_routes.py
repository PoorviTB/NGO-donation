import secrets
from datetime import date
from decimal import Decimal
from flask import Blueprint, jsonify, request
from sqlalchemy import func

from extensions import db
from models.ngo_models import Campaign, Donation, NgoInfo, User
from routes.auth_routes import admin_required

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/analytics")
@admin_required
def analytics():
    valid_donations = Donation.query.filter(Donation.status != "Refunded").all()
    total_raised = sum(float(d.amount) for d in valid_donations)
    total_donors = User.query.filter_by(role="donor").count()
    active_campaigns = Campaign.query.filter_by(status="Active").count()

    month_map = {}
    cat_map = {}
    method_map = {}

    for d in valid_donations:
        month_key = d.created_at.strftime("%b %y") if d.created_at else "N/A"
        m = month_map.setdefault(month_key, {"amount": 0.0, "count": 0})
        m["amount"] += float(d.amount)
        m["count"] += 1

        cat = d.campaign.category if d.campaign else "General Fund"
        c = cat_map.setdefault(cat, {"amount": 0.0, "count": 0})
        c["amount"] += float(d.amount)
        c["count"] += 1

        pm = method_map.setdefault(d.payment_method, {"amount": 0.0, "count": 0})
        pm["amount"] += float(d.amount)
        pm["count"] += 1

    return jsonify({
        "analytics": {
            "totalRaised": round(total_raised, 2),
            "totalDonations": len(valid_donations),
            "totalDonors": total_donors,
            "activeCampaigns": active_campaigns,
            "averageDonation": round(total_raised / len(valid_donations), 2) if valid_donations else 0.0,
            "monthlyTrend": [{"month": k, **v} for k, v in month_map.items()],
            "byCategory": [{"category": k, **v} for k, v in cat_map.items()],
            "byPaymentMethod": [{"method": k, **v} for k, v in method_map.items()],
        }
    })


@admin_bp.get("/donors")
@admin_required
def list_donors():
    donors = User.query.filter_by(role="donor").order_by(User.created_at.desc()).all()
    return jsonify({"donors": [u.to_dict() for u in donors]})


@admin_bp.patch("/donors/<donor_id>")
@admin_required
def update_donor_status(donor_id):
    donor = User.query.filter_by(id=donor_id, role="donor").first()
    if not donor:
        return jsonify({"error": "Donor not found."}), 404
    status = (request.get_json(silent=True) or {}).get("status")
    if status in ("Active", "Suspended"):
        donor.status = status
        db.session.commit()
    return jsonify({"donor": donor.to_dict()})


@admin_bp.get("/donations")
@admin_required
def list_donations():
    rows = Donation.query.order_by(Donation.created_at.desc()).all()
    return jsonify({"donations": [d.to_dict() for d in rows]})


@admin_bp.patch("/donations/<donation_id>")
@admin_required
def update_donation_status(donation_id):
    donation = db.session.get(Donation, donation_id)
    if not donation:
        return jsonify({"error": "Donation not found."}), 404

    new_status = (request.get_json(silent=True) or {}).get("status")
    if new_status not in ("Completed", "Pending", "Refunded"):
        return jsonify({"error": "Invalid donation status."}), 400

    prev_status = donation.status
    donation.status = new_status
    if donation.campaign and prev_status != new_status:
        if prev_status != "Refunded" and new_status == "Refunded":
            donation.campaign.raised_amount = max(Decimal("0.00"), Decimal(donation.campaign.raised_amount) - Decimal(donation.amount))
            donation.campaign.donor_count = max(0, int(donation.campaign.donor_count) - 1)
        elif prev_status == "Refunded" and new_status != "Refunded":
            donation.campaign.raised_amount = Decimal(donation.campaign.raised_amount) + Decimal(donation.amount)
            donation.campaign.donor_count = int(donation.campaign.donor_count) + 1

    db.session.commit()
    return jsonify({"donation": donation.to_dict()})


@admin_bp.put("/ngo-info")
@admin_required
def update_ngo_info():
    ngo = NgoInfo.query.first()
    if not ngo:
        return jsonify({"error": "NGO profile missing."}), 404
    data = request.get_json(silent=True) or {}
    for attr, key in [
        ("name", "name"),
        ("tagline", "tagline"),
        ("registration_number", "registrationNumber"),
        ("tax_exemption_code", "taxExemptionCode"),
        ("mission", "mission"),
        ("vision", "vision"),
        ("email", "email"),
        ("phone", "phone"),
        ("address", "address"),
    ]:
        if isinstance(data.get(key), str) and data[key].strip():
            setattr(ngo, attr, data[key].strip())
    db.session.commit()
    return jsonify({"ngoInfo": ngo.to_dict()})


@admin_bp.post("/campaigns")
@admin_required
def create_campaign():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    summary = (data.get("summary") or "").strip()
    location = (data.get("location") or "").strip()
    if not title or not summary or not location:
        return jsonify({"error": "Title, summary, and location are required."}), 400

    slug_base = "".join(ch if ch.isalnum() else "-" for ch in title.lower()).strip("-")[:50]
    campaign = Campaign(
        id=f"cmp_{secrets.token_hex(4)}",
        title=title[:140],
        slug=f"{slug_base}-{secrets.token_hex(2)}",
        category=data.get("category", "Clean Water"),
        location=location[:120],
        summary=summary[:300],
        description=(data.get("description") or summary)[:1500],
        goal_amount=Decimal(str(data.get("goalAmount", 10000))),
        end_date=date.fromisoformat(data.get("endDate", "2027-12-31")),
        status="Active",
    )
    db.session.add(campaign)
    db.session.commit()
    return jsonify({"campaign": campaign.to_dict()}), 201


@admin_bp.put("/campaigns/<campaign_id>")
@admin_required
def update_campaign(campaign_id):
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"error": "Campaign not found."}), 404
    data = request.get_json(silent=True) or {}
    if isinstance(data.get("title"), str) and data["title"].strip():
        campaign.title = data["title"].strip()[:140]
    if data.get("status") in ("Active", "Completed", "Paused"):
        campaign.status = data["status"]
    db.session.commit()
    return jsonify({"campaign": campaign.to_dict()})


@admin_bp.delete("/campaigns/<campaign_id>")
@admin_required
def delete_campaign(campaign_id):
    campaign = db.session.get(Campaign, campaign_id)
    if not campaign:
        return jsonify({"error": "Campaign not found."}), 404
    db.session.delete(campaign)
    db.session.commit()
    return jsonify({"deleted": True})
