export const toUtcIsoString = (value) => {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
};

export const getDateRangeStart = (days = 30) => {
  const parsedDays = Number.parseInt(days, 10);
  const safeDays = Number.isFinite(parsedDays) && parsedDays > 0 ? parsedDays : 30;
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - safeDays);
  return date.toISOString();
};

export default {
  toUtcIsoString,
  getDateRangeStart,
};
