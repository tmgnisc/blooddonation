import smtplib

from flask import Blueprint, jsonify, render_template, request, session

from auth_utils import admin_required
from extensions import db
from mail import EmailNotConfiguredError, send_donor_assigned_email
from models import BloodRequest, User

admin_bp = Blueprint("admin", __name__)


# ---------------------------------------------------------------------
# Admin auth
#
# There is no separate admin login page — admins log in through the same
# /login.html / POST /api/login as donors (see routes/auth.py), which
# checks the Admin table and sets session["admin_id"] when it matches.
# This blueprint only keeps the logout endpoint and the protected pages.
# ---------------------------------------------------------------------

@admin_bp.route("/api/admin/logout", methods=["POST"])
def admin_logout():
    session.pop("admin_id", None)
    return jsonify({"message": "Logged out."}), 200


# ---------------------------------------------------------------------
# Admin pages
# ---------------------------------------------------------------------

@admin_bp.route("/admin-dashboard.html")
@admin_required
def admin_dashboard():
    total_donors = User.query.count()
    available_donors = User.query.filter_by(is_available=True).count()
    total_requests = BloodRequest.query.count()
    pending_requests = BloodRequest.query.filter_by(status="Pending").count()
    recent_requests = (
        BloodRequest.query.order_by(BloodRequest.created_at.desc()).limit(5).all()
    )

    return render_template(
        "admin-dashboard.html",
        total_donors=total_donors,
        available_donors=available_donors,
        total_requests=total_requests,
        pending_requests=pending_requests,
        recent_requests=recent_requests,
    )


@admin_bp.route("/admin-donors.html")
@admin_required
def admin_donors():
    donors = User.query.order_by(User.created_at.desc()).all()
    return render_template("admin-donors.html", donors=donors)


@admin_bp.route("/admin-requests.html")
@admin_required
def admin_requests():
    blood_requests = (
        BloodRequest.query.order_by(BloodRequest.created_at.desc()).all()
    )
    donors = User.query.order_by(User.name).all()
    return render_template(
        "admin-requests.html", blood_requests=blood_requests, donors=donors
    )


# ---------------------------------------------------------------------
# Admin actions
# ---------------------------------------------------------------------

@admin_bp.route("/api/admin/requests/<int:request_id>/assign", methods=["POST"])
@admin_required
def assign_donor(request_id):
    data = request.get_json(silent=True) or {}
    donor_id = data.get("donor_id")

    blood_request = BloodRequest.query.get_or_404(request_id)
    donor = db.session.get(User, donor_id) if donor_id else None
    if not donor:
        return jsonify({"message": "Please select a donor to assign."}), 400

    blood_request.assigned_donor_id = donor.id
    blood_request.status = "Assigned"
    db.session.commit()

    try:
        send_donor_assigned_email(blood_request, donor)
    except EmailNotConfiguredError as exc:
        return jsonify({
            "message": "Donor assigned, but the notification email was not sent: "
                       + str(exc)
        }), 200
    except smtplib.SMTPException as exc:
        return jsonify({
            "message": f"Donor assigned, but sending the notification email failed: {exc}"
        }), 200

    return jsonify({"message": f"Donor assigned and requester notified by email."}), 200


@admin_bp.route("/api/admin/requests/<int:request_id>/status", methods=["POST"])
@admin_required
def update_request_status(request_id):
    data = request.get_json(silent=True) or {}
    status = (data.get("status") or "").strip()

    if status not in {"Pending", "Assigned", "Completed", "Cancelled"}:
        return jsonify({"message": "Invalid status."}), 400

    blood_request = BloodRequest.query.get_or_404(request_id)
    blood_request.status = status
    db.session.commit()

    return jsonify({"message": "Status updated."}), 200
