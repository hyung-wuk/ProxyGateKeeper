from pathlib import Path

from flask import current_app, g
from sqlalchemy import URL, create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from entity import Base


def init_db(app):
    database = Path(app.config["DATABASE"])
    database.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(database)))
    event.listen(engine, "connect", _enable_foreign_keys)
    Base.metadata.create_all(engine)
    app.extensions["db_session_factory"] = sessionmaker(bind=engine)
    app.teardown_appcontext(_close_db)


def get_session() -> Session:
    if "db_session" not in g:
        g.db_session = current_app.extensions["db_session_factory"]()
    return g.db_session


def _close_db(_error=None):
    session = g.pop("db_session", None)
    if session is not None:
        session.close()


def _enable_foreign_keys(connection, _connection_record):
    cursor = connection.cursor()
    try:
        cursor.execute("PRAGMA foreign_keys = ON")
    finally:
        cursor.close()
