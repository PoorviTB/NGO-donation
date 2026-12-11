from flask import Blueprint, jsonify, request
from models.ngo_models import Campaign, NgoInfo

public_bp = Blueprint("public", __name__, url_prefix="/api")


@public_bp.get("/ngo-info")
def get_ngo_info():
    info = NgoInfo.query.first()
    if not info:
        return jsonify({"error": "NGO profile not initialized."}), 404
    return jsonify({"ngoInfo": info.to_dict()})


@public_bp.get("/campaigns")
def list_campaigns():
    category = request.args.get("category", "")
    status = request.args.get("status", "")

    query = Campaign.query
    if category and category != "All":
        query = query.filter_by(category=category)
    if status and status != "All":
        query = query.filter_by(status=status)

    campaigns = query.order_by(Campaign.created_at.desc()).all()
    return jsonify({"campaigns": [c.to_dict() for c in campaigns]})


@public_bp.get("/public-stats")
def public_stats():
    campaigns = Campaign.query.all()
    info = NgoInfo.query.first()
    total_raised = sum(float(c.raised_amount) for c in campaigns)
    total_contributors = sum(int(c.donor_count) for c in campaigns)
    active_campaigns = sum(1 for c in campaigns if c.status == "Active")

    return jsonify({
        "totalRaised": total_raised,
        "totalContributors": total_contributors,
        "activeCampaigns": active_campaigns,
        "programAllocationPct": info.program_allocation_pct if info else 86,
    })
