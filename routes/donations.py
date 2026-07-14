from datetime import datetime

from flask import Blueprint, jsonify, request, session

from auth_utils import login_required
from extensions import db
from models import Donation

donations_bp = Blueprint("donations", __name__, url_prefix="/api")


def _parse_donation_date(value):
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (TypeError, ValueError):
        return None


@donations_bp.route("/donations", methods=["POST"])
@login_required
def create_donation():
    data = request.get_json(silent=True) or {}

    donation_date = _parse_donation_date(data.get("donation_date"))
    hospital_name = (data.get("hospital_name") or "").strip()
    location = (data.get("location") or "").strip()
    notes = (data.get("notes") or "").strip()

    if not donation_date or not hospital_name:
        return jsonify({"message": "Please provide a valid date and hospital name."}), 400

    if donation_date > datetime.utcnow().date():
        return jsonify({"message": "Donation date cannot be in the future."}), 400

    donation = Donation(
        user_id=session["user_id"],
        donation_date=donation_date,
        hospital_name=hospital_name,
        location=location or None,
        notes=notes or None,
    )
    db.session.add(donation)
    db.session.commit()

    return jsonify({"message": "Donation logged successfully."}), 201


@donations_bp.route("/donations/<int:donation_id>", methods=["PUT"])
@login_required
def update_donation(donation_id):
    donation = db.session.get(Donation, donation_id)
    if not donation or donation.user_id != session["user_id"]:
        return jsonify({"message": "Donation record not found."}), 404

    data = request.get_json(silent=True) or {}

    donation_date = _parse_donation_date(data.get("donation_date"))
    hospital_name = (data.get("hospital_name") or "").strip()
    location = (data.get("location") or "").strip()
    notes = (data.get("notes") or "").strip()

    if not donation_date or not hospital_name:
        return jsonify({"message": "Please provide a valid date and hospital name."}), 400

    if donation_date > datetime.utcnow().date():
        return jsonify({"message": "Donation date cannot be in the future."}), 400

    donation.donation_date = donation_date
    donation.hospital_name = hospital_name
    donation.location = location or None
    donation.notes = notes or None
    db.session.commit()

    return jsonify({"message": "Donation updated successfully."}), 200


@donations_bp.route("/donations/<int:donation_id>", methods=["DELETE"])
@login_required
def delete_donation(donation_id):
    donation = db.session.get(Donation, donation_id)
    if not donation or donation.user_id != session["user_id"]:
        return jsonify({"message": "Donation record not found."}), 404

    db.session.delete(donation)
    db.session.commit()

    return jsonify({"message": "Donation deleted."}), 200
