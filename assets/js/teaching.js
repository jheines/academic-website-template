/* assets/js/teaching.js */
/* added by Claude, 2026-11-29 -- Tasks/Tasks_2026-11-29.md Pass #2

   The "Spring 2015 and earlier" course entries (#legacy-course-list, see
   teaching.html) are baked into the HTML as real <a> tags pointing at
   https://jesseheines.com/~heines/... -- Jesse asked that these only be
   active (real, clickable links) when this page is running somewhere
   OTHER than jheines.github.io or jesseheines.com, and that when active,
   they point to whatever host is actually serving the page (no
   jesseheines.com domain hardcoded), via a host-relative path.

   On any other (non-production) host: each link's href is rewritten to
   drop the "https://jesseheines.com" prefix, leaving just the
   "/~heines/..." path, so it resolves against whatever host is actually
   serving the page.

   Fails safe the same way as navigation.js's setPhotographsLinkHref():
   the hrefs baked into teaching.html are already the correct, real,
   fully-qualified production URLs, so a slow/failed script run just
   leaves every link active and pointing at jesseheines.com -- a working
   link, rather than a silently broken one.

   updated by Claude, 2026-11-29 -- Tasks/Tasks_2026-11-29.md Pass #3: Jesse
   decided listing every semester was overkill now that the older course
   sites aren't even live on jesseheines.com anymore, and asked to suppress
   DISPLAY of the whole Spring-2015-and-earlier block (not just deactivate
   its links) on jheines.github.io/jesseheines.com. The per-link deactivation
   this started as is no longer needed there -- hiding the whole container
   supersedes it -- so that branch was dropped; non-production hosts are
   unchanged (still rewritten host-relative, still fully visible). */
(function () {
  function makeHostRelative(a) {
    a.href = new URL(a.href).pathname;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var list = document.getElementById('legacy-course-list');
    if (!list) return;

    var host = window.location.hostname;
    var isProductionHost = host === 'jheines.github.io' || host === 'jesseheines.com';

    if (isProductionHost) {
      list.style.display = 'none';
    } else {
      list.querySelectorAll('a').forEach(makeHostRelative);
    }
  });
})();
