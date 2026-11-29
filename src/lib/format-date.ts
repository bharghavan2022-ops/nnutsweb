/** "2026-06-05" → "5 June 2026". Parsed as UTC so the day never shifts with the server's timezone. */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}
