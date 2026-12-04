export function rupees(value: number): string {
  return `Rs ${Math.round(value).toLocaleString("en-US")}`;
}

export function dayMonthYear(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  return `${match[3]}-${match[2]}-${match[1]}`;
}
