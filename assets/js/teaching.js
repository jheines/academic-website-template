/* assets/js/teaching.js */
/* added by Claude, 2026-11-29 -- Tasks/Tasks_2026-11-29.md Pass #2

   The "Spring 2015 and earlier" course links (#legacy-course-list, see
   teaching.html) are baked into the HTML as real <a> tags pointing at
   https://jesseheines.com/~heines/... -- Jesse asked that these only be
   active (real, clickable links) when this page is running somewhere
   OTHER than jheines.github.io or jesseheines.com, and that when active,
   they point to whatever host is actually serving the page (no
   jesseheines.com domain hardcoded), via a host-relative path.

   On jheines.github.io/jesseheines.com: each of these links is replaced
   with its own plain text (no <a>), matching the original Teaching.jsp's
   behavior of only ever showing its most recent 2-3 semesters as real
   links on production and leaving older ones as plain, unclickable text.

   On any other host: each link's href is rewritten to drop the
   "https://jesseheines.com" prefix, leaving just the "/~heines/..." path,
   so it resolves against whatever host is actually serving the page.

   Fails safe the same way as navigation.js's setPhotographsLinkHref():
   the hrefs baked into teaching.html are already the correct, real,
   fully-qualified production URLs, so a slow/failed script run just
   leaves every link active and pointing at jesseheines.com -- a working
   link, rather than a silently broken one. */
(function () {
  function deactivate(a) {
    var span = document.createElement('span');
    span.innerHTML = a.innerHTML;
    a.replaceWith(span);
  }

  function makeHostRelative(a) {
    a.href = new URL(a.href).pathname;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var list = document.getElementById('legacy-course-list');
    if (!list) return;

    var host = window.location.hostname;
    var isProductionHost = host === 'jheines.github.io' || host === 'jesseheines.com';

    list.querySelectorAll('a').forEach(function (a) {
      if (isProductionHost) {
        deactivate(a);
      } else {
        makeHostRelative(a);
      }
    });
  });
})();
