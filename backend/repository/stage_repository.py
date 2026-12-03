from sqlalchemy import select
from sqlalchemy.orm import Session

from entity import Stage


def list_stages(session: Session):
    return session.scalars(select(Stage).order_by(Stage.day)).all()


def find_stage(session: Session, stage_id: int):
    return session.get(Stage, stage_id)
