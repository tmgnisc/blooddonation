import pymysql
from flask import Flask, session
from werkzeug.security import generate_password_hash

from config import Config
from extensions import db


def ensure_database_exists():
    """Create the target MySQL database if it doesn't exist yet.

    Flask-SQLAlchemy connects directly to Config.DB_NAME, which MySQL
    requires to already exist, so this runs once at startup with a bare
    connection (no database selected) to create it if needed.
    """
    connection = pymysql.connect(
        host=Config.DB_HOST,
        port=int(Config.DB_PORT),
        user=Config.DB_USER,
        password=Config.DB_PASSWORD,
    )
    try:
        with connection.cursor() as cursor:
            cursor.execute(
                f"CREATE DATABASE IF NOT EXISTS `{Config.DB_NAME}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        connection.commit()
    finally:
        connection.close()


def seed_admin():
    from models import Admin

    if Admin.query.filter_by(email=Config.ADMIN_EMAIL).first():
        return
    admin = Admin(
        name="Admin",
        email=Config.ADMIN_EMAIL,
        password_hash=generate_password_hash(Config.ADMIN_PASSWORD),
    )
    db.session.add(admin)
    db.session.commit()
    print(f"Seeded admin account: {Config.ADMIN_EMAIL}")


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    ensure_database_exists()
    db.init_app(app)

    from routes.pages import pages_bp
    from routes.auth import auth_bp
    from routes.requests_api import requests_bp
    from routes.admin import admin_bp
    from routes.profile import profile_bp
    from routes.donations import donations_bp

    app.register_blueprint(pages_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(requests_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(donations_bp)

    with app.app_context():
        import models  # noqa: F401  (ensures models are registered before create_all)

        db.create_all()
        seed_admin()

    @app.context_processor
    def inject_auth_state():
        from models import Admin, User

        current_user = None
        current_admin = None
        if session.get("user_id"):
            current_user = db.session.get(User, session["user_id"])
        if session.get("admin_id"):
            current_admin = db.session.get(Admin, session["admin_id"])
        return {"current_user": current_user, "current_admin": current_admin}

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)
