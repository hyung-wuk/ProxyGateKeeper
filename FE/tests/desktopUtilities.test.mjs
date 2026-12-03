import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alarmTimestamp, defaultAlarmFields, monthCells, moveMonth } from '../src/utils/desktopCalendar.ts';
import { dueAlarms, readAlarms, writeAlarms } from '../src/storage/desktopAlarms.ts';

test('캘린더는 윤년과 월 경계를 포함한 6주를 표시한다', () => {
  const cells=monthCells(2028,2);
  assert.equal(cells.length,42);
  assert.equal(cells.filter(c=>c.currentMonth).length,29);
  assert.ok(cells.some(c=>c.date==='2028-02-29'));
  assert.equal(new Date(cells[0].date).getUTCDay(),0);
  assert.deepEqual(moveMonth(2026,1,-1),{year:2025,month:12});
  assert.deepEqual(moveMonth(2026,12,1),{year:2027,month:1});
});
test('알람 시간을 한국 시간으로 해석하고 잘못된 날짜는 거절한다', () => {
  assert.equal(alarmTimestamp('2026-12-03','09:30'),Date.parse('2026-12-03T00:30:00Z'));
  assert.equal(alarmTimestamp('2026-02-30','09:30'),null);
  assert.equal(alarmTimestamp('2026-12-03','24:00'),null);
  assert.equal(alarmTimestamp('','09:30'),null);
});
test('활성화된 도래 알람만 선택하며 완료·미래 알람은 제외한다', () => {
  const alarms=[{id:'due',at:1000,enabled:true},{id:'future',at:3000,enabled:true},{id:'done',at:1000,enabled:false}];
  assert.deepEqual(dueAlarms(alarms,2000).map(a=>a.id),['due']);
  assert.equal(alarms[0].enabled,true);
});
test('알람 저장소는 잘못된 값과 중복 ID를 정리한다', () => {
  const data=new Map();
  globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  writeAlarms([{id:'a',at:1000,enabled:true},{id:'a',at:2000,enabled:true},{id:'bad',at:9e18,enabled:true}]);
  assert.deepEqual(readAlarms(),[{id:'a',at:2000,enabled:true}]);
  delete globalThis.localStorage;
});

test('알람 기본 날짜와 시각은 자정·연말·윤년 경계에서도 함께 넘어간다', () => {
  assert.deepEqual(defaultAlarmFields(new Date('2026-12-02T14:59:30Z')), {date:'2026-12-03',time:'00:00'});
  assert.deepEqual(defaultAlarmFields(new Date('2026-12-31T14:59:30Z')), {date:'2027-01-01',time:'00:00'});
  assert.deepEqual(defaultAlarmFields(new Date('2028-02-28T14:59:30Z')), {date:'2028-02-29',time:'00:00'});
});
