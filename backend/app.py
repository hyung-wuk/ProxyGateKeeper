import os
import secrets
from pathlib import Path

from flask import Flask

from controller.game_session_controller import game_api
from controller.guest_controller import guest_api
from controller.stage_controller import stage_api
from database.db import init_db


def create_app(test_config=None):
    frontend = Path(__file__).resolve().parents[1] / "frontend"
    app = Flask(__name__, static_folder=frontend, static_url_path="/ui")
    app.config.from_mapping(
        DATABASE=Path(app.instance_path) / "gatekeeper.sqlite3",
        SECRET_KEY=os.environ.get("GATEKEEPER_SECRET_KEY") or secrets.token_hex(32),
    )

    if test_config is not None:
        app.config.update(test_config)

    init_db(app)
    app.register_blueprint(game_api)
    app.register_blueprint(guest_api)
    app.register_blueprint(stage_api)

    @app.get("/")
    def index():
        return app.send_static_file("index.html")

    return app
