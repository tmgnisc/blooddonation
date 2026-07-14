from functools import wraps

from flask import jsonify, redirect, request, session, url_for


def _wants_json():
    return request.path.startswith("/api/") or request.is_json


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not session.get("user_id"):
            if _wants_json():
                return jsonify({"message": "Please log in to continue."}), 401
            return redirect(url_for("pages.login_page"))
        return view(*args, **kwargs)

    return wrapped


def admin_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if not session.get("admin_id"):
            if _wants_json():
                return jsonify({"message": "Please log in as admin to continue."}), 401
            return redirect(url_for("pages.login_page"))
        return view(*args, **kwargs)

    return wrapped
