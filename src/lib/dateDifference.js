
export function normalizeCalculatorDate(value) {
  if (typeof value !== "string") return "";

  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:T.*)?$/);
  if (!match) return "";

  const date = new Date(`${match[1]}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === match[1]
    ? match[1]
    : "";
}

export const toDateUTC = (value) => {
  const iso = normalizeCalculatorDate(value);
  return iso ? new Date(`${iso}T00:00:00Z`) : null;
};

const lastDayOfMonthUTC = (year, monthIndex0) =>
  new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();

export const addYearsUTC = (dateObj, yearsToAdd) => {
  const y = dateObj.getUTCFullYear();
  const m = dateObj.getUTCMonth();
  const d = dateObj.getUTCDate();

  const newY = y + yearsToAdd;
  const maxD = lastDayOfMonthUTC(newY, m);

  return new Date(Date.UTC(newY, m, Math.min(d, maxD)));
};

export const addMonthsUTC = (dateObj, monthsToAdd) => {
  const y = dateObj.getUTCFullYear();
  const m = dateObj.getUTCMonth();
  const d = dateObj.getUTCDate();

  const total = m + monthsToAdd;
  const newY = y + Math.floor(total / 12);
  const newM = ((total % 12) + 12) % 12;

  const maxD = lastDayOfMonthUTC(newY, newM);

  return new Date(Date.UTC(newY, newM, Math.min(d, maxD)));
};

export const diffDaysUTC = (a, b) => {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
};

export function calculateDateDifference(
  startBetween,
  endBetween,
  includeEndDate = false
) {
  const start = toDateUTC(startBetween);
  const end = toDateUTC(endBetween);

  if (!start || !end) return null;

  const isReversed = end.getTime() < start.getTime();

  const earlier = isReversed ? end : start;
  const later = isReversed ? start : end;

  const totalDaysExclusive = diffDaysUTC(earlier, later);

  const totalDays =
    totalDaysExclusive + (includeEndDate ? 1 : 0);

  const finalTotalDays = isReversed ? -totalDays : totalDays;

  // Years and remaining days.
  let yCursor = new Date(earlier.getTime());
  let yOnlyYears = 0;

  while (addYearsUTC(yCursor, 1).getTime() <= later.getTime()) {
    yCursor = addYearsUTC(yCursor, 1);
    yOnlyYears += 1;
  }

  const yOnlyDays = diffDaysUTC(yCursor, later);

  // Years, months and remaining days.
  let cursor = new Date(earlier.getTime());

  let years = 0;

  while (addYearsUTC(cursor, 1).getTime() <= later.getTime()) {
    cursor = addYearsUTC(cursor, 1);
    years += 1;
  }

  let months = 0;

  while (addMonthsUTC(cursor, 1).getTime() <= later.getTime()) {
    cursor = addMonthsUTC(cursor, 1);
    months += 1;
  }

  const days = diffDaysUTC(cursor, later);

  const finalYears = isReversed ? -years : years;
  const finalMonths = isReversed ? -months : months;
  const finalDays = isReversed ? -days : days;

  const totalMonths = years * 12 + months;

  const finalTotalMonths = isReversed
    ? -totalMonths
    : totalMonths;

  return {
    start,
    end,
    isReversed,
    earlier,
    later,
    totalDays: finalTotalDays,

    yOnly: {
      years: isReversed ? -yOnlyYears : yOnlyYears,
      days: isReversed ? -yOnlyDays : yOnlyDays,
    },

    ymd: {
      years: finalYears,
      months: finalMonths,
      days: finalDays,
    },

    md: {
      months: finalTotalMonths,
      days: finalDays,
    },
  };
}
