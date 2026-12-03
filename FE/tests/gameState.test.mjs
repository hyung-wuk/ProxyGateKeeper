import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applySavedAnswer,decisionsFromGame,mergeGameSnapshot} from '../src/utils/gameState.ts';

const approve={action:'approve',reason:null};
const block={action:'block',reason:'sql'};
const initial={status:'IN_PROGRESS',processedCount:1,requests:[{id:'a',decision:approve},{id:'b',decision:null}]};
test('처리 상태는 서버 요청의 저장 결과에서 추출한다',()=>{
 assert.deepEqual(decisionsFromGame(initial),{a:approve});
 const remote={...initial,requests:[{id:'a',decision:block},{id:'b',decision:approve}]};
 assert.deepEqual(decisionsFromGame(remote),{a:block,b:approve});
});
test('저장 응답 적용은 요청 정보를 유지하며 완료 상태와 처리 수를 뒤로 돌리지 않는다',()=>{
 const ready={...initial,status:'READY_TO_FINISH',processedCount:2};
 const saved={requestId:'b',decision:block,processedCount:1,canFinish:false};
 const result=applySavedAnswer(ready,saved);
 assert.equal(result.status,'READY_TO_FINISH');assert.equal(result.processedCount,2);
 assert.deepEqual(result.requests[1].decision,block);
 assert.equal(ready.requests[1].decision,null);
 const completed={...ready,status:'COMPLETED'};
 assert.equal(applySavedAnswer(completed,saved),completed);
});

test('늦게 도착한 제출 전 조회가 확인된 결과·수신 요청·완료 상태를 지우지 않는다',()=>{
 const current={gameSessionId:1,total:2,processedCount:2,status:'COMPLETED',requests:[{id:'a',sequenceNo:1,decision:approve},{id:'b',sequenceNo:2,decision:block}]};
 const incoming={...current,processedCount:0,status:'IN_PROGRESS',requests:[{id:'a',sequenceNo:1,decision:null}],nextPollAfterMs:200};
 const merged=mergeGameSnapshot(current,incoming);
 assert.equal(merged.processedCount,2);assert.equal(merged.receivedCount,2);
 assert.equal(merged.status,'COMPLETED');assert.equal(merged.nextPollAfterMs,null);
 assert.deepEqual(merged.requests[0].decision,approve);
 const updated=mergeGameSnapshot(current,{...current,requests:[{id:'a',sequenceNo:1,decision:block},{id:'b',sequenceNo:2,decision:block}]});
 assert.deepEqual(updated.requests[0].decision,block);
});
