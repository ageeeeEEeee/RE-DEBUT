import { eventsBetween, group } from '../data/catalog.ts';
import { createJourney, journeyView, localDay, type Clock, type Journey } from '../domain/timeline.ts';
import { parseState } from '../storage/state.ts';

export function startWidgetJourney(now: number, timezone: string) {
  return createJourney(group.id, group.debut, now, { timezone, boundary: 0 });
}

export function importWidgetJourney(raw: string): Journey {
  if (raw.length > 2_000_000) throw new Error('备份文件过大。');
  const { journey } = parseState(raw);
  if (!journey) throw new Error('备份中没有旅程。请先在网页开启旅程再导出。');
  return journey;
}

export function widgetSummary(journey: Journey, now: number) {
  const current = journeyView(journey, now);
  return { ...current, items: eventsBetween(current.from, current.date) };
}

export function nextWidgetRefresh(now: number, clock: Clock) {
  const current = localDay(now, clock);
  // A local day may be shorter or longer than 24 hours. Search for the civil-day rollover.
  const halfHour = 30 * 60_000;
  const last = now + 50 * 60 * 60_000;
  for (let upper = now + halfHour; upper <= last; upper += halfHour) {
    if (localDay(upper, clock) <= current) continue;
    let lower = upper - halfHour;
    while (upper - lower > 1000) {
      const midpoint = Math.floor((lower + upper) / 2);
      if (localDay(midpoint, clock) > current) upper = midpoint;
      else lower = midpoint;
    }
    return new Date(upper);
  }
  return new Date(last);
}
