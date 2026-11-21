import { group, catalog } from '../data/catalog.ts';
import { isDay, speeds, type Journey } from '../domain/timeline.ts';

export type Mark = { watched: boolean; favorite: boolean; updatedAt: number };
export type Saved = { version: 1; journey: Journey | null; marks: Record<string, Mark> };
export const storageKey = 're-debut:v1';
export const emptyState: Saved = { version: 1, journey: null, marks: {} };
const map = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const nonnegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const knownIds = new Set(catalog.map(item => item.id));

export function parseState(serialized: string): Saved {
  const raw: unknown = JSON.parse(serialized);
  if (!map(raw) || raw.version !== 1 || !map(raw.marks)) throw new Error('不支持的备份格式');
  const marks: Saved['marks'] = {};
  for (const [id, mark] of Object.entries(raw.marks)) {
    if (!knownIds.has(id) || !map(mark) || typeof mark.watched !== 'boolean' ||
        typeof mark.favorite !== 'boolean' || !nonnegative(mark.updatedAt)) throw new Error('资料进度无效');
    marks[id] = { watched: mark.watched, favorite: mark.favorite, updatedAt: mark.updatedAt };
  }
  if (raw.journey === null) return { version: 1, journey: null, marks };
  const journey = raw.journey;
  if (!map(journey) || journey.groupId !== group.id || !isDay(journey.start) || journey.start < group.debut ||
      journey.start > '2099-12-31' || !Array.isArray(journey.segments) || !journey.segments.length) {
    throw new Error('旅程格式无效');
  }
  let lastAt = 0;
  let lastOffset = 0;
  const segments: Journey['segments'] = journey.segments.map((part: unknown, index) => {
    if (!map(part) || !nonnegative(part.at) || part.at > 4_102_444_800_000 ||
        part.at < lastAt || !nonnegative(part.offset) || part.offset > 1_000_000 ||
        part.offset < lastOffset || (!index && part.offset !== 0) ||
        (part.speed !== speeds[0] && part.speed !== speeds[1] && part.speed !== speeds[2]) ||
        typeof part.paused !== 'boolean' || !map(part.clock) || typeof part.clock.timezone !== 'string' ||
        !nonnegative(part.clock.boundary) || part.clock.boundary > 23) throw new Error('旅程时间段无效');
    new Intl.DateTimeFormat('en', { timeZone: part.clock.timezone });
    lastAt = part.at;
    lastOffset = part.offset;
    return {
      at: part.at, offset: part.offset, speed: part.speed, paused: part.paused,
      clock: { timezone: part.clock.timezone, boundary: part.clock.boundary }
    };
  });
  return { version: 1, journey: { groupId: group.id, start: journey.start, segments }, marks };
}

export function loadState(storage: Pick<Storage, 'getItem'>): Saved {
  const value = storage.getItem(storageKey);
  return value ? parseState(value) : emptyState;
}
