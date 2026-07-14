from datetime import date, timedelta

from flask import Blueprint, render_template, request, session

from auth_utils import login_required
from models import BloodRequest, User

pages_bp = Blueprint("pages", __name__)

DONATION_ELIGIBILITY_DAYS = 90


def _latest_requests(limit=15):
    """The most recent blood requests, of any status. Shown to every
    logged-in donor so accepted/completed requests stay visible (with
    their status) instead of disappearing once someone acts on them."""
    return (
        BloodRequest.query.order_by(BloodRequest.created_at.desc())
        .limit(limit)
        .all()
    )


# ---------------------------------------------------------------------
# Public marketing pages
# ---------------------------------------------------------------------

@pages_bp.route("/")
@pages_bp.route("/index.html")
def index():
    return render_template("index.html")


@pages_bp.route("/aboutus.html")
def aboutus():
    return render_template("aboutus.html")


@pages_bp.route("/becomeDonor.html")
def become_donor():
    return render_template("becomeDonor.html")


@pages_bp.route("/contactus.html")
def contactus():
    return render_template("contactus.html")


@pages_bp.route("/findDonor.html")
def find_donor():
    blood_group = request.args.get("blood", "").strip()
    location = request.args.get("location", "").strip()
    availability = request.args.get("availability", "").strip()

    query = User.query
    if blood_group:
        query = query.filter(User.blood_group == blood_group)
    if location:
        query = query.filter(User.address.ilike(f"%{location}%"))
    if availability == "Available":
        query = query.filter(User.is_available.is_(True))
    elif availability == "Unavailable":
        query = query.filter(User.is_available.is_(False))

    donors = query.order_by(User.is_available.desc(), User.created_at.desc()).all()
    return render_template("findDonor.html", donors=donors)


@pages_bp.route("/requestBlood.html")
def request_blood():
    return render_template("requestBlood.html")


@pages_bp.route("/login.html")
def login_page():
    return render_template("login.html")


@pages_bp.route("/registration.html")
def registration_page():
    return render_template("registration.html")


@pages_bp.route("/logout.html")
def logout_page():
    session.pop("user_id", None)
    return render_template("logout.html")


# ---------------------------------------------------------------------
# Logged-in donor pages
# ---------------------------------------------------------------------

@pages_bp.route("/dashboard.html")
@login_required
def dashboard():
    from extensions import db

    donor = db.session.get(User, session["user_id"])

    total_donations = len(donor.donations)
    last_donation = donor.donations[0] if donor.donations else None

    latest_requests = _latest_requests()
    active_count = BloodRequest.query.filter_by(status="Pending").count()

    return render_template(
        "dashboard.html",
        total_donations=total_donations,
        last_donation=last_donation,
        latest_requests=latest_requests,
        active_count=active_count,
    )


@pages_bp.route("/myprofile.html")
@login_required
def myprofile():
    return render_template("myprofile.html")


@pages_bp.route("/myrequests.html")
@login_required
def myrequests():
    return render_template("myrequests.html")


@pages_bp.route("/mydonations.html")
@login_required
def mydonations():
    from extensions import db

    donor = db.session.get(User, session["user_id"])
    donations = donor.donations
    total = len(donations)

    if donations:
        next_eligible = donations[0].donation_date + timedelta(days=DONATION_ELIGIBILITY_DAYS)
        days_remaining = (next_eligible - date.today()).days
    else:
        days_remaining = 0

    return render_template(
        "mydonations.html",
        donations=donations,
        total_donations=total,
        lives_saved=total * 3,
        days_remaining=days_remaining,
    )


@pages_bp.route("/changepassword.html")
@login_required
def changepassword():
    return render_template("changepassword.html")
