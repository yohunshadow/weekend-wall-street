export type Phase = "open" | "pre" | "after" | "weekend" | "holiday" | "closed";

export type Session = {
  phase: Phase;
  label: string;
  countdownLabel: "OPENS IN" | "CLOSES IN";
  target: number;
  weekday: string;
  day: string;
  month: string;
  time: string;
  tz: string;
};

const NY = "America/New_York";

const HOLIDAYS = new Set([
  "2026-01-01",
  "2026-01-19",
  "2026-02-16",
  "2026-04-03",
  "2026-05-25",
  "2026-06-19",
  "2026-07-03",
  "2026-09-07",
  "2026-11-26",
  "2026-12-25",
  "2027-01-01",
  "2027-01-18",
  "2027-02-15",
  "2027-03-26",
  "2027-05-31",
  "2027-06-18",
  "2027-07-05",
  "2027-09-06",
  "2027-11-25",
  "2027-12-24",
]);

const EARLY_CLOSE: Record<string, number> = {
  "2026-11-27": 13,
  "2026-12-24": 13,
  "2027-11-26": 13,
};

const WEEKDAYS = new Set(["Mon", "Tue", "Wed", "Thu", "Fri"]);
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

type Parts = {
  weekday: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  key: string;
};

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

export function nyParts(date: Date): Parts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: NY,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const bag = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
  const year = Number(bag.year);
  const month = Number(bag.month);
  const day = Number(bag.day);
  return {
    weekday: bag.weekday ?? "",
    year,
    month,
    day,
    hour: Number(bag.hour),
    minute: Number(bag.minute),
    second: Number(bag.second),
    key: `${year}-${pad(month)}-${pad(day)}`,
  };
}

export function nyLocalToUtc(year: number, month: number, day: number, hour: number, minute: number, second = 0): Date {
  let utc = Date.UTC(year, month - 1, day, hour, minute, second);
  for (let i = 0; i < 4; i += 1) {
    const shown = nyParts(new Date(utc));
    const shownUtc = Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute, shown.second);
    const wanted = Date.UTC(year, month - 1, day, hour, minute, second);
    const delta = wanted - shownUtc;
    if (delta === 0) break;
    utc += delta;
  }
  return new Date(utc);
}

function isTradingDay(parts: Parts): boolean {
  return WEEKDAYS.has(parts.weekday) && !HOLIDAYS.has(parts.key);
}

function nextRegularOpen(from: Date): Date {
  let cursor = from;
  for (let i = 0; i < 14; i += 1) {
    const parts = nyParts(cursor);
    const open = nyLocalToUtc(parts.year, parts.month, parts.day, 9, 30, 0);
    if (open.getTime() > from.getTime() && isTradingDay(parts)) return open;
    const morning = nyLocalToUtc(parts.year, parts.month, parts.day, 6, 0, 0);
    cursor = new Date(morning.getTime() + 24 * 60 * 60 * 1000);
  }
  return new Date(from.getTime() + 24 * 60 * 60 * 1000);
}

function timeZoneName(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: NY,
    timeZoneName: "short",
  }).formatToParts(date);
  return parts.find((part) => part.type === "timeZoneName")?.value ?? "ET";
}

const LABELS: Record<Phase, string> = {
  open: "OPEN",
  pre: "PRE-MARKET",
  after: "AFTER HOURS",
  weekend: "CLOSED — WEEKEND SESSION",
  holiday: "CLOSED — MARKET HOLIDAY",
  closed: "CLOSED",
};

export function describeSession(now = new Date()): Session {
  const parts = nyParts(now);
  const mins = parts.hour * 60 + parts.minute;
  const closeHour = EARLY_CLOSE[parts.key] ?? 16;
  const openMin = 9 * 60 + 30;
  const preMin = 4 * 60;
  const closeMin = closeHour * 60;
  const afterEnd = 20 * 60;
  let phase: Phase;
  if (!WEEKDAYS.has(parts.weekday)) phase = "weekend";
  else if (HOLIDAYS.has(parts.key)) phase = "holiday";
  else if (mins >= openMin && mins < closeMin) phase = "open";
  else if (mins >= preMin && mins < openMin) phase = "pre";
  else if (mins >= closeMin && mins < afterEnd) phase = "after";
  else if (parts.weekday === "Fri" && mins >= afterEnd) phase = "weekend";
  else phase = "closed";

  const closing = phase === "open";
  const target = closing
    ? nyLocalToUtc(parts.year, parts.month, parts.day, closeHour, 0, 0).getTime()
    : nextRegularOpen(now).getTime();

  const h12 = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  const suffix = parts.hour >= 12 ? "PM" : "AM";

  return {
    phase,
    label: LABELS[phase],
    countdownLabel: closing ? "CLOSES IN" : "OPENS IN",
    target,
    weekday: parts.weekday.toUpperCase(),
    day: pad(parts.day),
    month: MONTHS[parts.month - 1] ?? "",
    time: `${pad(h12)}:${pad(parts.minute)}:${pad(parts.second)} ${suffix}`,
    tz: timeZoneName(now),
  };
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours >= 48) {
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    return `${days}d ${pad(rest)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
