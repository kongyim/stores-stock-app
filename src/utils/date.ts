const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Europe/London",
});

const relativeFormatter = new Intl.RelativeTimeFormat("en-GB", {
  numeric: "always",
});

const units = [
  { unit: "year", seconds: 31536000 },
  { unit: "month", seconds: 2592000 },
  { unit: "week", seconds: 604800 },
  { unit: "day", seconds: 86400 },
  { unit: "hour", seconds: 3600 },
  { unit: "minute", seconds: 60 },
  { unit: "second", seconds: 1 },
] as const;

export function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return dateFormatter.format(date);
}

export function formatRelativeTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  const seconds = (date.getTime() - Date.now()) / 1000;

  if (Math.abs(seconds) < 60) {
    return seconds <= 0 ? "Just now" : "In less than a minute";
  }

  for (const { unit, seconds: unitSeconds } of units) {
    if (Math.abs(seconds) >= unitSeconds) {
      return relativeFormatter.format(Math.trunc(seconds / unitSeconds), unit);
    }
  }

  return "Just now";
}
