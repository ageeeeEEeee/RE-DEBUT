import { group, groups, catalog, earliestJourneyDate, findGroup, type Group, type RecordItem } from '../data/catalog.ts';
import { dayNumber, isDay, speeds, type Journey, type Segment } from '../domain/timeline.ts';

export type Mark = { watched: boolean; favorite: boolean; updatedAt: number };
export type Saved = {
  version: 1;
  groupId: string;
  journey: Journey | null;
  otherJourneys: Record<string, Journey>;
  marks: Record<string, Mark>;
};
export const storageKey = 're-debut:v1';
export const emptyState: Saved = { version: 1, groupId: group.id, journey: null, otherJourneys: {}, marks: {} };
const map = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const nonnegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
type CatalogContext = { groups: Group[]; catalog: RecordItem[] };

export function parseState(serialized: string, context: CatalogContext = { groups, catalog }): Saved {
  const raw: unknown = JSON.parse(serialized);
  const knownIds = new Set(context.catalog.map(item => item.id));
  if (!map(raw) || raw.version !== 1 || !map(raw.marks)) throw new Error('不支持的备份格式');
  const marks: Saved['marks'] = {};
  for (const [id, mark] of Object.entries(raw.marks)) {
    if (!knownIds.has(id) || !map(mark) || typeof mark.watched !== 'boolean' ||
        typeof mark.favorite !== 'boolean' || !nonnegative(mark.updatedAt)) throw new Error('资料进度无效');
    marks[id] = { watched: mark.watched, favorite: mark.favorite, updatedAt: mark.updatedAt };
  }
  const journey = raw.journey === null ? null : parseJourney(raw.journey, context);
  const artist = context.groups.find(entry => entry.id === (raw.groupId ?? journey?.groupId ?? group.id));
  if (!artist || (journey && journey.groupId !== artist.id)) throw new Error('团体无效');
  const otherJourneys: Saved['otherJourneys'] = {};
  if (raw.otherJourneys !== undefined) {
    if (!map(raw.otherJourneys)) throw new Error('旅程格式无效');
    for (const [id, value] of Object.entries(raw.otherJourneys)) {
      const other = parseJourney(value, context);
      if (other.groupId !== id || id === artist.id) throw new Error('旅程团体无效');
      otherJourneys[id] = other;
    }
  }
  return { version: 1, groupId: artist.id, journey, otherJourneys, marks };
}

function parseJourney(journey: unknown, context: CatalogContext): Journey {
  if (!map(journey)) throw new Error('旅程格式无效');
  const artist = context.groups.find(entry => entry.id === journey.groupId);
  if (!artist || !isDay(journey.start) || journey.start < earliestJourneyDate(artist, context.catalog) ||
      journey.start > '2099-12-31' || !Array.isArray(journey.segments) || !journey.segments.length) {
    throw new Error('旅程格式无效');
  }
  const minOffset = dayNumber(earliestJourneyDate(artist, context.catalog)) - dayNumber(journey.start);
  let lastAt = 0;
  let lastOffset = 0;
  const segments: Journey['segments'] = journey.segments.map((part: unknown, index) => {
    if (!map(part)) throw new Error('旅程时间段无效');
    const jump = part.jump === true;
    if (!nonnegative(part.at) || part.at > 4_102_444_800_000 || part.at < lastAt ||
        typeof part.offset !== 'number' || !Number.isSafeInteger(part.offset) || part.offset < minOffset || part.offset > 1_000_000 ||
        (part.jump !== undefined && !jump) || (!jump && part.offset < lastOffset) || (!index && (jump || part.offset !== 0)) ||
        (part.speed !== speeds[0] && part.speed !== speeds[1] && part.speed !== speeds[2]) ||
        typeof part.paused !== 'boolean' || !map(part.clock) || typeof part.clock.timezone !== 'string' ||
        !nonnegative(part.clock.boundary) || part.clock.boundary > 23) throw new Error('旅程时间段无效');
    new Intl.DateTimeFormat('en', { timeZone: part.clock.timezone });
    lastAt = part.at;
    lastOffset = part.offset;
    const segment: Segment = {
      at: part.at, offset: part.offset, speed: part.speed, paused: part.paused,
      clock: { timezone: part.clock.timezone, boundary: part.clock.boundary }
    };
    if (jump) segment.jump = true;
    return segment;
  });
  return { groupId: artist.id, start: journey.start, segments };
}

export function switchGroup<T extends Pick<Saved, 'groupId' | 'journey' | 'otherJourneys'>>(saved: T, groupId: string): T {
  if (saved.groupId === groupId || !findGroup(groupId)) return saved;
  const { [groupId]: journey, ...otherJourneys } = saved.otherJourneys;
  if (saved.journey) otherJourneys[saved.groupId] = saved.journey;
  return { ...saved, groupId, journey: journey ?? null, otherJourneys };
}

export function loadState(storage: Pick<Storage, 'getItem'>): Saved {
  const value = storage.getItem(storageKey);
  return value ? parseState(value) : emptyState;
}
