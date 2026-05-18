export function nowIso(): string {
  return new Date().toISOString();
}

export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) {
    return '';
  }
  const diffMs = Date.now() - then;
  const sec = Math.floor(diffMs / 1000);
  if (sec < 45) {
    return 'Just now';
  }
  const min = Math.floor(sec / 60);
  if (min < 60) {
    return `${min} minute${min === 1 ? '' : 's'} ago`;
  }
  const hr = Math.floor(min / 60);
  if (hr < 24) {
    return `${hr} hour${hr === 1 ? '' : 's'} ago`;
  }
  const day = Math.floor(hr / 24);
  if (day < 7) {
    return `${day} day${day === 1 ? '' : 's'} ago`;
  }
  const week = Math.floor(day / 7);
  return `${week} week${week === 1 ? '' : 's'} ago`;
}

/** Display `YYYY-MM-DD` for lists (Figma-style). */
export function formatDisplayDate(isoOrYmd: string): string {
  if (!isoOrYmd) {
    return '—';
  }
  const d = new Date(isoOrYmd.length === 10 ? `${isoOrYmd}T12:00:00` : isoOrYmd);
  if (Number.isNaN(d.getTime())) {
    return isoOrYmd;
  }
  return d.toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
}
