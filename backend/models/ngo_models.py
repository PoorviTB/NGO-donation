from datetime import datetime, timezone
from extensions import db


class NgoInfo(db.Model):
    __tablename__ = "ngo_info"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(160), nullable=False)
    tagline = db.Column(db.String(255), nullable=False)
    registration_number = db.Column(db.String(80), nullable=False)
    tax_exemption_code = db.Column(db.String(80), nullable=False)
    mission = db.Column(db.Text, nullable=False)
    vision = db.Column(db.Text, nullable=False)
    email = db.Column(db.String(160), nullable=False)
    phone = db.Column(db.String(40), nullable=False)
    address = db.Column(db.String(255), nullable=False)
    program_allocation_pct = db.Column(db.Integer, nullable=False, default=86)
    operations_pct = db.Column(db.Integer, nullable=False, default=9)
    fundraising_pct = db.Column(db.Integer, nullable=False, default=5)

    def to_dict(self):
        return {
            "name": self.name,
            "tagline": self.tagline,
            "registrationNumber": self.registration_number,
            "taxExemptionCode": self.tax_exemption_code,
            "mission": self.mission,
            "vision": self.vision,
            "email": self.email,
            "phone": self.phone,
            "address": self.address,
            "programAllocationPct": self.program_allocation_pct,
            "operationsPct": self.operations_pct,
            "fundraisingPct": self.fundraising_pct,
        }


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.String(40), primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.Enum("donor", "admin"), nullable=False, default="donor")
    phone = db.Column(db.String(40), default="")
    address = db.Column(db.String(200), default="")
    city = db.Column(db.String(80), default="")
    country = db.Column(db.String(80), default="")
    newsletter_opt_in = db.Column(db.Boolean, nullable=False, default=True)
    status = db.Column(db.Enum("Active", "Suspended"), nullable=False, default="Active")
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    donations = db.relationship("Donation", back_populates="donor", lazy="dynamic")

    def to_dict(self):
        valid_donations = [d for d in self.donations if d.status != "Refunded"]
        return {
            "id": self.id,
            "fullName": self.full_name,
            "email": self.email,
            "role": self.role,
            "phone": self.phone or "",
            "address": self.address or "",
            "city": self.city or "",
            "country": self.country or "",
            "newsletterOptIn": bool(self.newsletter_opt_in),
            "status": self.status,
            "createdAt": self.created_at.isoformat() if self.created_at else "",
            "totalDonated": float(sum(float(d.amount) for d in valid_donations)),
            "donationCount": len(valid_donations),
        }


class Campaign(db.Model):
    __tablename__ = "campaigns"

    id = db.Column(db.String(40), primary_key=True)
    title = db.Column(db.String(140), nullable=False)
    slug = db.Column(db.String(140), unique=True, nullable=False)
    category = db.Column(
        db.Enum("Clean Water", "Education", "Healthcare", "Environment", "Emergency Relief"),
        nullable=False,
    )
    location = db.Column(db.String(120), nullable=False)
    summary = db.Column(db.String(300), nullable=False)
    description = db.Column(db.Text, nullable=False)
    goal_amount = db.Column(db.Numeric(12, 2), nullable=False)
    raised_amount = db.Column(db.Numeric(12, 2), nullable=False, default=0)
    donor_count = db.Column(db.Integer, nullable=False, default=0)
    status = db.Column(db.Enum("Active", "Completed", "Paused"), nullable=False, default="Active")
    image_url = db.Column(db.String(255), default="")
    end_date = db.Column(db.Date, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    donations = db.relationship("Donation", back_populates="campaign", lazy="dynamic")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "slug": self.slug,
            "category": self.category,
            "location": self.location,
            "summary": self.summary,
            "description": self.description,
            "goalAmount": float(self.goal_amount),
            "raisedAmount": float(self.raised_amount),
            "donorCount": int(self.donor_count),
            "status": self.status,
            "imageUrl": self.image_url or "",
            "endDate": self.end_date.isoformat() if self.end_date else "",
            "createdAt": self.created_at.isoformat() if self.created_at else "",
        }


class Donation(db.Model):
    __tablename__ = "donations"

    id = db.Column(db.String(40), primary_key=True)
    receipt_number = db.Column(db.String(32), unique=True, nullable=False)
    donor_id = db.Column(db.String(40), db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    donor_name = db.Column(db.String(120), nullable=False)
    donor_email = db.Column(db.String(160), nullable=False)
    campaign_id = db.Column(db.String(40), db.ForeignKey("campaigns.id", ondelete="SET NULL"), nullable=True)
    campaign_title = db.Column(db.String(140), nullable=False)
    purpose = db.Column(db.String(120), nullable=False)
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    currency = db.Column(db.String(3), nullable=False, default="USD")
    frequency = db.Column(db.Enum("One-Time", "Monthly"), nullable=False, default="One-Time")
    payment_method = db.Column(
        db.Enum("Simulated Card", "Simulated Bank Transfer", "Simulated Digital Wallet"),
        nullable=False,
        default="Simulated Card",
    )
    simulated_ref = db.Column(db.String(32), nullable=False)
    dedication_note = db.Column(db.String(240), default="")
    status = db.Column(db.Enum("Completed", "Pending", "Refunded"), nullable=False, default="Completed")
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    donor = db.relationship("User", back_populates="donations")
    campaign = db.relationship("Campaign", back_populates="donations")

    def to_dict(self):
        return {
            "id": self.id,
            "receiptNumber": self.receipt_number,
            "donorId": self.donor_id,
            "donorName": self.donor_name,
            "donorEmail": self.donor_email,
            "campaignId": self.campaign_id,
            "campaignTitle": self.campaign_title,
            "purpose": self.purpose,
            "amount": float(self.amount),
            "currency": self.currency,
            "frequency": self.frequency,
            "paymentMethod": self.payment_method,
            "simulatedRef": self.simulated_ref,
            "dedicationNote": self.dedication_note or "",
            "status": self.status,
            "createdAt": self.created_at.isoformat() if self.created_at else "",
        }
