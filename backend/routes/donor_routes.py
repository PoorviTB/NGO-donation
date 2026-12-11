import secrets
from decimal import Decimal
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required, verify_jwt_in_request
from werkzeug.security import generate_password_hash

from extensions import db
from models.ngo_models import Campaign, Donation, NgoInfo, User

donor_bp = Blueprint("donor", __name__, url_prefix="/api")


@donor_bp.put("/donor/profile")
@jwt_required()
def update_profile():
    user = db.session.get(User, get_jwt_identity())
    if not user:
        return jsonify({"error": "Donor account not found."}), 404

    data = request.get_json(silent=True) or {}
    if isinstance(data.get("fullName"), str) and data["fullName"].strip():
        user.full_name = data["fullName"].strip()[:120]
    if isinstance(data.get("phone"), str):
        user.phone = data["phone"].strip()[:40]
    if isinstance(data.get("address"), str):
        user.address = data["address"].strip()[:200]
    if isinstance(data.get("city"), str):
        user.city = data["city"].strip()[:80]
    if isinstance(data.get("country"), str):
        user.country = data["country"].strip()[:80]
    if isinstance(data.get("newsletterOptIn"), bool):
        user.newsletter_opt_in = data["newsletterOptIn"]

    new_password = data.get("newPassword")
    if isinstance(new_password, str) and new_password.strip():
        if len(new_password.strip()) < 6:
            return jsonify({"error": "New password must be at least 6 characters."}), 400
        user.password_hash = generate_password_hash(new_password.strip())

    db.session.commit()
    return jsonify({"user": user.to_dict()})


@donor_bp.get("/donor/donations")
@jwt_required()
def donor_donations():
    user_id = get_jwt_identity()
    rows = (
        Donation.query.filter_by(donor_id=user_id)
        .order_by(Donation.created_at.desc())
        .all()
    )
    return jsonify({"donations": [d.to_dict() for d in rows]})


@donor_bp.post("/donations")
def create_donation():
    verify_jwt_in_request(optional=True)
    auth_user_id = get_jwt_identity()

    data = request.get_json(silent=True) or {}
    try:
        amount = Decimal(str(data.get("amount", 0)))
    except Exception:
        return jsonify({"error": "Invalid numeric donation amount."}), 400

    if amount < Decimal("1.00") or amount > Decimal("1000000.00"):
        return jsonify({"error": "Donation amount must be between $1 and $1,000,000."}), 400

    donor_name = (data.get("donorName") or "").strip()[:120]
    donor_email = (data.get("donorEmail") or "").strip().lower()[:160]
    if auth_user_id:
        user = db.session.get(User, auth_user_id)
        if user:
            donor_name = donor_name or user.full_name
            donor_email = donor_email or user.email

    if not donor_name or "@" not in donor_email:
        return jsonify({"error": "Valid donor name and email are required."}), 400

    campaign_id = data.get("campaignId")
    campaign = None
    if campaign_id and campaign_id != "general":
        campaign = db.session.get(Campaign, campaign_id)
        if not campaign:
            return jsonify({"error": "Selected campaign not found."}), 404

    count = Donation.query.count() + 1001
    receipt_number = f"VH-2026-{count:06d}"
    sim_ref = f"SIM-{secrets.randbelow(9000) + 1000}"

    donation = Donation(
        id=f"don_{secrets.token_hex(5)}",
        receipt_number=receipt_number,
        donor_id=auth_user_id,
        donor_name=donor_name,
        donor_email=donor_email,
        campaign_id=campaign.id if campaign else None,
        campaign_title=campaign.title if campaign else "General Humanitarian Fund",
        purpose=(data.get("purpose") or "Direct Campaign Allocation")[:120],
        amount=amount,
        currency="USD",
        frequency=data.get("frequency", "One-Time"),
        payment_method=data.get("paymentMethod", "Simulated Card"),
        simulated_ref=sim_ref,
        dedication_note=(data.get("dedicationNote") or "").strip()[:240],
        status="Completed",
    )

    if campaign:
        campaign.raised_amount = Decimal(campaign.raised_amount) + amount
        campaign.donor_count = int(campaign.donor_count) + 1

    db.session.add(donation)
    db.session.commit()

    return jsonify({
        "donation": donation.to_dict(),
        "campaign": campaign.to_dict() if campaign else None,
    }), 201


@donor_bp.get("/receipts/<donation_id>")
def get_receipt(donation_id):
    donation = Donation.query.filter(
        (Donation.id == donation_id) | (Donation.receipt_number == donation_id)
    ).first()
    if not donation:
        return jsonify({"error": "Receipt not found."}), 404

    verify_jwt_in_request(optional=True)
    auth_user_id = get_jwt_identity()
    email_query = (request.args.get("email") or "").strip().lower()

    authorized = False
    if auth_user_id:
        user = db.session.get(User, auth_user_id)
        if user and (user.role == "admin" or user.id == donation.donor_id):
            authorized = True
    if email_query and email_query == donation.donor_email.lower():
        authorized = True

    if not authorized:
        return jsonify({"error": "Not authorized to access this receipt."}), 403

    ngo = NgoInfo.query.first()
    donor_user = db.session.get(User, donation.donor_id) if donation.donor_id else None
    donor_address = (
        ", ".join(p for p in [donor_user.address, donor_user.city, donor_user.country] if p)
        if donor_user
        else "Online Supporter"
    ) or "Registered Donor"

    return jsonify({
        "receipt": {
            "receiptNumber": donation.receipt_number,
            "issuedAt": donation.created_at.isoformat() if donation.created_at else "",
            "ngo": ngo.to_dict() if ngo else {},
            "donation": donation.to_dict(),
            "donorAddress": donor_address,
            "taxNotice": f"Official simulated contribution acknowledgement issued under {ngo.tax_exemption_code if ngo else '501(c)(3)'}.",
        }
    })
