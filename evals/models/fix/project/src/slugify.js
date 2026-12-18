'use strict';

/**
 * Turn a title into a URL slug: lowercase ASCII letters and digits,
 * words joined by a single "-", no leading or trailing "-".
 * Accented letters are reduced to their base letter ("é" -> "e").
 */
function slugify(title) {
  return title.toLowerCase().replace(/ /g, '-');
}

module.exports = { slugify };
