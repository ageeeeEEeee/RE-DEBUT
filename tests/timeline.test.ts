import test from 'node:test';
import assert from 'node:assert/strict';
import { changeJourney, createJourney, journeyView, localDay } from '../src/domain/timeline.ts';
import { catalog, eventsBetween, validateCatalog } from '../src/data/catalog.ts';
import { emptyState, parseState } from '../src/storage/state.ts';

const at = Date.parse;
const utc = { timezone: 'UTC', boundary: 0 };
const start = (date = '2007-08-05', time = '2024-02-27T13:00:00Z') => createJourney('twice', date, at(time), utc);
const view = (journey: ReturnType<typeof start>, time: string) => journeyView(journey, at(time));

test('advances by calendar boundaries and crosses real and historical leap days', () => {
  const journey = start('2000-02-28');
  assert.equal(view(journey, '2024-02-27T23:59:59Z').date, '2000-02-28');
  assert.equal(view(journey, '2024-02-28T00:00:00Z').date, '2000-02-29');
  assert.equal(view(journey, '2024-02-29T00:00:00Z').date, '2000-03-01');
  assert.equal(view(start(), '2024-02-28T00:00:00Z').date, '2007-08-06');
});

test('7× returns the full crossed range and preserves it when settings change that day', () => {
  const journey = changeJourney(start(), at('2024-02-27T15:00:00Z'), { speed: 7 });
  const current = view(journey, '2024-02-28T00:00:00Z');
  assert.equal(current.from, '2007-08-06');
  assert.equal(current.date, '2007-08-12');
  const changed = changeJourney(journey, at('2024-02-28T01:00:00Z'), { speed: 3 });
  assert.equal(view(changed, '2024-02-28T22:00:00Z').from, current.from);
  assert.equal(view(changed, '2024-02-29T00:00:00Z').from, '2007-08-13');
  assert.equal(view(changed, '2024-02-29T00:00:00Z').date, '2007-08-15');
});

test('pause, reload and resume keep the settled position', () => {
  const journey = start('2015-10-20');
  const paused = changeJourney(journey, at('2024-02-28T07:00:00Z'), { paused: true });
  const restored = parseState(JSON.stringify({ ...emptyState, journey: paused })).journey!;
  assert.equal(view(restored, '2024-03-01T07:00:00Z').date, '2015-10-21');
  const resumed = changeJourney(restored, at('2024-03-01T07:00:00Z'), { paused: false });
  assert.equal(view(resumed, '2024-03-01T23:59:00Z').date, '2015-10-21');
  assert.equal(view(resumed, '2024-03-02T00:00:00Z').date, '2015-10-22');
});

test('time zones, configurable boundaries and daylight saving use local civil dates', () => {
  const clock = { timezone: 'Asia/Shanghai', boundary: 4 };
  const journey = createJourney('twice', '2015-10-20', at('2024-01-01T08:00:00Z'), clock);
  assert.equal(view(journey, '2024-01-01T19:59:00Z').day, 1);
  assert.equal(view(journey, '2024-01-01T20:00:00Z').day, 2);
  const switched = changeJourney(journey, at('2024-01-01T20:00:00Z'), { clock: utc });
  assert.equal(view(switched, '2024-01-01T20:01:00Z').day, 2);
  const ny = { timezone: 'America/New_York', boundary: 0 };
  assert.equal(localDay(at('2024-03-11T04:00:00Z'), ny) - localDay(at('2024-03-10T05:00:00Z'), ny), 1);
  assert.equal(localDay(at('2024-11-04T05:00:00Z'), ny) - localDay(at('2024-11-03T04:00:00Z'), ny), 1);
});

test('catalog has unique records, checked sources and accurate inclusive intervals', () => {
  assert.ok(catalog.length >= 30);
  validateCatalog(catalog);
  assert.ok(catalog.every(item => item.artwork));
  assert.throws(() => validateCatalog([...catalog, catalog[0]]), /重复/);
  assert.throws(() => validateCatalog([{ ...catalog[0], date: '2025-02-29' }]), /无效/);
  assert.deepEqual(eventsBetween('2015-10-18', '2015-10-22').map(item => item.id), ['story-begins']);
});

test('invalid backup version and corrupt marks are rejected', () => {
  assert.throws(() => parseState('{"version":2}'));
  assert.throws(() => parseState('{"version":1,"journey":null,"marks":{"unknown":{}}}'));
  assert.deepEqual(parseState(JSON.stringify(emptyState)), emptyState);
});
