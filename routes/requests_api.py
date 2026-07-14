import smtplib

from flask import Blueprint, jsonify, request, session

from auth_utils import login_required
from extensions import db
from mail import EmailNotConfiguredError, send_donor_assigned_email
from models import BloodRequest, User

requests_bp = Blueprint("requests_api", __name__, url_prefix="/api")

VALID_URGENCY = {"low", "medium", "high"}


@requests_bp.route("/requests", methods=["POST"])
def submit_request():
    data = request.get_json(silent=True) or {}

    patient_name = (data.get("patientName") or "").strip()
    blood_group = (data.get("bloodGroup") or "").strip()
    location = (data.get("location") or "").strip()
    urgency = (data.get("urgencyLevel") or "").strip().lower()
    message = (data.get("message") or "").strip()

    requester_name = (data.get("requesterName") or "").strip()
    requester_email = (data.get("requesterEmail") or "").strip().lower()
    requester_phone = (data.get("contactNumber") or "").strip()

    required = [
        patient_name, blood_group, location, urgency,
        requester_name, requester_email, requester_phone,
    ]
    if not all(required):
        return jsonify({"message": "Please fill all required fields."}), 400

    if urgency not in VALID_URGENCY:
        return jsonify({"message": "Invalid urgency level."}), 400

    blood_request = BloodRequest(
        patient_name=patient_name,
        blood_group=blood_group,
        location=location,
        urgency=urgency,
        message=message or None,
        requester_name=requester_name,
        requester_email=requester_email,
        requester_phone=requester_phone,
    )
    db.session.add(blood_request)
    db.session.commit()

    return jsonify({"message": "Your blood request has been submitted."}), 201


@requests_bp.route("/requests/<int:request_id>/accept", methods=["POST"])
@login_required
def accept_request(request_id):
    """A logged-in donor self-assigns to a pending request (as opposed to
    an admin assigning one via /api/admin/requests/<id>/assign)."""
    donor = db.session.get(User, session["user_id"])
    blood_request = db.session.get(BloodRequest, request_id)

    if not blood_request:
        return jsonify({"message": "Request not found."}), 404

    if blood_request.status != "Pending":
        return jsonify({"message": "This request is no longer pending."}), 400

    if blood_request.blood_group != donor.blood_group:
        return jsonify({
            "message": f"This request needs {blood_request.blood_group}, which doesn't "
                       f"match your blood group ({donor.blood_group})."
        }), 400

    blood_request.assigned_donor_id = donor.id
    blood_request.status = "Assigned"
    db.session.commit()

    try:
        send_donor_assigned_email(blood_request, donor)
    except EmailNotConfiguredError:
        return jsonify({"message": "Request accepted! (Notification email is not configured.)"}), 200
    except smtplib.SMTPException:
        return jsonify({"message": "Request accepted, but the notification email failed to send."}), 200

    return jsonify({"message": "Request accepted! The requester has been notified by email."}), 200
