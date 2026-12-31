export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayLocalDate(): string {
  return toLocalDateString(new Date());
}

export function maxBirthDate(minAge = 18): string {
  const today = new Date();
  return toLocalDateString(
    new Date(today.getFullYear() - minAge, today.getMonth(), today.getDate())
  );
}

export function isAtLeastAge(value: string, minAge = 18): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((value || '').trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const birthDate = new Date(year, month - 1, day);
  if (
    Number.isNaN(birthDate.getTime()) ||
    birthDate.getFullYear() !== year ||
    birthDate.getMonth() !== month - 1 ||
    birthDate.getDate() !== day
  ) {
    return false;
  }
  const today = new Date();
  const adultDate = new Date(year + minAge, month - 1, day);
  return adultDate.getTime() <= today.getTime();
}
