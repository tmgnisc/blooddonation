import smtplib
from email.message import EmailMessage

from flask import current_app


class EmailNotConfiguredError(Exception):
    pass


def send_donor_assigned_email(blood_request, donor):
    """Email the requester with the assigned donor's contact info.

    Raises EmailNotConfiguredError if SMTP credentials aren't set, or
    smtplib.SMTPException on send failure — callers should catch both
    and surface a flash message rather than let the request crash.
    """
    smtp_email = current_app.config["SMTP_EMAIL"]
    smtp_password = current_app.config["SMTP_APP_PASSWORD"]

    if not smtp_email or not smtp_password:
        raise EmailNotConfiguredError(
            "SMTP_EMAIL / SMTP_APP_PASSWORD are not set in .env."
        )

    message = EmailMessage()
    message["Subject"] = f"JeevanConnect: A donor has been found for {blood_request.patient_name}"
    message["From"] = smtp_email
    message["To"] = blood_request.requester_email
    message.set_content(
        f"Hello {blood_request.requester_name},\n\n"
        f"Good news — a donor has been matched for your blood request "
        f"(Patient: {blood_request.patient_name}, Blood Group: {blood_request.blood_group}).\n\n"
        "Donor details:\n"
        f"  Name: {donor.name}\n"
        f"  Blood Group: {donor.blood_group}\n"
        f"  Phone: {donor.phone}\n"
        f"  Location: {donor.address}\n\n"
        "Please reach out to the donor directly to coordinate the donation.\n\n"
        "- JeevanConnect"
    )

    with smtplib.SMTP(current_app.config["SMTP_HOST"], current_app.config["SMTP_PORT"]) as server:
        server.starttls()
        server.login(smtp_email, smtp_password)
        server.send_message(message)
