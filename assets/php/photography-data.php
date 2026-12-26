<?php
/*
  File: assets/php/photography-data.php
  written by Claude Code, at Jesse M. Heines's request, 2026-12-25 21:50
  maintained by Jesse M. Heines, jesse@jesseheines.com using Claude Code
  Copyright (c) 2026 by Jesse M. Heines. All rights reserved. May be freely copied or
    excerpted for educational purposes with credit to the author and maintainer.

  Tasks/Tasks_2026-12-25.md Pass #4 (Approach C from Pass #1): a JSON "data endpoint"
  for photography.html. It reads Jesse's picture index data WHERE IT ALREADY LIVES --
  /Pictures/Version2022/PictureIndex_Collections_Jesse.php -- so Jesse keeps editing
  that one file exactly as before, and both the old PictureIndex.php and the new
  photography.html page update together. That file is NEVER copied into this repo
  (it contains the password hashes, and this repo is on GitHub); this script only
  require()s it at run time, and nothing from $arrHashes is ever output.

  The output reproduces PictureIndex.php's own rules (see its ShowCollections2(),
  ProcessEntry(), and FormatCollectionDate()) so the new page shows the same
  collections, with the same numbers, as the old page on the same system:
    - collections are numbered in the same order, with the same rules for what gets
      a number, so "#collN" means the same collection on both pages -- needed
      because password-required entries link to the OLD page's #collN, where its
      password dialog still lives (Pass #3, answer to question 2);
    - "private" collections and groups are hidden on the server and shown (marked
      private) on Jesse's home machines;
    - the password requirement is bypassed on localhost, as in PictureIndex.php;
    - series-title prefixes listed in TitleTextsToSkipInIndex.php are stripped,
      and dates are formatted by a port of PictureIndex.php's FormatCollectionDate().

  Output shape (all title/heading/date/note strings are HTML, as in the data file):
    { "ok": true,
      "updated": "Thursday, December 24, 2026 at 2:29 PM",  // collections file mtime
      "isLocal": false,                                      // home machine?
      "categories": [ { "name": "Family", "items": [ item, ... ] }, ... ] }
  where each item is one of:
    { "type": "entry", "n": 57, "title", "date", "viewer" | null, "password", "private", "note" }
    { "type": "link",  "title", "href", "note" }
    { "type": "space", "height" }
    { "type": "group", "heading", "private", "count", "items": [ ... ], "note" }
  "viewer" is the PictureViewer.php URL WITHOUT its trailing "&indexpage=..." --
  photography.js appends that itself, because only the browser knows the page's own
  path (/photography.html on the server, /jesse/photography.html on localhost).

  PASSWORDS (added by Claude, 2026-12-26 15:50 -- Tasks/Tasks_2026-12-26.md Pass #8):
  password-required entries no longer link to the old PictureIndex.php (the note
  about that above is out of date). Instead:
    - their JSON entry also carries "key", the collection's key in the data file
      (e.g. "2022-07-10_CummingGA"), and "viewer" stays null, so the viewer address
      is NOT given out until the right password is entered;
    - photography.js shows its own password dialog and POSTs { key, password } back
      to THIS script, which checks the password exactly as PictureIndex.php does --
      password_verify() against $arrHashes[key]["password-<computer name>"] -- but
      matches the computer name case-insensitively (Pass #8: jesseheines.com
      reports its name in lowercase today, and that might change);
    - the reply is { "ok": true, "valid": true, "viewer": "..." } for the right
      password, { "ok": true, "valid": false } for a wrong one (after a one-second
      pause that slows down automated guessing -- Pass #7 choice (b)), or
      { "ok": false, "error": "..." } if something is wrong with the request or
      the set-up. The hashes themselves are never output.
*/

// ---------------------------------------------------------------------------
// Locate Jesse's picture-index folder. Checked in order; the first folder that
// actually contains the collections file wins:
//   1. a "Pictures" folder beside this site's own folder -- the server layout:
//      /home/heines/www/JesseHeines (this site) and /home/heines/www/Pictures;
//   2. D:/Pictures/Version2022 -- CAROL (desktop);
//   3. C:/Pictures/Version2022 -- PHILIP2 (laptop).
// This avoids depending on the COMPUTERNAME environment variable just to find files.
// ---------------------------------------------------------------------------
$siteRoot = dirname(__DIR__, 2);                 // .../JesseHeines (this site's folder)
$candidateFolders = [
  dirname($siteRoot) . '/Pictures/Version2022',  // server: sibling of the site folder
  'D:/Pictures/Version2022',                     // CAROL
  'C:/Pictures/Version2022',                     // PHILIP2
];
$picturesFolder = null;
foreach ($candidateFolders as $folder) {
  if (is_file($folder . '/PictureIndex_Collections_Jesse.php')) {
    $picturesFolder = $folder;
    break;
  }
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');  // always reflect Jesse's latest edits

if ($picturesFolder === null) {
  // photography.js shows a friendly fallback message (with a link to the old
  // index) whenever "ok" is false or the fetch itself fails.
  echo json_encode(['ok' => false, 'error' => 'Picture index folder not found.']);
  exit;
}

// Buffer while loading the data files: TitleTextsToSkipInIndex.php begins with a
// UTF-8 byte-order mark, which PHP would otherwise send ahead of the JSON (and any
// stray warning text would corrupt the JSON the same way). The buffer is discarded.
ob_start();
$_SERVER['HTTP_HOST'] = $_SERVER['HTTP_HOST'] ?? 'localhost';  // read inside the data file's (disabled) localhost block
require $picturesFolder . '/PictureIndex_Collections_Jesse.php';  // defines $arrColls2 (and $arrHashes, never used here)
require $picturesFolder . '/TitleTextsToSkipInIndex.php';         // defines $arrTitleTextToSkipInIndex
ob_end_clean();
// unset($arrHashes);  // belt and braces: the password hashes are never needed here
//   (commented out by Claude, 2026-12-26 15:50 -- Pass #8: the hashes are now needed
//   to check a password POSTed by photography.js; they're unset right after that
//   check instead -- see "Password check" below -- and still never output)

// ---------------------------------------------------------------------------
// Which kind of system is this?
//   $isLocal  -- one of Jesse's home machines, where private collections are shown.
//                Fails safe: only the KNOWN home machine names count as local, so
//                any other system (the server included) hides private collections.
//                (PictureIndex.php's own test is the reverse -- "not a2hosting" --
//                but "only known home machines" can never leak a private entry.)
//   $bypassPasswords -- same test as PictureIndex.php: no password on localhost.
// ---------------------------------------------------------------------------
$computerName = strtoupper((string) getenv('COMPUTERNAME'));
$isLocal = in_array($computerName, ['CAROL', 'PHILIP2', 'ABRAHAM'], true);
$hostOnly = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST']));  // drop any :port
$bypassPasswords = ($hostOnly === 'localhost');

// ---------------------------------------------------------------------------
// FormatCollectionDate -- ported verbatim from PictureIndex.php (JMH, 2025-06-15,
// updated 2025-08-26), with $is_Mobile fixed at false: the new page is responsive
// and doesn't need PictureIndex.php's separate mobile month abbreviations.
// Returns the date as HTML (an <em> element, sometimes containing <nowrap>).
// ---------------------------------------------------------------------------
function FormatCollectionDate($strRawDate) {
  if ($strRawDate === 'Various') {
    return '<em>Various Dates</em>';
  } else if (preg_match('/^\d{4}-\d{4}$/', $strRawDate)) {
    // a range of years, e.g. 1970-1972
    return '<em>' . $strRawDate . '</em>';
  } else if (preg_match('/^starting\s\d{4}-\d{2}-xx$/', $strRawDate)) {
    // e.g. "starting 2025-06-xx" -> "starting June 2025"
    $strDate = ltrim(str_replace('xx', '01', $strRawDate), 'starting ');
    return '<em>starting ' . date('F', strtotime($strDate)) . date(' Y', strtotime($strDate)) . '</em>';
  } else if (preg_match('/^\d{4}-\d{2}-xx$/', $strRawDate)) {
    // month only, e.g. "1971-05-xx" -> "May 1971"
    $strDate = str_replace('xx', '01', $strRawDate);
    return '<em>' . date('F', strtotime($strDate)) . date(' Y', strtotime($strDate)) . '</em>';
  } else if (preg_match('/^(\d{4}-\d{2}-\d{2})(-\d{2})$/', $strRawDate, $matches)) {
    // a range of days, e.g. "2025-08-07-08" -> "August 7-8, 2025"
    $strDate = $matches[1];
    $strOutput = '<em><nowrap>' . date('F', strtotime($strDate)) .
                 date(' j,', strtotime($strDate)) . '</nowrap>' .
                 date(' Y', strtotime($strDate)) . '</em>';
    if (str_starts_with($matches[2], '-0')) {
      $strOutput = str_replace(',', '-' . substr($matches[2], 2) . ',', $strOutput);
    } else {
      $strOutput = str_replace(',', $matches[2] . ',', $strOutput);
    }
    return $strOutput;
  } else {
    // an ordinary date, e.g. "2025-10-18" -> "October 18, 2025"
    return '<em><nowrap>' . date('F', strtotime($strRawDate)) .
           date(' j,', strtotime($strRawDate)) . '</nowrap>' .
           date(' Y', strtotime($strRawDate)) . '</em>';
  }
}

// ---------------------------------------------------------------------------
// Password-required entries: PictureIndex.php shows these dates its own simpler
// way (full date if it looks like YYYY-MM-DD, otherwise the raw text) -- kept.
// ---------------------------------------------------------------------------
function FormatPasswordDate($strRawDate) {
  if (preg_match('/\d{4}-\d{2}-\d{2}/', $strRawDate)) {
    return '<em>' . date('F j, Y', strtotime($strRawDate)) . '</em>';
  }
  return '<em>' . $strRawDate . '</em>';
}

// ---------------------------------------------------------------------------
// DisplayTitle -- the title as the index shows it (PictureIndex.php's ProcessEntry):
//   - <br class='mobile-only'> becomes a space (those breaks are for the viewer);
//   - if the title contains one of the series texts in TitleTextsToSkipInIndex.php,
//     only the part after its first <br> or <br class='keep'> is shown (the index
//     already shows the series name as the group heading);
//   - "%26" (Jesse's URL-safe ampersand) is shown as a real "&".
// ---------------------------------------------------------------------------
function DisplayTitle($strTitle) {
  global $arrTitleTextToSkipInIndex;
  $strTitle = str_replace("<br class='mobile-only'>", ' ', $strTitle);
  foreach ($arrTitleTextToSkipInIndex as $strSkip) {
    // strpos() > 0, not !== false, to match PictureIndex.php exactly (it tests
    // strpos()'s truthiness, so a skip text at position 0 never matched there)
    if (strpos($strTitle, $strSkip)) {
      if (($pos = strpos($strTitle, '<br>')) !== false) {
        $strTitle = substr($strTitle, $pos + strlen('<br>'));
      } else if (($pos = strpos($strTitle, "<br class='keep'>")) !== false) {
        $strTitle = substr($strTitle, $pos + strlen("<br class='keep'>"));
      }
      break;
    }
  }
  return str_replace('%26', '&', $strTitle);
}

// ---------------------------------------------------------------------------
// ViewerUrl -- the PictureViewer.php link, built exactly as PictureIndex.php
// builds it (same parameters, same "&" -> "%26" escaping of the title), minus the
// "&indexpage=..." suffix that photography.js appends. Root-relative on purpose:
// the viewer lives in Jesse's separate /Pictures site, not in this site.
// ---------------------------------------------------------------------------
function ViewerUrl($arrEntry) {
  $strListFolder = $arrEntry['listFolder'] ?? 'same';  // PictureIndex.php's default
  return '/Pictures/Version2022/PictureViewer.php' .
         '?imagesfolder=' . $arrEntry['imagesFolder'] .
         '&listfolder=' . $strListFolder .
         '&title=' . str_replace('&', '%26', $arrEntry['title']);
}

// ---------------------------------------------------------------------------
// BuildItems -- walks one level of the collections tree and returns its items,
// in data-file order, numbering collections with the running counter $nColl
// (passed by reference so numbering continues across the whole tree, as in
// PictureIndex.php). $nLevel is 2 for a category's direct children, 3 for a
// group's children, and so on -- PictureIndex.php stops displaying at level 4
// (its ShowCollections2() has no case for it), so this does too, keeping the
// numbering identical.
// ---------------------------------------------------------------------------
function BuildItems($arrLevel, &$nColl, $nLevel) {
  global $isLocal, $bypassPasswords;
  $items = [];
  if ($nLevel > 3) return $items;

  foreach ($arrLevel as $key => $value) {
    if (!is_array($value)) continue;   // e.g. a stray scalar; PictureIndex.php ignores these too
    $key = (string) $key;
    $strNote = $value['note'] ?? null;

    if (isset($value['title'])) {
      // ----- a leaf: one collection, link, spacer, or subtitle -----
      $bPrivate = !empty($value['private']);
      $bPassword = !empty($value['passwordRequired']) && !$bypassPasswords;

      if ($key === 'private') {
        // the marker entry that makes its whole group private -- not displayed
        continue;
      } else if ($bPrivate) {
        // private collection: shown (numbered) only on Jesse's home machines
        if (!$isLocal) continue;
        $nColl++;
        $items[] = [
          'type' => 'entry', 'n' => $nColl,
          'title' => DisplayTitle($value['title']),
          'date' => FormatCollectionDate($value['date']),
          'viewer' => ($value['imagesFolder'] ?? '') !== '' ? ViewerUrl($value) : null,
          'password' => false, 'private' => true, 'note' => $strNote,
        ];
      } else if (str_starts_with($key, '[link')) {
        // external link (not numbered); imagesFolder holds the URL
        $items[] = [
          'type' => 'link', 'title' => $value['title'],
          'href' => $value['imagesFolder'], 'note' => $strNote,
        ];
      } else if (str_starts_with($key, '[space]')) {
        // vertical spacer (not numbered)
        $items[] = ['type' => 'space', 'height' => $value['height'] ?? '1em'];
      } else {
        // an ordinary collection (or a link-less subtitle when imagesFolder is "")
        $nColl++;
        $items[] = [
          'type' => 'entry', 'n' => $nColl,
          'title' => $bPassword ? $value['title'] : DisplayTitle($value['title']),
          'date' => $bPassword ? FormatPasswordDate($value['date']) : FormatCollectionDate($value['date']),
          'viewer' => (!$bPassword && ($value['imagesFolder'] ?? '') !== '') ? ViewerUrl($value) : null,
          'password' => $bPassword, 'private' => false, 'note' => $strNote,
        ];
        // Pass #8: a password entry also carries its key, for the password check -- added by Claude, 2026-12-26 15:50
        if ($bPassword) $items[count($items) - 1]['key'] = $key;  // added by Claude, 2026-12-26 15:50
      }
    } else if (str_starts_with($key, '[space]')) {
      // a spacer written without a title (PictureIndex.php handles both forms)
      $items[] = ['type' => 'space', 'height' => $value['height'] ?? '1em'];
    } else {
      // ----- a group (subcategory) -----
      // A group containing a "private" marker entry is private as a whole:
      // hidden entirely (and not numbered) except on Jesse's home machines.
      $bPrivateGroup = isset($value['private']);
      if ($bPrivateGroup && !$isLocal) continue;
      $children = BuildItems($value, $nColl, $nLevel + 1);
      $items[] = [
        'type' => 'group', 'heading' => $key, 'private' => $bPrivateGroup,
        'count' => CountCollections($children), 'items' => $children, 'note' => $strNote,
      ];
    }
  }
  return $items;
}

// CountCollections -- how many collections and links a group holds (its own and
// those of any nested groups), shown as "(21)" beside its heading on the page.
function CountCollections($items) {
  $n = 0;
  foreach ($items as $item) {
    if ($item['type'] === 'entry' || $item['type'] === 'link') $n++;
    else if ($item['type'] === 'group') $n += $item['count'];
  }
  return $n;
}

// ---------------------------------------------------------------------------
// Password check (added by Claude, 2026-12-26 15:50 -- Tasks/Tasks_2026-12-26.md
// Pass #8). photography.js POSTs { key, password } here when a visitor submits its
// password dialog; see this file's header for the replies.
// ---------------------------------------------------------------------------

// FindPasswordEntry -- searches the collections tree for the collection whose key
// is $strKey and returns its data array, but only if that collection really is
// password-required (so this check can never be used to get the viewer address of
// any other kind of collection). Returns null if there's no such collection.
function FindPasswordEntry($arrLevel, $strKey) {                       // added by Claude, 2026-12-26 15:50
  foreach ($arrLevel as $key => $value) {                              // added by Claude, 2026-12-26 15:50
    if (!is_array($value)) continue;                                   // added by Claude, 2026-12-26 15:50
    if ((string) $key === $strKey && isset($value['title'])) {         // added by Claude, 2026-12-26 15:50
      return !empty($value['passwordRequired']) ? $value : null;       // added by Claude, 2026-12-26 15:50
    }                                                                  // added by Claude, 2026-12-26 15:50
    if (!isset($value['title'])) {                                     // a group: look inside it -- added by Claude, 2026-12-26 15:50
      $found = FindPasswordEntry($value, $strKey);                     // added by Claude, 2026-12-26 15:50
      if ($found !== null) return $found;                              // added by Claude, 2026-12-26 15:50
    }                                                                  // added by Claude, 2026-12-26 15:50
  }                                                                    // added by Claude, 2026-12-26 15:50
  return null;                                                         // added by Claude, 2026-12-26 15:50
}                                                                      // added by Claude, 2026-12-26 15:50

// FindPasswordHash -- the hash stored for this collection on THIS computer, i.e.
// $arrHashes[$strKey]["password-<computer name>"], matching the computer name
// without regard to upper/lower case (Pass #8). If the COMPUTERNAME environment
// variable isn't set (PictureIndex.php relies on it), the first part of the
// system's host name is used instead. Returns null if there's no hash.
function FindPasswordHash($arrHashes, $strKey) {                       // added by Claude, 2026-12-26 15:50
  $strName = (string) getenv('COMPUTERNAME');                          // added by Claude, 2026-12-26 15:50
  if ($strName === '') $strName = explode('.', (string) gethostname())[0];  // added by Claude, 2026-12-26 15:50
  $strWanted = 'password-' . $strName;                                 // added by Claude, 2026-12-26 15:50
  foreach ($arrHashes[$strKey] ?? [] as $strHashKey => $strHash) {     // added by Claude, 2026-12-26 15:50
    if (strcasecmp((string) $strHashKey, $strWanted) === 0) return (string) $strHash;  // added by Claude, 2026-12-26 15:50
  }                                                                    // added by Claude, 2026-12-26 15:50
  return null;                                                         // added by Claude, 2026-12-26 15:50
}                                                                      // added by Claude, 2026-12-26 15:50

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {                // added by Claude, 2026-12-26 15:50
  header('Cache-Control: no-store');  // never cache a password reply -- added by Claude, 2026-12-26 15:50
  $strKey = isset($_POST['key']) ? (string) $_POST['key'] : '';        // added by Claude, 2026-12-26 15:50
  $strPassword = isset($_POST['password']) ? (string) $_POST['password'] : '';  // added by Claude, 2026-12-26 15:50
  $arrEntry = ($strKey !== '') ? FindPasswordEntry($arrColls2, $strKey) : null;  // added by Claude, 2026-12-26 15:50
  $strHash = ($arrEntry !== null) ? FindPasswordHash($arrHashes ?? [], $strKey) : null;  // added by Claude, 2026-12-26 15:50
  unset($arrHashes);  // done with the hashes -- added by Claude, 2026-12-26 15:50

  if ($arrEntry === null) {                                            // added by Claude, 2026-12-26 15:50
    // no password-required collection with that key (e.g. Jesse renamed it
    // since the page was loaded)
    echo json_encode(['ok' => false, 'error' => 'Unknown collection.']);  // added by Claude, 2026-12-26 15:50
  } else if ($strHash === null) {                                      // added by Claude, 2026-12-26 15:50
    // the collection exists, but no password is set up for it on this computer
    echo json_encode(['ok' => false, 'error' => 'No password is set up for this collection here.']);  // added by Claude, 2026-12-26 15:50
  } else if ($strPassword !== '' && strlen($strPassword) <= 200 &&     // added by Claude, 2026-12-26 15:50
             password_verify($strPassword, $strHash)) {                // added by Claude, 2026-12-26 15:50
    // right password: only now is the viewer address given out
    echo json_encode(['ok' => true, 'valid' => true, 'viewer' => ViewerUrl($arrEntry)],  // added by Claude, 2026-12-26 15:50
                     JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);  // added by Claude, 2026-12-26 15:50
  } else {                                                             // added by Claude, 2026-12-26 15:50
    sleep(1);  // wrong password: a pause a person won't notice, but a guessing program will -- added by Claude, 2026-12-26 15:50
    echo json_encode(['ok' => true, 'valid' => false]);                // added by Claude, 2026-12-26 15:50
  }                                                                    // added by Claude, 2026-12-26 15:50
  exit;                                                                // added by Claude, 2026-12-26 15:50
}                                                                      // added by Claude, 2026-12-26 15:50
unset($arrHashes);  // an ordinary page load never needs the hashes -- added by Claude, 2026-12-26 15:50

// ---------------------------------------------------------------------------
// Build the categories (the top level of $arrColls2) and output the JSON.
// ---------------------------------------------------------------------------
date_default_timezone_set('America/New_York');  // same as PictureIndex.php
$nColl = 0;
$categories = [];
foreach ($arrColls2 as $strCategory => $arrCategory) {
  if (!is_array($arrCategory)) continue;
  $categories[] = [
    'name' => (string) $strCategory,
    'items' => BuildItems($arrCategory, $nColl, 2),
  ];
}

// "Collections list updated" time stamp: the collections file's own last-modified
// time (Pass #3), formatted like PictureIndex.php's "l, F j, Y" at "g:i A".
$mtime = filemtime($picturesFolder . '/PictureIndex_Collections_Jesse.php');

echo json_encode([
  'ok' => true,
  'updated' => date('l, F j, Y', $mtime) . ' at ' . date('g:i A', $mtime),
  'isLocal' => $isLocal,
  'categories' => $categories,
], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
