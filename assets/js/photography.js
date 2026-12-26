/* assets/js/photography.js */
/* written by Claude Code, at Jesse M. Heines's request, 2026-12-25 22:15
   Tasks/Tasks_2026-12-25.md Pass #4

   Draws photography.html's picture index from the JSON produced by
   assets/php/photography-data.php (which reads Jesse's own
   /Pictures/Version2022/PictureIndex_Collections_Jesse.php -- see that file's
   header for the JSON's shape). Four jobs:

   1. renderIndex(): builds the category menu (#photo-menu), the "Collections
      list updated" line, and the index itself (#photo-index):
        - each category is an <h3> (with a "Top" icon, as on publications.html);
        - collections that aren't in a group are always shown, numbered, in
          data-file order (Pass #3 decision);
        - each group (subcategory) directly under a category gets a caret
          toggle and starts collapsed (Pass #2), with a "(21)"-style count;
        - groups nested deeper than that are shown as plain sub-headings once
          their parent group is open (Pass #2: one level of clicking only).
   2. setGroupOpen() / Show All / Hide All: the collapse/expand behavior, using
      the same measured-max-height slide as publications.js (see its
      setEntryOpen() comment for why the height is measured, not guessed).
   3. goToHash(): arriving with #collN (the picture viewer's "i" key) opens the
      collection's group, scrolls to it, and highlights it; the other groups
      stay closed. Also handles Jesse's existing heading anchors (#ghana,
      #roatan2026, ...) and the old page's category anchors (#Family,
      #Day%20Trips).
   4. A fallback message, with a link to the old index, if the data can't be
      loaded (e.g. on a host without PHP).
   5. (added by Claude, 2026-12-26 16:00 -- Tasks/Tasks_2026-12-26.md Pass #8)
      The password dialog: clicking a "(password required)" collection opens
      photography.html's <dialog id="pwd-dialog">; Submit POSTs the collection's
      key and the password to photography-data.php, which checks it on the
      server and, only if it's right, replies with the viewer address. A wrong
      password shows a red message inside the dialog, which stays open.

   Viewer links: the JSON gives each collection's PictureViewer.php URL minus
   its "&indexpage=" part; it's appended here as THIS page's own path plus
   "%23collN" (an encoded "#collN"), so the viewer's "i" key returns here, to
   the right collection, on any system (/photography.html on the server,
   /jesse/photography.html on localhost). */

(function () {
  'use strict';

  // where the data comes from (relative, like every other site-internal link)
  var DATA_URL = 'assets/php/photography-data.php';

  // the old index, for password-required entries (its password dialog still
  // lives there -- Pass #3, question 2) and for the fallback message
  // var OLD_INDEX_PATH = '/Pictures/Version2022/PictureIndex.php';
  //   (commented out by Claude, 2026-12-26 16:00 -- Pass #8: password entries now
  //   use this page's own password dialog; only the fallback URL below is still used)
  var OLD_INDEX_FALLBACK_URL = 'https://jesseheines.com/Pictures/Version2022/PictureIndex.php';

  var indexEl = document.getElementById('photo-index');
  var menuEl = document.getElementById('photo-menu');
  var updatedEl = document.getElementById('photo-updated');
  if (!indexEl) return;  // not on photography.html

  var groupCounter = 0;  // gives each collapsible group body a unique id (grp-1, grp-2, ...)

  // -------------------------------------------------------------------------
  // Small DOM helpers
  // -------------------------------------------------------------------------

  // el('li', 'photo-entry') -> <li class="photo-entry">
  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  // a <span> whose content is a piece of Jesse's own HTML from the data file
  // (titles, dates, and headings contain <em>, <nowrap>, <span>, etc.)
  function htmlSpan(html, className) {
    var span = el('span', className);
    span.innerHTML = html;
    return span;
  }

  // "Day Trips" -> "cat-day-trips" (a valid, readable id for a category heading)
  function categoryId(name) {
    return 'cat-' + name.toLowerCase().replace(/&amp;/g, 'and')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  // a category name as plain text, for the menu and for matching #Family-style hashes
  function plainText(html) {
    var div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent.trim();
  }

  // -------------------------------------------------------------------------
  // 1. Rendering
  // -------------------------------------------------------------------------

  // renderItems: builds a <ul> for one level of items. depth is 1 for a
  // category's own items (where groups become collapsible) and 2+ inside a group.
  function renderItems(items, depth) {
    var ul = el('ul', 'photo-items');
    items.forEach(function (item) {
      if (item.type === 'entry') ul.appendChild(renderEntry(item));
      else if (item.type === 'link') ul.appendChild(renderLink(item));
      else if (item.type === 'space') ul.appendChild(renderSpace(item));
      else if (item.type === 'group') {
        ul.appendChild(depth === 1 ? renderGroup(item) : renderSubgroup(item, depth));
      }
    });
    return ul;
  }

  // one numbered collection:  "57.  Title, <em>date</em>"
  function renderEntry(item) {
    var li = el('li', 'photo-entry');
    li.id = 'coll' + item.n;  // same id the old index uses, so #collN works on both

    var num = el('span', 'coll-num');
    num.textContent = item.n + '.';
    li.appendChild(num);

    var text = el('span', 'coll-text');
    if (item.password) {
      // link to the same collection on the old index, where its password dialog is
      var pw = el('a');
      // pw.setAttribute('href', OLD_INDEX_PATH + '#coll' + item.n);
      //   (commented out by Claude, 2026-12-26 16:00 -- Pass #8: the link now opens
      //   this page's password dialog instead; its href is just this entry's own
      //   anchor, so it does nothing harmful if opened in a new tab)
      pw.setAttribute('href', '#coll' + item.n);  // added by Claude, 2026-12-26 16:00
      pw.className = 'pwd-link';                  // added by Claude, 2026-12-26 16:00
      pw.addEventListener('click', function (evt) {  // added by Claude, 2026-12-26 16:00
        evt.preventDefault();                        // added by Claude, 2026-12-26 16:00
        openPasswordDialog(item);                    // added by Claude, 2026-12-26 16:00
      });                                            // added by Claude, 2026-12-26 16:00
      pw.innerHTML = item.title;
      text.appendChild(pw);
    } else if (item.viewer) {
      var a = el('a');
      // setAttribute, not innerHTML, so the URL is used exactly as built -- same
      // string PictureIndex.php puts in its own href, plus our &indexpage=
      a.setAttribute('href', item.viewer + '&indexpage=' +
        window.location.pathname + '%23coll' + item.n);
      a.innerHTML = item.title;
      text.appendChild(a);
    } else {
      // a subtitle-only entry (no pictures of its own) -- plain text, as before
      text.appendChild(htmlSpan(item.title));
    }
    text.appendChild(document.createTextNode(', '));
    text.appendChild(htmlSpan(item.date, 'coll-date'));
    if (item.password) text.appendChild(htmlSpan('&nbsp; (password required)', 'red'));
    if (item.private) text.appendChild(htmlSpan('&nbsp; (private)', 'red'));
    li.appendChild(text);

    if (item.note) li.appendChild(htmlSpan(item.note, 'coll-note'));
    return li;
  }

  // an external [link] entry: a bullet instead of a number, opens in a new tab
  function renderLink(item) {
    var li = el('li', 'photo-entry photo-link');
    var bullet = el('span', 'coll-num');
    bullet.innerHTML = '&bull;';
    li.appendChild(bullet);
    var a = el('a');
    a.setAttribute('href', item.href);
    a.setAttribute('target', '_blank');
    a.innerHTML = item.title;
    var text = el('span', 'coll-text');
    text.appendChild(a);
    li.appendChild(text);
    if (item.note) li.appendChild(htmlSpan(item.note, 'coll-note'));
    return li;
  }

  // a [space] entry: blank vertical space of the height Jesse gave it
  function renderSpace(item) {
    var li = el('li', 'photo-space');
    li.setAttribute('aria-hidden', 'true');
    li.style.lineHeight = item.height;
    li.innerHTML = '&nbsp;';
    return li;
  }

  // a collapsible group directly under a category:
  //   <li class="photo-group">
  //     <h4 class="group-heading"><button class="group-toggle">  label (count)</h4>
  //     <div class="group-body" id="grp-N" inert> ...its items... </div>
  //   </li>
  function renderGroup(item) {
    var bodyId = 'grp-' + (++groupCounter);
    var li = el('li', 'photo-group');

    var h4 = el('h4', 'group-heading');
    var btn = el('button', 'group-toggle');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', bodyId);
    btn.setAttribute('aria-label', 'Show or hide this group\u2019s collections');
    h4.appendChild(btn);
    h4.appendChild(htmlSpan(item.heading, 'group-label'));
    h4.appendChild(htmlSpan('&nbsp;(' + item.count + ')', 'group-count'));
    if (item.private) h4.appendChild(htmlSpan('&nbsp; (private)', 'red nobold'));
    li.appendChild(h4);

    var body = el('div', 'group-body');
    body.id = bodyId;
    body.inert = true;  // closed: its links can't be tabbed to or found by screen readers
    body.appendChild(renderItems(item.items, 2));
    li.appendChild(body);

    if (item.note) li.appendChild(htmlSpan(item.note, 'coll-note'));
    return li;
  }

  // a group nested inside another group: a plain (non-collapsible) sub-heading
  function renderSubgroup(item, depth) {
    var li = el('li', 'photo-subgroup');
    var h5 = el('h5', 'subgroup-heading');
    h5.innerHTML = item.heading;
    if (item.private) h5.appendChild(htmlSpan('&nbsp; (private)', 'red nobold'));
    li.appendChild(h5);
    li.appendChild(renderItems(item.items, depth + 1));
    if (item.note) li.appendChild(htmlSpan(item.note, 'coll-note'));
    return li;
  }

  // renderIndex: draws the whole page from the JSON
  function renderIndex(data) {
    // "Collections list updated ..." (Pass #3: the collections file's own date/time)
    if (updatedEl) {
      // updatedEl.innerHTML = '<strong>Collections list updated ' + data.updated + '</strong>';
      //   (commented out by Claude, 2026-12-26 13:20 -- Tasks/Tasks_2026-12-26.md Pass #1:
      //   Jesse wants this line in normal weight and italics, ending with a period)
      updatedEl.innerHTML = '<em>Collections list updated ' + data.updated + '.</em>'; // added by Claude, 2026-12-26 13:20
    }

    // category menu, styled like publications.html's: links separated by "|"
    if (menuEl) {
      menuEl.innerHTML = '';
      data.categories.forEach(function (cat, i) {
        if (i > 0) menuEl.appendChild(htmlSpan(' &nbsp;|&nbsp; '));
        var nobr = el('nobr');
        var a = el('a');
        a.setAttribute('href', '#' + categoryId(cat.name));
        a.innerHTML = cat.name;
        nobr.appendChild(a);
        menuEl.appendChild(nobr);
      });
    }

    // the categories themselves
    var frag = document.createDocumentFragment();
    data.categories.forEach(function (cat, i) {
      var h3 = el('h3', 'photo-category');
      h3.id = categoryId(cat.name);
      h3.setAttribute('data-name', plainText(cat.name));  // for #Family-style hashes
      h3.innerHTML = cat.name;
      if (i > 0) {
        // "Top" icon, as on publications.html (the first category is already at the top)
        var top = el('a', 'toplink nobold');
        top.setAttribute('href', '#');
        top.setAttribute('aria-label', 'Back to top');
        top.innerHTML = '<i class="bi bi-caret-up-square-fill"></i>';
        h3.appendChild(document.createTextNode('\u00a0 \u00a0 '));
        h3.appendChild(top);
      }
      frag.appendChild(h3);
      frag.appendChild(renderItems(cat.items, 1));
    });
    indexEl.innerHTML = '';
    indexEl.appendChild(frag);
  }

  // renderFallback: shown when the data can't be loaded at all
  function renderFallback() {
    indexEl.innerHTML =
      '<p class="photo-status">Sorry &ndash; the picture index can&rsquo;t be shown ' +
      'here right now.&nbsp; You can still browse it at ' +
      '<a href="' + OLD_INDEX_FALLBACK_URL + '">jesseheines.com/Pictures</a>.</p>';
  }

  // -------------------------------------------------------------------------
  // 2. Opening and closing groups
  // -------------------------------------------------------------------------

  // setGroupOpen: opens or closes one group. With animate=false it changes
  // instantly (used when jumping to a #collN, so the scroll position is right
  // immediately). When an animated open finishes, max-height is released to
  // "none" so the open group can't clip its own content if the window is later
  // resized and its text re-wraps taller.
  function setGroupOpen(group, open, animate) {
    var body = group.querySelector(':scope > .group-body');
    var btn = group.querySelector(':scope > .group-heading .group-toggle');
    if (!body) return;
    if (group.classList.contains('open') === open) return;  // already in that state

    group.classList.toggle('open', open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    body.inert = !open;

    if (animate === false) {
      body.style.transition = 'none';
      body.style.maxHeight = open ? 'none' : '0px';
      void body.offsetHeight;          // apply the change before restoring the transition
      body.style.transition = '';
      return;
    }

    if (open) {
      body.style.maxHeight = body.scrollHeight + 'px';
    } else {
      // from "none" there's nothing to animate from, so pin the real height first
      body.style.maxHeight = body.scrollHeight + 'px';
      void body.offsetHeight;
      body.style.maxHeight = '0px';
    }
  }

  // release max-height after an opening slide finishes (see setGroupOpen)
  indexEl.addEventListener('transitionend', function (evt) {
    var body = evt.target;
    if (evt.propertyName !== 'max-height' || !body.classList.contains('group-body')) return;
    if (body.parentElement.classList.contains('open')) body.style.maxHeight = 'none';
  });

  // clicking a group's caret OR its heading text toggles it -- but a real link
  // inside a heading (e.g. the GoFundMe link in the Books for Ghana heading)
  // still just follows the link
  indexEl.addEventListener('click', function (evt) {
    var heading = evt.target.closest('.group-heading');
    if (!heading || evt.target.closest('a')) return;
    var group = heading.parentElement;
    setGroupOpen(group, !group.classList.contains('open'), true);
  });

  // Show All / Hide All (same <a href="#"> buttons as publications.html, so
  // preventDefault() keeps them from jumping to the top of the page)
  function setAllOpen(open) {
    indexEl.querySelectorAll('.photo-group').forEach(function (group) {
      setGroupOpen(group, open, true);
    });
  }
  [['ExpandAll', true], ['CollapseAll', false]].forEach(function (pair) {
    var button = document.getElementById(pair[0]);
    if (button) {
      button.addEventListener('click', function (evt) {
        evt.preventDefault();
        setAllOpen(pair[1]);
      });
    }
  });

  // -------------------------------------------------------------------------
  // 3. Going to #collN (the viewer's "i" key) and other anchors
  // -------------------------------------------------------------------------

  // findHashTarget: the element a URL hash refers to, or null. Accepts:
  //   #coll57        -- a collection (the viewer's "i" key)
  //   #ghana etc.    -- an id Jesse embedded in a group heading in the data file
  //   #cat-family    -- this page's own category menu links
  //   #Family, #Day%20Trips -- the old index's category anchors
  function findHashTarget(hash) {
    var id = hash.replace(/^#/, '');
    if (!id) return null;
    try { id = decodeURIComponent(id); } catch (e) { /* leave it as-is */ }
    var target = document.getElementById(id);
    if (target && indexEl.contains(target)) return target;
    var cats = indexEl.querySelectorAll('h3.photo-category');
    for (var i = 0; i < cats.length; i++) {
      if (cats[i].getAttribute('data-name').toLowerCase() === id.toLowerCase()) return cats[i];
    }
    return null;
  }

  // goToHash: opens whatever groups enclose the target (instantly), scrolls to
  // it, and -- for a collection -- highlights it. Other groups are left alone.
  // On first load (instant = true) it jumps straight there: global.css sets
  // scroll-behavior: smooth, which would otherwise make arriving from the
  // viewer a long slide down the page instead of "opening at" the collection.
  // Later hash changes (e.g. the category menu) keep the smooth scroll.
  function goToHash(instant) {
    var target = findHashTarget(window.location.hash);
    if (!target) return;

    // open every enclosing collapsible group; an anchor inside a group's own
    // heading (e.g. #ghana) opens that group, too, since the heading's <li>
    // is the group itself
    var group = target.closest('.photo-group');
    while (group) {
      setGroupOpen(group, true, false);
      group = group.parentElement.closest('.photo-group');
    }

    var entry = target.closest('.photo-entry');
    var scrollTo = entry || target.closest('.group-heading') || target;
    // wait one frame so the newly opened groups have their final layout
    window.requestAnimationFrame(function () {
      scrollTo.scrollIntoView({
        block: entry ? 'center' : 'start',
        behavior: instant === true ? 'instant' : 'auto'  // 'auto' = the page's CSS (smooth)
      });
      if (entry) {
        indexEl.querySelectorAll('.coll-target').forEach(function (old) {
          old.classList.remove('coll-target');
        });
        entry.classList.add('coll-target');  // see photography.css: flash, then a soft tint
      }
    });
  }

  window.addEventListener('hashchange', goToHash);

  // -------------------------------------------------------------------------
  // 5. The password dialog (added by Claude, 2026-12-26 16:00 --
  //    Tasks/Tasks_2026-12-26.md Pass #8)
  // -------------------------------------------------------------------------
  var pwdDialog = document.getElementById('pwd-dialog');        // added by Claude, 2026-12-26 16:00
  var pwdForm = document.getElementById('pwd-form');            // added by Claude, 2026-12-26 16:00
  var pwdInput = document.getElementById('pwd-input');          // added by Claude, 2026-12-26 16:00
  var pwdShow = document.getElementById('pwd-show');            // added by Claude, 2026-12-26 16:00
  var pwdMessage = document.getElementById('pwd-message');      // added by Claude, 2026-12-26 16:00
  var pwdSubmit = document.getElementById('pwd-submit');        // added by Claude, 2026-12-26 16:00
  var pwdItem = null;  // the collection the dialog is open for -- added by Claude, 2026-12-26 16:00

  // showPasswordMessage: the red line inside the dialog (empty text hides it)
  function showPasswordMessage(text) {                          // added by Claude, 2026-12-26 16:00
    pwdMessage.textContent = text;                              // added by Claude, 2026-12-26 16:00
    pwdMessage.hidden = !text;                                  // added by Claude, 2026-12-26 16:00
  }                                                             // added by Claude, 2026-12-26 16:00

  // setPasswordBusy: while the server is checking, Submit is disabled and says so
  function setPasswordBusy(busy) {                              // added by Claude, 2026-12-26 16:00
    pwdSubmit.disabled = busy;                                  // added by Claude, 2026-12-26 16:00
    pwdSubmit.textContent = busy ? 'Checking\u2026' : 'Submit';  // added by Claude, 2026-12-26 16:00
  }                                                             // added by Claude, 2026-12-26 16:00

  // openPasswordDialog: opens the dialog, fresh, for one collection
  function openPasswordDialog(item) {                           // added by Claude, 2026-12-26 16:00
    if (!pwdDialog || typeof pwdDialog.showModal !== 'function') {  // added by Claude, 2026-12-26 16:00
      // a very old browser without <dialog>: let the old index handle it
      window.location.href = OLD_INDEX_FALLBACK_URL + '#coll' + item.n;  // added by Claude, 2026-12-26 16:00
      return;                                                   // added by Claude, 2026-12-26 16:00
    }                                                           // added by Claude, 2026-12-26 16:00
    pwdItem = item;                                             // added by Claude, 2026-12-26 16:00
    document.getElementById('pwd-coll-title').innerHTML = item.title;  // Jesse's own HTML -- added by Claude, 2026-12-26 16:00
    document.getElementById('pwd-username').value = item.key;   // added by Claude, 2026-12-26 16:00
    pwdInput.value = '';                                        // added by Claude, 2026-12-26 16:00
    pwdInput.type = 'password';                                 // added by Claude, 2026-12-26 16:00
    pwdShow.checked = false;                                    // added by Claude, 2026-12-26 16:00
    showPasswordMessage('');                                    // added by Claude, 2026-12-26 16:00
    setPasswordBusy(false);                                     // added by Claude, 2026-12-26 16:00
    pwdDialog.showModal();                                      // added by Claude, 2026-12-26 16:00
    pwdInput.focus();                                           // added by Claude, 2026-12-26 16:00
  }                                                             // added by Claude, 2026-12-26 16:00

  if (pwdDialog) {                                              // added by Claude, 2026-12-26 16:00
    // "Show password" switches the field between dots and plain text
    pwdShow.addEventListener('change', function () {            // added by Claude, 2026-12-26 16:00
      pwdInput.type = pwdShow.checked ? 'text' : 'password';    // added by Claude, 2026-12-26 16:00
    });                                                         // added by Claude, 2026-12-26 16:00

    // Cancel closes the dialog (Esc does too -- that's built into <dialog>)
    document.getElementById('pwd-cancel').addEventListener('click', function () {  // added by Claude, 2026-12-26 16:00
      pwdDialog.close();                                        // added by Claude, 2026-12-26 16:00
    });                                                         // added by Claude, 2026-12-26 16:00

    // Submit (the button, or Enter in the field): ask the server
    pwdForm.addEventListener('submit', function (evt) {         // added by Claude, 2026-12-26 16:00
      evt.preventDefault();                                     // added by Claude, 2026-12-26 16:00
      if (!pwdItem || pwdSubmit.disabled) return;               // added by Claude, 2026-12-26 16:00
      if (pwdInput.value === '') {                              // added by Claude, 2026-12-26 16:00
        showPasswordMessage('Please enter the password.');      // added by Claude, 2026-12-26 16:00
        pwdInput.focus();                                       // added by Claude, 2026-12-26 16:00
        return;                                                 // added by Claude, 2026-12-26 16:00
      }                                                         // added by Claude, 2026-12-26 16:00
      var item = pwdItem;                                       // added by Claude, 2026-12-26 16:00
      showPasswordMessage('');                                  // added by Claude, 2026-12-26 16:00
      setPasswordBusy(true);                                    // added by Claude, 2026-12-26 16:00
      fetch(DATA_URL, {                                         // added by Claude, 2026-12-26 16:00
        method: 'POST',                                         // added by Claude, 2026-12-26 16:00
        body: new URLSearchParams({ key: item.key, password: pwdInput.value }),  // added by Claude, 2026-12-26 16:00
        cache: 'no-store'                                       // added by Claude, 2026-12-26 16:00
      })                                                        // added by Claude, 2026-12-26 16:00
        .then(function (response) {                             // added by Claude, 2026-12-26 16:00
          if (!response.ok) throw new Error('HTTP ' + response.status);  // added by Claude, 2026-12-26 16:00
          return response.json();                               // added by Claude, 2026-12-26 16:00
        })                                                      // added by Claude, 2026-12-26 16:00
        .then(function (reply) {                                // added by Claude, 2026-12-26 16:00
          if (reply && reply.ok && reply.valid && reply.viewer) {  // added by Claude, 2026-12-26 16:00
            // right password: on to the viewer, whose "i" key comes back to
            // this collection on this page (same &indexpage= as other links)
            window.location.assign(reply.viewer + '&indexpage=' +  // added by Claude, 2026-12-26 16:00
              window.location.pathname + '%23coll' + item.n);   // added by Claude, 2026-12-26 16:00
          } else if (reply && reply.ok) {                       // added by Claude, 2026-12-26 16:00
            setPasswordBusy(false);                             // added by Claude, 2026-12-26 16:00
            showPasswordMessage('Invalid password.\u00a0 Please try again or contact Jesse.');  // added by Claude, 2026-12-26 16:00
            pwdInput.select();                                  // added by Claude, 2026-12-26 16:00
          } else {                                              // added by Claude, 2026-12-26 16:00
            throw new Error(reply && reply.error ? reply.error : 'bad reply');  // added by Claude, 2026-12-26 16:00
          }                                                     // added by Claude, 2026-12-26 16:00
        })                                                      // added by Claude, 2026-12-26 16:00
        .catch(function (err) {                                 // added by Claude, 2026-12-26 16:00
          console.error('photography.js: password check failed --', err);  // added by Claude, 2026-12-26 16:00
          setPasswordBusy(false);                               // added by Claude, 2026-12-26 16:00
          showPasswordMessage('Sorry \u2013 the password couldn\u2019t be checked right now.\u00a0 ' +  // added by Claude, 2026-12-26 16:00
            'Please try again later or contact Jesse.');        // added by Claude, 2026-12-26 16:00
        });                                                     // added by Claude, 2026-12-26 16:00
    });                                                         // added by Claude, 2026-12-26 16:00
  }                                                             // added by Claude, 2026-12-26 16:00

  // -------------------------------------------------------------------------
  // 4. Load the data and draw the page
  // -------------------------------------------------------------------------
  fetch(DATA_URL, { cache: 'no-cache' })
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (data) {
      if (!data || !data.ok || !Array.isArray(data.categories)) throw new Error('bad data');
      renderIndex(data);
      goToHash(true);
    })
    .catch(function (err) {
      console.error('photography.js: could not load the picture index --', err);
      renderFallback();
    });
})();
