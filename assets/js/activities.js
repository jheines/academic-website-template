/* assets/js/activities.js */
/* added by Claude, 2026-12-11 11:33 -- Tasks/Tasks_2026-12-11.md Pass #1

   When index.html is viewed on localhost or on a home-network address
   (10.0.0.xxx), points the cards in the "Activities and Projects" section
   at local copies of those sites instead of the real ones on the Internet.
   Each card is a single <a> around both its icon and its text, so changing
   that one link covers both.

   The local URLs use whatever host is serving the page rather than a
   hardcoded "localhost". On this computer that IS localhost, but on a phone
   viewing the site at 10.0.0.xxx, "localhost" would mean the phone itself.

   Fails safe the same way as navigation.js's setPhotographsLinkHref(): the
   hrefs in index.html are the real URLs, and this script only rewrites them
   on local hosts, so everywhere else they are left untouched.

   TO MAINTAIN: each key below must match a card's href in index.html
   exactly. If a key matches no card, a warning appears in the browser
   console when the page is viewed locally. Cards that aren't listed (e.g.,
   Scratch Music, which is only on the web) always use their real URL.

   updated by Claude, 2026-12-11 11:43 -- Tasks/Tasks_2026-12-11.md Pass #2:
   on a local host, Ctrl-clicking a card now opens its real (web) URL
   instead of the local one.

   updated by Claude, 2026-12-11 11:57 -- Tasks/Tasks_2026-12-11.md Pass #3:
   the tab opened by Ctrl-click now comes to the front, as it does for an
   ordinary click.

   updated by Claude, 2026-12-11 12:00, at Jesse's request after Pass #3: cards
   that aren't listed below (Scratch Music) now do the same on Ctrl-click. */
(function () {
  "use strict";

  // real URL (exactly as in index.html) -> path on the local server
  const LOCAL_PATHS = {
    // Civil Rights
    "https://jesseheines.com/CivilRights": "/CivilRights",
    // Gentlemen Songsters
    "https://gentlemensongsters.org": "/gsv",
    // Fireside Quartet
    "https://firesidequartet.net/": "/FiresideQuartet",
    // Meadowood
    "https://villageatmeadowood.com/": "/Meadowood",
    // Learning in Retirement Assoc.
    "https://jesseheines.com/~heines/lira": "/~heines/lira",
    // NH DOC
    "https://jesseheines.com/cssdweb.edu": "/cssdweb.edu",
    // NSF: Teaching a Computer to Sing
    "http://jesseheines.com:8080/~heines/tacts": "/~heines/tacts",
    // NSF: Performamatics
    "http://jesseheines.com:8080/~heines/TUES": "/~heines/TUES",
    // The Story of Performamatics
    "https://jesseheines.com/CompThinkInSound": "/CompThinkInSound",
    // The Story of Service 5-16-5
    "https://jesseheines.com/SecretWar/": "/SecretWar",
    // Screen Design Strategies
    "https://jesseheines.com/~heines/academic/papers/1984sds4cai/sds4cai-ocr.pdf":
      "/~heines/academic/papers/1984sds4cai/sds4cai-ocr.pdf"
  };

  // true only on this computer or a 10.0.0.xxx home-network address
  function isLocalHost() {
    const host = window.location.hostname;
    return host === "localhost" || host === "127.0.0.1" || host.startsWith("10.0.0.");
  }

  // added by Claude, 2026-12-11 11:43, Pass #2 -- makes Ctrl-click open the real URL.
  // removed by Claude, 2026-12-11 11:57, Pass #3 -- swapping the href left the
  // browser to do its normal Ctrl-click, which opens the tab in the background
  // The handler runs before the browser follows the link, so it swaps in the
  // real URL, lets the browser do its normal Ctrl-click (open a new tab), and
  // then puts the local URL back for the next ordinary click.
  // function openRealUrlOnCtrlClick(card, realUrl) {
  //   const localUrl = card.href;
  //   card.addEventListener("click", (event) => {
  //     if (!event.ctrlKey) return;
  //     card.href = realUrl;
  //     setTimeout(() => { card.href = localUrl; }, 0);
  //   });
  // }
  // added by Claude, 2026-12-11 11:57, Pass #3 -- cancels the browser's own
  // Ctrl-click and opens the real URL in a new tab from here instead. The
  // setTimeout matters: if window.open() ran during the Ctrl-click itself,
  // Chrome would see Ctrl being held and still use a background tab.
  function openRealUrlOnCtrlClick(card, realUrl) {
    card.addEventListener("click", (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      setTimeout(() => { window.open(realUrl, "_blank", "noopener"); }, 0);
    });
  }

  // rewrites the href of every card listed in LOCAL_PATHS
  function useLocalActivityLinks() {
    const cards = Array.from(document.querySelectorAll("#activities a.activity-card"));
    // added by Claude, 2026-12-11 12:00 -- web-only cards (not in LOCAL_PATHS) keep
    // their real URL, but Ctrl-click brings their new tab to the front too.
    // This must come before the loop below, which changes the other hrefs.
    cards
      .filter((a) => !(a.getAttribute("href") in LOCAL_PATHS))
      .forEach((a) => openRealUrlOnCtrlClick(a, a.href));
    Object.entries(LOCAL_PATHS).forEach(([realUrl, localPath]) => {
      // getAttribute() returns the href as typed in index.html; the .href
      // property would normalize it (e.g., by adding a trailing slash)
      const card = cards.find((a) => a.getAttribute("href") === realUrl);
      if (card) {
        card.href = window.location.origin + localPath;
        openRealUrlOnCtrlClick(card, realUrl); // added by Claude, 2026-12-11 11:43, Pass #2
      } else {
        console.warn(`activities.js: no Activities card links to ${realUrl}`);
      }
    });
  }

  // this script is loaded with "defer", so the cards already exist here
  if (isLocalHost()) useLocalActivityLinks();
})();
