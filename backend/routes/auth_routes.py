import secrets
from functools import wraps
from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt_identity, jwt_required, verify_jwt_in_request
from werkzeug.security import check_password_hash, generate_password_hash

from extensions import db
from models.ngo_models import User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user_id = get_jwt_identity()
        user = db.session.get(User, user_id)
        if not user or user.role != "admin":
            return jsonify({"error": "Administrator access required."}), 403
        return fn(*args, **kwargs)

    return wrapper


@auth_bp.get("/admin-status")
def admin_status():
    has_admin = User.query.filter_by(role="admin").first() is not None
    has_env_key = bool(current_app.config.get("ADMIN_BOOTSTRAP_KEY"))
    return jsonify({"configured": has_admin or has_env_key, "hasEnvPasscode": has_env_key})


@auth_bp.post("/admin-bootstrap")
def admin_bootstrap():
    if User.query.filter_by(role="admin").first() is not None:
        return jsonify({"error": "Administrator account is already configured."}), 409

    data = request.get_json(silent=True) or {}
    full_name = (data.get("fullName") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not full_name or not email or len(password) < 8:
        return jsonify({"error": "Full name, valid email, and 8+ character password are required."}), 400

    admin = User(
        id=f"usr_admin_{secrets.token_hex(4)}",
        full_name=full_name,
        email=email,
        password_hash=generate_password_hash(password),
        role="admin",
        status="Active",
    )
    db.session.add(admin)
    db.session.commit()

    token = create_access_token(identity=admin.id, additional_claims={"role": "admin"})
    return jsonify({"token": token, "user": admin.to_dict()}), 201


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    full_name = (data.get("fullName") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not full_name or not email or len(password) < 6:
        return jsonify({"error": "Full name, email, and 6+ character password are required."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "A donor account with this email already exists."}), 409

    donor = User(
        id=f"usr_{secrets.token_hex(5)}",
        full_name=full_name,
        email=email,
        password_hash=generate_password_hash(password),
        role="donor",
        phone=(data.get("phone") or "").strip()[:40],
        address=(data.get("address") or "").strip()[:200],
        city=(data.get("city") or "").strip()[:80],
        country=(data.get("country") or "").strip()[:80],
        newsletter_opt_in=True,
        status="Active",
    )
    db.session.add(donor)
    db.session.commit()

    token = create_access_token(identity=donor.id, additional_claims={"role": "donor"})
    return jsonify({"token": token, "user": donor.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    portal = data.get("portal", "donor")

    user = User.query.filter_by(email=email).first()
    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({"error": "Invalid email or password."}), 401

    if user.status == "Suspended":
        return jsonify({"error": "Account is suspended."}), 403

    if portal == "admin" and user.role != "admin":
        return jsonify({"error": "Administrator privileges required."}), 403

    token = create_access_token(identity=user.id, additional_claims={"role": user.role})
    return jsonify({"token": token, "user": user.to_dict()})


@auth_bp.get("/me")
@jwt_required()
def get_me():
    user = db.session.get(User, get_jwt_identity())
    if not user:
        return jsonify({"error": "User not found."}), 404
    return jsonify({"user": user.to_dict()})
