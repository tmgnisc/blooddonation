from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from auth_utils import login_required
from extensions import db
from models import User

profile_bp = Blueprint("profile", __name__, url_prefix="/api")

VALID_BLOOD_GROUPS = {"A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"}


@profile_bp.route("/profile", methods=["POST"])
@login_required
def update_profile():
    user = db.session.get(User, session["user_id"])
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip()
    blood_group = (data.get("blood_group") or "").strip()
    age = data.get("age")
    address = (data.get("address") or "").strip()

    if not all([name, email, phone, blood_group, age, address]):
        return jsonify({"message": "Please fill all fields."}), 400

    if blood_group not in VALID_BLOOD_GROUPS:
        return jsonify({"message": "Invalid blood group."}), 400

    try:
        age = int(age)
    except (TypeError, ValueError):
        return jsonify({"message": "Age must be a number."}), 400

    email_owner = User.query.filter_by(email=email).first()
    if email_owner and email_owner.id != user.id:
        return jsonify({"message": "Another account already uses this email."}), 409

    phone_owner = User.query.filter_by(phone=phone).first()
    if phone_owner and phone_owner.id != user.id:
        return jsonify({"message": "Another account already uses this phone number."}), 409

    user.name = name
    user.email = email
    user.phone = phone
    user.blood_group = blood_group
    user.age = age
    user.address = address
    db.session.commit()

    return jsonify({"message": "Profile updated successfully."}), 200


@profile_bp.route("/change-password", methods=["POST"])
@login_required
def change_password():
    user = db.session.get(User, session["user_id"])
    data = request.get_json(silent=True) or {}

    current_password = data.get("currentPassword") or ""
    new_password = data.get("newPassword") or ""

    if not current_password or not new_password:
        return jsonify({"message": "Please fill in all fields."}), 400

    if not check_password_hash(user.password_hash, current_password):
        return jsonify({"message": "Current password is incorrect."}), 401

    if len(new_password) < 8:
        return jsonify({"message": "New password must be at least 8 characters."}), 400

    user.password_hash = generate_password_hash(new_password)
    db.session.commit()

    return jsonify({"message": "Password updated successfully."}), 200


@profile_bp.route("/availability", methods=["POST"])
@login_required
def update_availability():
    user = db.session.get(User, session["user_id"])
    data = request.get_json(silent=True) or {}

    is_available = data.get("is_available")
    if not isinstance(is_available, bool):
        return jsonify({"message": "is_available must be true or false."}), 400

    user.is_available = is_available
    db.session.commit()

    return jsonify({"message": "Availability updated.", "is_available": user.is_available}), 200
