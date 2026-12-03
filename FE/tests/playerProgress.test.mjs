import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { loadPlayerProgress } from '../src/api/progress.ts';
import { getGameHistory } from '../src/api/history.ts';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const summary = (id, status = 'COMPLETED') => ({ gameSessionId: id, stageId: 1, day: 1, status, startedAt: `2026-12-03T01:00:${String(id).padStart(2, '0')}.000Z`, completedAt: status === 'COMPLETED' ? '2026-12-03T02:00:00.000Z' : null });
const result = id => ({ gameSessionId: id, status: 'COMPLETED', total: 1, correct: 1, accuracy: 100, malicious: 0, approved: 1, blocked: 0, reasonCorrect: 0, reasonAccuracy: null, rows: [{id:'R',host:'portal.test',method:'GET',url:'/',decision:{action:'approve',reason:null},expected:{action:'approve',reason:null,explanation:'정상',evidence:'GET /'},classificationCorrect:true,reasonCorrect:true,correct:true}] });
const reply = (data, status = 200) => new Response(JSON.stringify({ data }), { status });
const failure = status => new Response(JSON.stringify({ error: { message: '테스트 오류' } }), { status });
const previous = () => ({ sessions: [summary(1)], attempts: [{ ...summary(1), result: result(1) }], warning: '', syncFailed: false });

test('서버 전체 이력에서 완료한 판만 조회하고 실제 서버 시각과 반복 제출을 유지한다', async () => {
  const calls = [];
  globalThis.fetch = async url => {
    calls.push(url);
    return url === '/api/game-sessions' ? reply({gameSessions:[summary(1), summary(2), summary(3,'READY_TO_FINISH')]}) : reply(result(Number(url.split('/')[3])));
  };
  const value = await loadPlayerProgress();
  assert.deepEqual(value.attempts.map(item => item.gameSessionId), [2, 1]);
  assert.equal(value.sessions.length, 3);
  assert.equal(value.attempts[0].completedAt, summary(2).completedAt);
  assert.equal(value.syncFailed, false);
  assert.deepEqual(calls.sort(), ['/api/game-sessions', '/api/game-sessions/1/result', '/api/game-sessions/2/result']);
});

test('목록 통신 실패는 기존 기록을 유지하고 첫 조회 실패는 빈 이력과 구분한다', async () => {
  globalThis.fetch = async () => failure(503);
  const old = previous();
  const retained = await loadPlayerProgress(old);
  assert.deepEqual(retained.attempts, old.attempts);
  assert.equal(retained.syncFailed, true);
  assert.equal((await loadPlayerProgress()).sessions, null);
});

test('상세 결과 503은 같은 게스트 메모리 캐시만 사용하고 미조회 판도 목록에서 유지한다', async () => {
  globalThis.fetch = async url => url === '/api/game-sessions' ? reply({gameSessions:[summary(1),summary(2)]}) : failure(503);
  const value = await loadPlayerProgress(previous(), new Map([[1, result(1)]]));
  assert.equal(value.attempts.length, 2);
  assert.equal(value.attempts[0].result, null);
  assert.equal(value.attempts[1].result.accuracy, 100);
  assert.equal(value.syncFailed, true);
});

test('404나 미완료 409 결과에는 캐시 정답을 재사용하지 않는다', async () => {
  for (const status of [404, 409]) {
    globalThis.fetch = async url => url === '/api/game-sessions' ? reply({gameSessions:[summary(1)]}) : failure(status);
    const value = await loadPlayerProgress(previous(), new Map([[1,result(1)]]));
    assert.equal(value.attempts[0].result, null);
    assert.equal(value.attempts.length, 1);
  }
});

test('게스트 인증 실패는 이전 결과 캐시를 화면에서 제외한다', async () => {
  for (const failList of [true, false]) {
    globalThis.fetch = async url => url === '/api/game-sessions' && !failList ? reply({gameSessions:[summary(1)]}) : failure(401);
    const value = await loadPlayerProgress(previous(), new Map([[1,result(1)]]));
    assert.equal(value.sessions, null);
    assert.deepEqual(value.attempts, []);
  }
});

test('서버가 빈 이력을 반환하면 로컬 캐시로 가짜 이력을 만들지 않는다', async () => {
  globalThis.fetch = async () => reply({gameSessions:[]});
  const value = await loadPlayerProgress(previous(), new Map([[1,result(1)]]));
  assert.deepEqual(value.sessions, []);
  assert.deepEqual(value.attempts, []);
  assert.equal(value.syncFailed, false);
});

test('중복 판 번호와 완료 시각 누락은 잘못된 서버 응답으로 처리한다', async () => {
  for (const gameSessions of [[summary(1),summary(1)], [{...summary(1),completedAt:null}]]) {
    globalThis.fetch = async () => reply({gameSessions});
    await assert.rejects(getGameHistory(), /서버의 게임 이력/);
  }
});

test('다수 기록의 결과 조회는 최대 네 건씩 실행한다', async () => {
  let active = 0, peak = 0;
  globalThis.fetch = async url => {
    if (url === '/api/game-sessions') return reply({gameSessions:Array.from({length:9},(_,i)=>summary(i+1))});
    active++; peak = Math.max(peak,active);
    await new Promise(resolve => setTimeout(resolve, 5)); active--;
    return reply(result(Number(url.split('/')[3])));
  };
  assert.equal((await loadPlayerProgress()).attempts.length, 9);
  assert.equal(peak, 4);
});
