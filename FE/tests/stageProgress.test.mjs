import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPlayStage, getAttemptNumber } from '../src/utils/stageProgress.ts';
import { mergeAttemptReferences, writeAttemptIndex, readAttemptIndex } from '../src/storage/attemptStorage.ts';

const stage = (day, available = true) => ({day, available});
const completed = (day, gameSessionId) => ({day, gameSessionId, result: {status: 'COMPLETED', accuracy: 0}});

test('제출 전에는 DAY 01만 시작할 수 있다', () => {
  assert.deepEqual([1, 2, 3, 4].map(day => canPlayStage(stage(day), [])), [true, false, false, false]);
});
test('0점으로 제출해도 다음 DAY가 열리고 이전 DAY의 재도전은 유지된다', () => {
  const attempts = [completed(1, 1)];
  assert.deepEqual([1, 2, 3, 4].map(day => canPlayStage(stage(day), attempts)), [true, true, false, false]);
  attempts.push(completed(2, 2));
  assert.deepEqual([1, 2, 3, 4].map(day => canPlayStage(stage(day), attempts)), [true, true, true, false]);
  attempts.push(completed(3, 3));
  assert.equal(canPlayStage(stage(4), attempts), true);
  assert.equal(canPlayStage(stage(4, false), attempts), false);
});
test('같은 DAY도 판 번호가 다르면 이력을 합치지 않는다', () => {
  const first = completed(1, 7), second = completed(1, 11);
  const references = mergeAttemptReferences([first], [second], [first]);
  assert.equal(references.length, 2);
  assert.equal(getAttemptNumber(first, references), 1);
  assert.equal(getAttemptNumber(second, references), 2);
});
test('저장소가 차단되어도 게임 처리를 중단하지 않는다', () => {
  globalThis.localStorage = { getItem() {throw new Error('blocked');}, setItem() {throw new Error('blocked');} };
  assert.deepEqual(readAttemptIndex(), []);
  assert.equal(writeAttemptIndex([]), false);
  delete globalThis.localStorage;
});
