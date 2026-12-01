/* assets/js/singing.js */
/* added by Claude, 2026-12-01 -- Tasks/Tasks_2026-12-01.md Pass #1

   Fills in #fireside-years with the number of years since the Fireside
   Quartet started singing together (2013-09-01). Jesse's mockup computed
   this the same way, but via document.writeln() inside an inline <script>
   sitting in the middle of the paragraph text -- works, but document.write
   is fragile (it wipes the whole page if it ever runs after the initial
   parse finishes) and isn't used anywhere else on this site. A placeholder
   span filled in by an ordinary deferred script, like every other piece of
   dynamic text on this site, does the same job more safely. */
(function () {
  function getYearsSince(dateString) {
    var today = new Date();
    var pastDate = new Date(dateString);
    var years = today.getFullYear() - pastDate.getFullYear();
    var monthDiff = today.getMonth() - pastDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < pastDate.getDate())) {
      years--;
    }
    return years;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var el = document.getElementById('fireside-years');
    if (!el) return;
    el.textContent = getYearsSince('2013-09-01T00:00:00');
  });

  /* added by Claude, 2026-12-01 -- Tasks/Tasks_2026-12-01.md Pass #2: on
     narrow screens (iPhone width), the Amahl poster was causing bad line
     breaks when floated beside all 3 Beginnings paragraphs -- Jesse asked
     for it to move below that text instead. A float only wraps content that
     comes AFTER it in the DOM, so getting "floated beside paragraph 1" on
     wide screens and "block below paragraph 3" on narrow screens needs the
     image to actually move in the DOM at that breakpoint; singing.css's
     @media (max-width: 750px) block handles the un-floating once it's here. */
  function placeAmahlPoster(mql) {
    var img = document.getElementById('amahl-poster');
    var textBlock = document.getElementById('beginnings-text');
    if (!img || !textBlock) return;
    if (mql.matches) {
      textBlock.insertAdjacentElement('afterend', img);
    } else {
      textBlock.insertAdjacentElement('beforebegin', img);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var mql = window.matchMedia('(max-width: 750px)');
    placeAmahlPoster(mql);
    mql.addEventListener('change', function () {
      placeAmahlPoster(mql);
    });
  });
})();
