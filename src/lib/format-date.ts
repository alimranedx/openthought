const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

export function formatUtcDate(value: Date | string): string {
  return dateFormatter.format(new Date(value));
}

export function formatUtcDateTime(value: Date | string): string {
  return dateTimeFormatter.format(new Date(value));
}
