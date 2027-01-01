import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const {nextWeekdays,calendarReminder}=runInNewContext(
  readFileSync('pickup.js','utf8')+';({nextWeekdays,calendarReminder})',{crypto});
test('Weekdays start tomorrow in India, skipping weekends across the year boundary',()=>{
  const days=nextWeekdays(Date.parse('2026-12-31T18:30:00Z'));
  assert.deepEqual(Array.from(days,d=>d.toISOString().slice(0,10)),
    ['2027-01-04','2027-01-05','2027-01-06','2027-01-07','2027-01-08']);
  assert.match(calendarReminder(days[0],2),/DTSTART:20270104T103000Z\r\nDTEND:20270104T123000Z/);
});
