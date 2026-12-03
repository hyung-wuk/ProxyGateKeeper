from sqlalchemy import func, select
from sqlalchemy.orm import Session

from entity import GameResult, GameSession, GameSessionRequest, PlayerAnswer, Request, RequestAnswer, Stage
from entity.game_session import COMPLETED, OPEN_GAME_STATUSES


def _open_games(guest_id: int):
    return select(GameSession).where(
        GameSession.guest_session_id == guest_id,
        GameSession.status.in_(OPEN_GAME_STATUSES),
    )


def list_open_game_ids(session: Session, guest_id: int) -> dict[int, int]:
    return {game.stage_id: game.id for game in session.scalars(_open_games(guest_id))}


def list_completed_days(session: Session, guest_id: int) -> set[int]:
    statement = (
        select(Stage.day)
        .join(GameSession, GameSession.stage_id == Stage.id)
        .where(GameSession.guest_session_id == guest_id, GameSession.status == COMPLETED)
        .distinct()
    )
    return set(session.scalars(statement))


def find_open_game(session: Session, guest_id: int, stage_id: int):
    return session.scalars(_open_games(guest_id).where(GameSession.stage_id == stage_id)).one_or_none()


def find_owned_game(session: Session, guest_id: int, game_id: int):
    return session.scalars(select(GameSession).where(
        GameSession.id == game_id,
        GameSession.guest_session_id == guest_id,
    )).one_or_none()


def list_owned_game_summaries(session: Session, guest_id: int):
    statement = (
        select(
            GameSession.id,
            GameSession.stage_id,
            Stage.day,
            GameSession.status,
            GameSession.started_at_ms,
            GameSession.completed_at_ms,
        )
        .join(Stage, Stage.id == GameSession.stage_id)
        .where(GameSession.guest_session_id == guest_id)
        .order_by(GameSession.started_at_ms.desc(), GameSession.id.desc())
    )
    return session.execute(statement).all()


def list_active_questions(session: Session, stage_id: int):
    statement = (
        select(Request, RequestAnswer)
        .outerjoin(RequestAnswer)
        .where(Request.stage_id == stage_id, Request.is_active == 1)
    )
    return session.execute(statement).all()


def save_game(session: Session, game: GameSession, requests: list[GameSessionRequest]) -> None:
    session.add(game)
    session.flush()
    for request in requests:
        request.game_session_id = game.id
    session.add_all(requests)


def list_game_requests_with_answers(session: Session, game_id: int, through_sequence_no: int):
    statement = (
        select(GameSessionRequest, PlayerAnswer)
        .outerjoin(PlayerAnswer)
        .where(
            GameSessionRequest.game_session_id == game_id,
            GameSessionRequest.sequence_no <= through_sequence_no,
        )
        .order_by(GameSessionRequest.sequence_no)
    )
    return session.execute(statement).all()


def find_game_request(session: Session, game_id: int, request_id: str):
    return session.get(GameSessionRequest, (game_id, request_id))


def find_player_answer(session: Session, game_id: int, request_id: str):
    return session.get(PlayerAnswer, (game_id, request_id))


def save_player_answer(session: Session, answer: PlayerAnswer) -> None:
    session.add(answer)


def count_player_answers(session: Session, game_id: int) -> int:
    return session.execute(
        select(func.count()).select_from(PlayerAnswer).where(PlayerAnswer.game_session_id == game_id)
    ).scalar_one()


def find_game_result(session: Session, game_id: int):
    return session.get(GameResult, game_id)


def save_game_result(session: Session, result: GameResult) -> None:
    session.add(result)
