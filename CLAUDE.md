<!--
  COMP-4600_AIwithClaude_JieWang\SemesterProject_Code\academic-website-template\CLAUDE.md
  created with the help of ChatGPT
  
  maintained by Jesse M. Heines, jesse@jesseheines.com
  Copyright (c) 2026 by Jesse Heines.  All rights reserved.  May be freely
    copied or excerpted for educational purposes with credit to the author.
    
  updated by JMH on September 20, 2026 at 2:50 PM
  updated by Claude (Sonnet 5), at Jesse's request, on October 26, 2026
    -- replaced the "preserve the existing site" condition below
  updated by Claude (Sonnet 5), at Jesse's request, on October 28, 2026
    -- added the "comment, don't delete" condition below
  updated by Claude (Opus 5.5), at Jesse's request, on December 9, 2026
    -- replaced the production-site condition below: jesseheines.com has
       served this project since December 8, 2026 (added by Claude, 2026-12-09 15:58)
    -- this file now lives at D:\Web Hosting\JesseHeines\CLAUDE.md; the path
       on line 2 above is the old location (added by Claude, 2026-12-09 15:58)
-->

# Project Purpose

This project is a redesigned personal website for Jesse Heines,
Professor Emeritus of Computer Science at UMass Lowell.

# Design Goals

- Retain the Bootstrap foundation of the original template.
- Present both academic and post-retirement activities.
- Include publications, former course websites, personal projects,
  photography, music, charitable work, and selected external websites.
- Maintain an uncluttered, professional, contemporary appearance.
- Make the site responsive and accessible.

# Conditions

<!-- Condition below replaced by Claude (Sonnet 5) on October 26, 2026, at Jesse's
     request, to reflect that the production site is independent of this template. -->
<!--
- The current production site at https://jesseheines.com (JSP-based) is
  separate from this template and does not need to be protected while we
  work — this repo and its GitHub Pages deployment are independent of it.
- Eventually replace https://jesseheines.com with the finished output of
  this project.
-->
<!-- End of 2026-10-26 change by Claude. -->
<!-- Condition above commented out and replaced below by Claude (Opus 5.5) on
     December 9, 2026, at Jesse's request: the replacement it called for is done. -->
- https://jesseheines.com IS the production site for this project as of
  December 8, 2026. It serves a clone of this repo's `redesign` branch at
  `/home/heines/www/JesseHeines` on Jesse's own Apache server. <!-- added by Claude, 2026-12-09 15:58 -->
- Pushing to GitHub does NOT update the live site by itself. Jesse publishes
  by running `git pull --ff-only` in that server folder over SSH. Claude has
  no access to that server; give Jesse the commands to run. <!-- added by Claude, 2026-12-09 15:58 -->
- The old JSP site is still available at https://jesseheines.com/~heines/
  and must not be disturbed. <!-- added by Claude, 2026-12-09 15:58 -->
<!-- End of 2026-12-09 change by Claude. -->

- Use 2-space indentation in all code.
- Document all code.

<!-- Condition below added by Claude (Sonnet 5) on October 28, 2026, at Jesse's
     request. -->
- When removing a line of code, comment it out (using that file type's
  comment syntax) instead of deleting it, so it stays visible in the file.
- When adding a line of code, mark it with a trailing or adjacent comment
  in the form `added by Claude, <YYYY-MM-DD HH:MM>`, e.g.
  `// added by Claude, 2026-10-28 08:27` in JS, or
  `<!-- added by Claude, 2026-10-28 08:27 -->` in HTML.
- Exception: JSON files (`.json`) have no comment syntax at all, so the two
  rules above don't apply to them. Document JSON changes in the commit
  message instead, and in a file's own `comment` metadata field where one
  already exists (see `assets/data/about.json`).
<!-- End of 2026-10-28 change by Claude. -->
