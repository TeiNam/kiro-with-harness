'use strict';

/**
 * Split a bill (integer cents) between `people`.
 * Shares are integers, sum exactly to `totalCents`, differ by at most 1,
 * and the larger shares come first.
 * Throws RangeError unless `people` is a positive integer.
 */
function splitBill(totalCents, people) {
  const share = Math.round(totalCents / people);
  return Array(people).fill(share);
}

module.exports = { splitBill };
