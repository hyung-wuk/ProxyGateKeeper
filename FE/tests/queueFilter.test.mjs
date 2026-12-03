import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterQueue } from '../src/utils/queueFilter.ts';
import { hasGuestReturn, rememberGuestReturn, clearGuestReturn } from '../src/storage/guestReturn.ts';

const requests = [{id:'a'}, {id:'b'}, {id:'c'}];
test('세 큐 필터가 처리 상태를 기준으로 나뉜다', () => {
  const decisions = {a:{action:'approve',reason:null},c:{action:'block',reason:'sql'}};
  assert.deepEqual(filterQueue(requests,decisions,'all'),requests);
  assert.deepEqual(filterQueue(requests,decisions,'processed').map(r=>r.id),['a','c']);
  assert.deepEqual(filterQueue(requests,decisions,'pending').map(r=>r.id),['b']);
});
test('결과 저장 후 미처리에서 처리 완료로 이동하고 원본 목록은 유지된다', () => {
  const decisions = {};
  assert.equal(filterQueue(requests,decisions,'pending').length,3);
  decisions.b = {action:'approve',reason:null};
  assert.equal(filterQueue(requests,decisions,'pending').length,2);
  assert.deepEqual(filterQueue(requests,decisions,'processed').map(r=>r.id),['b']);
  assert.equal(requests.length,3);
  assert.deepEqual(filterQueue([],decisions,'processed'),[]);
});
test('복귀 표시는 최초 로그인 전과 수동 로그인 전환을 구분한다', () => {
  const storage=new Map();
  globalThis.localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
  assert.equal(hasGuestReturn(),false);
  rememberGuestReturn();assert.equal(hasGuestReturn(),true);
  storage.set('proxy-gatekeeper.attempts.v1','[]');
  clearGuestReturn();assert.equal(hasGuestReturn(),false);
  storage.delete('proxy-gatekeeper.guest-return.v1');
  assert.equal(hasGuestReturn(),true);
  delete globalThis.localStorage;
});
