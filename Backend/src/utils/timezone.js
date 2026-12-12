// The shop's time zone: "today", date filters and dashboard days follow it, not UTC.
const TIME_ZONE = process.env.SHOP_TIMEZONE || 'Asia/Kolkata';

// "+05:30" for the shop time zone at the given moment.
const utcOffset = (at = new Date()) => {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, timeZoneName: 'longOffset' })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName').value; // e.g. "GMT+05:30"
  return name === 'GMT' ? '+00:00' : name.replace('GMT', '');
};

// YYYY-MM-DD of a moment, in the shop time zone.
const ymd = (date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

// Midnight at the start of a shop-local YYYY-MM-DD.
const startOfLocalDay = (ymdString) => {
  const noon = new Date(`${ymdString}T12:00:00Z`);
  return new Date(`${ymdString}T00:00:00${utcOffset(noon)}`);
};

module.exports = { TIME_ZONE, utcOffset, ymd, startOfLocalDay };
