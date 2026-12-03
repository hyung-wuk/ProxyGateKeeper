import secrets
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from sqlalchemy import select

from app import create_app
from entity import PlayerAnswer
import service.game_session_service as games


class AnswerUpdateTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.app = create_app({
            "TESTING": True,
            "DATABASE": Path(self.folder.name) / "test.sqlite3",
            "SECRET_KEY": secrets.token_hex(32),
        })
        self.addCleanup(self.app.extensions["db_session_factory"].kw["bind"].dispose)
        self.client = self.app.test_client()
        guest = self.client.post("/api/guest-session", json={}, headers={"Origin": "http://localhost"})
        self.headers = {"X-CSRF-Token": guest.json["data"]["csrfToken"]}
        self.enterContext(patch.object(games, "FIRST_REQUEST_DELAY_MS", 0))
        self.enterContext(patch.object(games, "REQUEST_INTERVAL_MS", 1))
        stage = self.client.get("/api/stages").json["data"]["stages"][0]
        game = self.client.post("/api/game-sessions", json={"stageId": stage["id"]}, headers=self.headers).json["data"]
        self.game_id = game["gameSessionId"]
        self.enterContext(patch.object(games, "_now_ms", return_value=time.time_ns() // 1_000_000 + 1000))
        self.game = self.client.get(f"/api/game-sessions/{self.game_id}").json["data"]
        self.request_id = self.game["requests"][0]["id"]
        self.path = f"/api/game-sessions/{self.game_id}/answers"

    def submit(self, action="approve", reason=None, request_id=None):
        return self.client.post(self.path, json={"requestId": request_id or self.request_id, "action": action, "reason": reason}, headers=self.headers)

    def test_replacement_updates_answer_and_time_without_increasing_count(self):
        first = self.submit()
        self.assertEqual(first.status_code, 201)
        with self.app.extensions["db_session_factory"]() as session:
            before = session.scalar(select(PlayerAnswer).where(PlayerAnswer.game_session_id == self.game_id, PlayerAnswer.request_id == self.request_id)).submitted_at_ms
        reason = self.game["reasons"][0]["id"]
        with patch.object(games, "_now_ms", return_value=before + 123):
            changed = self.submit("block", reason)
        self.assertEqual(changed.status_code, 200)
        self.assertEqual(changed.json["data"]["processedCount"], 1)
        self.assertEqual(changed.json["data"]["decision"], {"action": "block", "reason": reason})
        with self.app.extensions["db_session_factory"]() as session:
            answer = session.scalar(select(PlayerAnswer).where(PlayerAnswer.game_session_id == self.game_id, PlayerAnswer.request_id == self.request_id))
            self.assertEqual(answer.submitted_at_ms, before + 123)
            self.assertEqual(answer.action, "block")

    def test_identical_retry_keeps_one_answer(self):
        self.assertEqual(self.submit().status_code, 201)
        retry = self.submit()
        self.assertEqual(retry.status_code, 200)
        self.assertEqual(retry.json["data"]["processedCount"], 1)

    def test_completed_game_rejects_same_or_changed_answer_and_keeps_result(self):
        for request in self.game["requests"]:
            self.assertIn(self.submit(request_id=request["id"]).status_code, (200, 201))
        result = self.client.post(f"/api/game-sessions/{self.game_id}/finish", headers=self.headers)
        self.assertEqual(result.status_code, 200)
        for action, reason in [("approve", None), ("block", self.game["reasons"][0]["id"])]:
            response = self.submit(action, reason)
            self.assertEqual(response.status_code, 409)
            self.assertEqual(response.json["error"]["code"], "GAME_ALREADY_COMPLETED")
        self.assertEqual(self.client.get(f"/api/game-sessions/{self.game_id}/result").json, result.json)
        self.assertEqual(self.client.post(f"/api/game-sessions/{self.game_id}/finish", headers=self.headers).json, result.json)

    def test_existing_ownership_csrf_and_reason_checks_remain(self):
        body = {"requestId": self.request_id, "action": "approve", "reason": None}
        self.assertEqual(self.client.post(self.path, json=body).status_code, 403)
        other = self.app.test_client()
        guest = other.post("/api/guest-session", json={}, headers={"Origin": "http://localhost"})
        self.assertEqual(other.post(self.path, json=body, headers={"X-CSRF-Token": guest.json["data"]["csrfToken"]}).status_code, 404)
        self.assertEqual(self.submit("block", "not-a-valid-reason").status_code, 400)
        self.assertEqual(self.submit(request_id="not-an-assigned-request").status_code, 404)


if __name__ == "__main__":
    unittest.main()
