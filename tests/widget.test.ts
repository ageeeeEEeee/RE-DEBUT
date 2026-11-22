import test from 'node:test';
import assert from 'node:assert/strict';
import { changeJourney, createJourney, jumpJourney } from '../src/domain/timeline.ts';
import { importWidgetJourney, nextWidgetRefresh, startWidgetJourney, widgetSummary } from '../src/widget/model.ts';

const shanghai = { timezone: 'Asia/Shanghai', boundary: 0 };
const noon = Date.parse('2026-11-22T04:00:00Z');

test('first widget run uses the web debut record and later shows the empty state', () => {
  const journey = startWidgetJourney(noon, shanghai.timezone);
  const debut = widgetSummary(journey, noon);
  assert.equal(debut.date, '2015-10-20');
  assert.equal(debut.day, 1);
  assert.deepEqual(debut.items.map(item => item.id), ['story-begins']);
  const tomorrow = widgetSummary(journey, noon + 86_400_000);
  assert.equal(tomorrow.date, '2015-10-21');
  assert.deepEqual(tomorrow.items, []);
});

test('imports the web journey with pause and speed preserved', () => {
  const initial = createJourney('twice', '2019-07-16', noon, shanghai, 7);
  const changed = changeJourney(initial, noon + 86_400_000, { paused: true });
  const raw = JSON.stringify({ version: 1, journey: changed, marks: {} });
  const imported = importWidgetJourney(raw);
  const summary = widgetSummary(imported, noon + 86_400_000);
  assert.equal(summary.date, '2019-07-23');
  assert.equal(summary.paused, true);
  assert.equal(summary.speed, 7);
  assert.deepEqual(summary.items.map(item => item.id), ['happy-happy']);
  assert.equal(widgetSummary(imported, noon + 3 * 86_400_000).date, summary.date);
  assert.throws(() => importWidgetJourney('{"version":1,"journey":null,"marks":{}}'), /没有旅程/);
});

test('requests refresh at the next configured boundary across DST', () => {
  const examples = [
    { now: '2026-11-22T04:00:00Z', clock: { ...shanghai, boundary: 4 }, next: '2026-11-22T20:00:00Z' },
    { now: '2024-03-10T05:00:00Z', clock: { timezone: 'America/New_York', boundary: 0 }, next: '2024-03-11T04:00:00Z' },
    { now: '2024-11-03T04:00:00Z', clock: { timezone: 'America/New_York', boundary: 0 }, next: '2024-11-04T05:00:00Z' }
  ];
  for (const { now, clock, next } of examples) {
    const actual = nextWidgetRefresh(Date.parse(now), clock).getTime();
    assert.ok(actual >= Date.parse(next) && actual < Date.parse(next) + 1000);
  }
});

test('uses the selected group after starting or importing a SEVENTEEN journey', () => {
  const initial = startWidgetJourney(noon, shanghai.timezone, 'seventeen');
  const raw = JSON.stringify({ version: 1, groupId: 'seventeen', journey: initial, marks: {} });
  const debut = widgetSummary(importWidgetJourney(raw), noon);
  assert.equal(debut.groupName, 'SEVENTEEN');
  assert.equal(debut.date, '2015-05-26');
  assert.deepEqual(debut.items.map(item => item.id), ['seventeen-debut']);
  const release = widgetSummary(initial, noon + 3 * 86_400_000);
  assert.deepEqual(release.items.map(item => item.id), ['seventeen-17-carat']);
});

test('starting an iLiFE! widget journey shows the stage debut', () => {
  const journey = startWidgetJourney(noon, shanghai.timezone, 'ilife');
  const debut = widgetSummary(journey, noon);
  assert.equal(debut.groupName, 'iLiFE!');
  assert.equal(debut.date, '2020-07-19');
  assert.deepEqual(debut.items.map(item => item.id), ['ilife-debut']);
  const jump = jumpJourney(journey, '2020-06-27', noon);
  const raw = JSON.stringify({ version: 1, groupId: 'ilife', journey: jump, marks: {} });
  const jumped = widgetSummary(importWidgetJourney(raw), noon);
  assert.equal(jumped.date, '2020-06-27');
  assert.deepEqual(jumped.items.map(item => item.id), ['ilife-first-live']);
});
