from datetime import datetime

from extensions import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), nullable=False, unique=True)
    phone = db.Column(db.String(20), nullable=False, unique=True)
    password_hash = db.Column(db.String(255), nullable=False)
    blood_group = db.Column(db.String(5), nullable=False)
    age = db.Column(db.Integer, nullable=False)
    address = db.Column(db.String(255), nullable=False)
    is_available = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    assigned_requests = db.relationship("BloodRequest", backref="donor", lazy=True)
    donations = db.relationship(
        "Donation", backref="donor", lazy=True,
        order_by="Donation.donation_date.desc()",
        cascade="all, delete-orphan",
    )

    def initials(self):
        parts = self.name.split()
        letters = "".join(p[0] for p in parts[:2])
        return letters.upper() or "U"


class Admin(db.Model):
    __tablename__ = "admins"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, default="Admin")
    email = db.Column(db.String(150), nullable=False, unique=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class BloodRequest(db.Model):
    __tablename__ = "blood_requests"

    id = db.Column(db.Integer, primary_key=True)
    patient_name = db.Column(db.String(100), nullable=False)
    blood_group = db.Column(db.String(5), nullable=False)
    location = db.Column(db.String(150), nullable=False)
    urgency = db.Column(db.String(10), nullable=False, default="medium")
    message = db.Column(db.Text, nullable=True)

    requester_name = db.Column(db.String(100), nullable=False)
    requester_email = db.Column(db.String(150), nullable=False)
    requester_phone = db.Column(db.String(20), nullable=False)

    status = db.Column(db.String(20), nullable=False, default="Pending")
    assigned_donor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Donation(db.Model):
    """A donor's self-logged donation history entry (manually tracked by
    the donor, independent of any matched BloodRequest)."""

    __tablename__ = "donations"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    donation_date = db.Column(db.Date, nullable=False)
    hospital_name = db.Column(db.String(150), nullable=False)
    location = db.Column(db.String(150), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
