export const speeds = [1, 3, 7] as const;
export type Speed = typeof speeds[number];
export type Clock = { timezone: string; boundary: number };
export type Segment = { at: number; offset: number; speed: Speed; paused: boolean; clock: Clock; jump?: true };
export type Journey = { groupId: string; start: string; segments: Segment[] };

const DAY = 86_400_000;
const formatters = new Map<string, Intl.DateTimeFormat>();
export const dayNumber = (date: string) => Date.parse(date + 'T00:00:00Z') / DAY;
export const isoDay = (number: number) => new Date(number * DAY).toISOString().slice(0, 10);
export const addDays = (date: string, days: number) => isoDay(dayNumber(date) + days);
export function isDay(date: unknown): date is string {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(dayNumber(date)) && isoDay(dayNumber(date)) === date;
}

export function localDay(at: number, { timezone, boundary }: Clock) {
  let formatter = formatters.get(timezone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone, calendar: 'iso8601', numberingSystem: 'latn',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
    });
    formatters.set(timezone, formatter);
  }
  const parts = Object.fromEntries(formatter.formatToParts(at).map(({ type, value }) => [type, value]));
  return dayNumber(parts.year + '-' + parts.month + '-' + parts.day) - Number(Number(parts.hour) < boundary);
}

export function createJourney(groupId: string, start: string, at: number, clock: Clock, speed: Speed = 1): Journey {
  return { groupId, start, segments: [{ at, clock, speed, paused: false, offset: 0 }] };
}

export function formatJourneyDay(day: number, unit = '天') {
  return day <= 0 ? '起点前 ' + (1 - day).toLocaleString('zh-CN') + ' 天' : '第 ' + day.toLocaleString('zh-CN') + ' ' + unit;
}

function offsetAt(segment: Segment, at: number) {
  const elapsed = Math.max(0, localDay(at, segment.clock) - localDay(segment.at, segment.clock));
  return segment.offset + (segment.paused ? 0 : elapsed * segment.speed);
}

export function journeyView(journey: Journey, at: number) {
  const segment = journey.segments.at(-1)!;
  const offset = offsetAt(segment, at);
  const today = localDay(at, segment.clock);
  // Compute today's window across segments so a speed or pause change does not hide today's releases.
  let from = offset;
  for (let index = journey.segments.length - 1; index >= 0; index--) {
    const part = journey.segments[index];
    const end = journey.segments[index + 1]?.at ?? Math.max(part.at, at);
    if (localDay(end, segment.clock) >= today &&
        part.clock.timezone === segment.clock.timezone && part.clock.boundary === segment.clock.boundary) {
      const elapsedBeforeToday = Math.max(0, today - localDay(part.at, part.clock) - 1);
      const previous = part.offset + (part.paused ? 0 : elapsedBeforeToday * part.speed);
      const first = localDay(part.at, part.clock) >= today ? part.offset : Math.min(offsetAt(part, end), previous + 1);
      from = Math.min(from, first);
    }
    if (part.jump) break;
  }
  return { ...segment, day: offset + 1, date: addDays(journey.start, offset), from: addDays(journey.start, from) };
}

export function changeJourney(journey: Journey, at: number, changes: Partial<Pick<Segment, 'speed' | 'paused' | 'clock'>>): Journey {
  const last = journey.segments.at(-1)!;
  const effectiveAt = Math.max(last.at, at);
  const next = { speed: last.speed, paused: last.paused, clock: last.clock, ...changes,
    at: effectiveAt, offset: offsetAt(last, effectiveAt) };
  return { ...journey, segments: [...journey.segments, next] };
}

export function jumpJourney(journey: Journey, date: string, at: number): Journey {
  const last = journey.segments.at(-1)!;
  const next: Segment = { ...last, at: Math.max(last.at, at), offset: dayNumber(date) - dayNumber(journey.start), jump: true };
  return { ...journey, segments: [...journey.segments, next] };
}
