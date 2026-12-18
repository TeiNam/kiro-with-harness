'use strict';

/** Parse "YYYY-MM-DD" into a Date at local midnight. */
function parseDate(text) {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// daysBetween(start, end): whole calendar days from `start` to `end` (both "YYYY-MM-DD"),
// negative when `end` is earlier. Callers in every time zone must get the same answer.

module.exports = { parseDate };
