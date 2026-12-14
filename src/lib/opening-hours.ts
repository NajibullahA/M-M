import type { OpeningRange } from "@/types/menu";

const TIMEZONE = "Europe/Berlin";
const weekdayIndexes: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

type LocalTime = {
  weekday: number;
  minutes: number;
};

export type OpeningStatus = {
  isOpen: boolean;
  nextOpening: {
    dayOffset: number;
    weekday: number;
    time: string;
  } | null;
};

function timeToMinutes(value: string) {
  const [hours = "0", minutes = "0"] = value.split(":");
  return Number(hours) * 60 + Number(minutes);
}

function berlinLocalTime(now: Date): LocalTime {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return {
    weekday: weekdayIndexes[values.weekday] ?? 0,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

function isOpenInRange(range: OpeningRange, local: LocalTime) {
  const open = timeToMinutes(range.open_time);
  const close = timeToMinutes(range.close_time);

  if (open < close) {
    return (
      range.weekday === local.weekday &&
      local.minutes >= open &&
      local.minutes < close
    );
  }

  const previousWeekday = (local.weekday + 6) % 7;
  return (
    (range.weekday === local.weekday && local.minutes >= open) ||
    (range.weekday === previousWeekday && local.minutes < close)
  );
}

export function getOpeningStatus(
  ranges: OpeningRange[],
  now: Date = new Date(),
): OpeningStatus {
  const local = berlinLocalTime(now);
  const isOpen = ranges.some((range) => isOpenInRange(range, local));
  const candidates = ranges.flatMap((range) => {
    const weekdayOffset = (range.weekday - local.weekday + 7) % 7;
    const openMinutes = timeToMinutes(range.open_time);
    const dayOffset =
      weekdayOffset === 0 && openMinutes <= local.minutes ? 7 : weekdayOffset;

    return [{ range, dayOffset, openMinutes }];
  });
  candidates.sort(
    (left, right) =>
      left.dayOffset - right.dayOffset || left.openMinutes - right.openMinutes,
  );
  const next = candidates[0];

  return {
    isOpen,
    nextOpening: next
      ? {
          dayOffset: next.dayOffset,
          weekday: next.range.weekday,
          time: next.range.open_time.slice(0, 5),
        }
      : null,
  };
}
