const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatIsoDate(value: string | null): string {
  if (value === null) return 'Present';
  const [year, month, day] = value.split('-');
  const monthIdx = Number(month) - 1;
  const monthLabel = MONTHS[monthIdx] ?? month;
  if (day) {
    return `${monthLabel} ${Number(day)}, ${year}`;
  }
  return `${monthLabel} ${year}`;
}

export function formatDateRange(start: string, end: string | null): string {
  return `${formatIsoDate(start)} – ${formatIsoDate(end)}`;
}

export function resolvePublicAsset(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `/${clean}`;
}
