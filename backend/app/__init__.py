from __future__ import annotations

from flask import Flask, jsonify
from flask_cors import CORS

from app.config import Config
from app.db import init_db
from app.routes.ai import ai_bp
from app.routes.auth import auth_bp
from app.routes.batches import batches_bp
from app.routes.dashboard import dashboard_bp
from app.routes.health import health_bp
from app.routes.matching import matching_bp
from app.routes.offers import offers_bp
from app.routes.recipients import recipients_bp


def create_app(config_object: type[Config] | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_object or Config)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", [])}},
        supports_credentials=False,
    )

    init_db(app)
    app.register_blueprint(health_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(recipients_bp, url_prefix="/api")
    app.register_blueprint(batches_bp, url_prefix="/api")
    app.register_blueprint(matching_bp, url_prefix="/api")
    app.register_blueprint(offers_bp, url_prefix="/api")
    app.register_blueprint(dashboard_bp, url_prefix="/api")
    app.register_blueprint(ai_bp, url_prefix="/api")

    @app.errorhandler(404)
    def handle_not_found(_error):
        return jsonify({"error": "Not found", "message": "The requested resource does not exist."}), 404

    @app.errorhandler(500)
    def handle_server_error(_error):
        return jsonify({"error": "Internal server error", "message": "An unexpected error occurred."}), 500

    return app
