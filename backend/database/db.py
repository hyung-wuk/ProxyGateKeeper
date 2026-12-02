from contextlib import contextmanager
from pathlib import Path

from flask import current_app, g
from sqlalchemy import URL, create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from entity import Base

from .day01 import seed_day01
from .day02 import seed_day02
from .day03 import seed_day03
from .day04 import seed_day04


def init_db(app):
    database = Path(app.config["DATABASE"])
    database.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(database)))
    event.listen(engine, "connect", _enable_foreign_keys)
    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine)
    with session_factory.begin() as session:
        seed_day01(session)
        seed_day02(session)
        seed_day03(session)
        seed_day04(session)
    app.extensions["db_session_factory"] = session_factory
    app.teardown_appcontext(_close_db)


def get_session() -> Session:
    if "db_session" not in g:
        g.db_session = current_app.extensions["db_session_factory"]()
    return g.db_session


@contextmanager
def transaction(*, write: bool = False):
    with current_app.extensions["db_session_factory"].begin() as session:
        # SQLite's default driver mode leaves SELECTs outside a transaction.
        session.connection().exec_driver_sql("BEGIN IMMEDIATE" if write else "BEGIN")
        yield session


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
