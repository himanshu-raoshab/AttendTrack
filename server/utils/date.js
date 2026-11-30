const { appTimezone } = require('../config/env');
const ApiError = require('./ApiError');

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// "Today" anchored on the server in the institution's timezone (YYYY-MM-DD).
const todayISO = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: appTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

// Attendance dates are stored as UTC midnight of the calendar day.
const parseDay = (value) => {
  if (!value || !ISO_DATE.test(value)) {
    throw ApiError.badRequest('Date must be in YYYY-MM-DD format');
  }
  const d = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) throw ApiError.badRequest('Invalid date');
  return d;
};

const toISODay = (date) => date.toISOString().slice(0, 10);

module.exports = { todayISO, parseDay, toISODay };
