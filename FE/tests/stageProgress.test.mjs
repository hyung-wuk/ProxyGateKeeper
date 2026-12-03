import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPlayStage, getAttemptNumber } from '../src/utils/stageProgress.ts';

test('스테이지 시작 가능 여부는 서버 available과 unlocked를 모두 따른다', () => {
  assert.equal(canPlayStage({ day: 1, available: true, unlocked: false }), false);
  assert.equal(canPlayStage({ day: 4, available: true, unlocked: true }), true);
  assert.equal(canPlayStage({ available: false, unlocked: true }), false);
});

test('결과 상세 조회나 재도전 여부가 서버 해금 상태를 바꾸지 않는다', () => {
  assert.equal(canPlayStage({ day: 2, available: true, unlocked: true, completed: false }), true);
  assert.equal(canPlayStage({ day: 1, available: true, unlocked: true, completed: true, activeGameSessionId: 20 }), true);
});

test('같은 DAY의 각 제출은 별도 번호로 계산한다', () => {
  const attempts = [{ day: 1, gameSessionId: 11 }, { day: 2, gameSessionId: 9 }, { day: 1, gameSessionId: 7 }];
  assert.equal(getAttemptNumber(attempts[0], attempts), 2);
  assert.equal(getAttemptNumber(attempts[2], attempts), 1);
  assert.equal(getAttemptNumber(attempts[1], attempts), 1);
});
