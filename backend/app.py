import os
from dotenv import load_dotenv
from flask import Flask, jsonify

from config import Config
from extensions import cors, db, jwt
from routes.admin_routes import admin_bp
from routes.auth_routes import auth_bp
from routes.donor_routes import donor_bp
from routes.public_routes import public_bp

load_dotenv()


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGIN"]}},
        supports_credentials=False,
    )

    app.register_blueprint(auth_bp)
    app.register_blueprint(public_bp)
    app.register_blueprint(donor_bp)
    app.register_blueprint(admin_bp)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "verdant-hope-flask-api"})

    return app


if __name__ == "__main__":
    application = create_app()
    port = int(os.getenv("PORT", "5000"))
    application.run(host="0.0.0.0", port=port, debug=os.getenv("FLASK_ENV") == "development")
