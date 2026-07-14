from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from extensions import db
from models import Admin, User

auth_bp = Blueprint("auth", __name__, url_prefix="/api")


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    phone = (data.get("phone") or "").strip()
    password = data.get("password") or ""
    blood_group = (data.get("blood_group") or "").strip()
    age = data.get("age")
    address = (data.get("address") or "").strip()

    if not all([name, email, phone, password, blood_group, age, address]):
        return jsonify({"message": "Please fill all fields."}), 400

    try:
        age = int(age)
    except (TypeError, ValueError):
        return jsonify({"message": "Age must be a number."}), 400

    if age < 18:
        return jsonify({"message": "You must be at least 18 years old."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"message": "An account with this email already exists."}), 409
    if User.query.filter_by(phone=phone).first():
        return jsonify({"message": "An account with this phone number already exists."}), 409

    user = User(
        name=name,
        email=email,
        phone=phone,
        password_hash=generate_password_hash(password),
        blood_group=blood_group,
        age=age,
        address=address,
    )
    db.session.add(user)
    db.session.commit()

    session.clear()
    session["user_id"] = user.id

    return jsonify({"message": "Registration successful."}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    """Single login endpoint for both donor and admin accounts.

    Admin accounts live in a separate table from donor accounts, so this
    checks both by email and logs the matching account in with the right
    session key (admin_id vs user_id) — the frontend redirects based on
    the returned "role".
    """
    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"message": "Please enter email and password."}), 400

    admin = Admin.query.filter_by(email=email).first()
    if admin and check_password_hash(admin.password_hash, password):
        session.clear()
        session["admin_id"] = admin.id
        return jsonify({"message": "Login successful.", "role": "admin", "name": admin.name}), 200

    user = User.query.filter_by(email=email).first()
    if user and check_password_hash(user.password_hash, password):
        session.clear()
        session["user_id"] = user.id
        return jsonify({"message": "Login successful.", "role": "user", "name": user.name}), 200

    return jsonify({"message": "Invalid email or password."}), 401


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.pop("user_id", None)
    session.pop("admin_id", None)
    return jsonify({"message": "Logged out."}), 200
