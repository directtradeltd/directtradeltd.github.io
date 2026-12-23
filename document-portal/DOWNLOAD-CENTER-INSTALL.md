# v411
- Products page: the fan plays automatically only inside the open tab (Products 01-09 or Business Activities 01-05, then back to 01); switching between the two tabs happens only on click.
- Industrial Minerals & Pigments window: Dispersants, Silanes and Defoamers have their own images (dispersants-hq, silanes-siliconates, demulsifiers) - the big image no longer breaks; an item without an image falls back to the category image.

# v410
- 11 product document pages: a close (✕) button in the window's top-right corner. It returns to where the visitor came from on this site (Products window, Site Map, another page); visitors arriving directly or from outside go to /products/. Esc does the same. When opened from the Site Map, "Site Map" sits to the left of ✕. The viewer leaves room for ✕ (no overlap); all 11 pages checked at 6 screen sizes: window fits, no window scrollbar.

# v409
- Products page: the 5 activity cards and the 9 product category cards (fan cards and Explore buttons, desktop and phone) open their content in the existing window (big image left, list right) instead of navigating to long pages. Product category lists include their product/document and enquiry links; activity lists include Learn more links. The window always fits: taller lists use more of the screen, then descriptions shorten, then hide (checked all 14 at 1280x720 and 1717x796: no inner scrollbar). The pages themselves stay for direct visits.
- Technical Services: images added for 'Technical Service for Catalytic Systems' (catalysts/hero.webp) and 'Comprehensive Catalyst Support at Every Stage' (tech-thumbs/catalysts.webp).

# v408
- The 11 product document pages: the "Site Map" button (shown when the page is opened from the Site Map) sits in the window's top-right corner, so it no longer covers the Mutlu tabs. Other Site Map windows unchanged.

# v407
- Mutlu product page: the two documents (CE Certificate, PAH Test Report PAH-CC-210139508) are shown one at a time with tabs; the viewer is sized so the window fits the screen with no scrollbar (checked 1280x720, 1325x807, 1920x1080).
- All 11 product document pages: the Close button is removed (it led to an un-styled category page); visitors leave via the site map / menu.
- pdf-view.js: an overlapping page render is cancelled before a new one starts (fixes a console error on resize).

# v406
- Home Corporate Memberships on desktop: vertical (portrait) window, 480px wide, one column - logo above the name (like the phone). Fits 1280x720 to 1920x1080 without an inner scrollbar. Phone view unchanged.

# v405
- Home Corporate Memberships: desktop shows each membership as a rectangle card (logo above name, 2 x 2, logo plates up to 300px); the white focus ring around the close (X) button is removed (keyboard users get a thin blue outline after pressing Tab); on phones the X is 36px in the top-right corner and the title keeps clear of it.

# v404
- Leadership Message: the window never shows an inner scrollbar; if the text is taller than the window (e.g. other fonts/zoom), the text is scaled to fit (not below 75%).
- Home Corporate Memberships on phones: logo above the name, compact spacing - all four fit without an inner scrollbar (checked 360x640 to 412x915). Desktop unchanged.

# v403
- Home page: phone-call opening film (screen texts: Direct Trade Ltd. / Türkiye / Remind Me / Message / slide to answer; tracking anchored on the on-screen texts, drift < 1.4 px). Plays on the first home visit of the session only, cannot be skipped, fades in from black and cross-fades (2.4 s) into the first intro (desktop) or the second intro (mobile). If the Corporate Memberships window opens, the film starts after it is closed. Reduced motion: skipped. Files: assets/phone-intro-1080.mp4, -720.mp4, -1080.webm, -720.webm, phone-intro-poster.jpg.

# v402
- Home page Corporate Memberships window: dark theme (navy gradient, white logo plates 170x60, rows as translucent cards, white text); wider window (780px); TİM/ATO use the trimmed logos. Scoped to #membership; Company Information page unchanged.

# v401
- Additives & Modifiers: 7 cards rebuilt from original uploads (Top Coat Additives - first card, Dispersants, Fabric Finishers and Softeners, Opacifiers and Opaque Polymers, Paint and Coatings Additives, Drymix Chemicals, Pulp & Paper Performance Modifiers): *-hq.webp thumbnails and *-lg.webp large hover images in assets/tech-thumbs/. Old files kept.

# v400
- Adhesives & Sealants: images rebuilt from the original uploads - 4:3 thumbnails (*-hq.webp, 800x600) and large hover images (*-lg.webp, up to 1600px) that the overlay now loads in the big panel (data-large; applications-mosaic.js). Opening/tile image rebuilt from the original (hero-hq.webp, main-grid-tile-hq.webp). Old files kept. Specialty Adhesives & Sealants is limited by its small source (412x400).

# v399
- Home page, second intro opening: the 3D rotating orbit of sector photos is replaced by a flat film strip (cards scroll horizontally, fade at the edges, pause on hover; click opens the sector window). Mobile keeps the static grid; reduced motion = no scrolling. Intro timings and the video intro unchanged.

# v398
- International Network: introduction text shown as a frosted-glass banner with a glowing globe; region highlight redrawn as a soft-edged overlay with a halo (radial fill), fading in/out over 1.3 s; automatic cycle 2.6 s (was 1 s). Map size unchanged; reduced-motion users get no animation.

# v397
- Company Information: office caption moved into a frosted badge at the photo's top-right; left and right cards always equal height (the photo fills the difference); İKMİB name and e-Invoice status split at the agreed points (desktop); no line under the last company detail. Panel size unchanged (561px, cards 481px).

# v396
- Company Information: membership logo boxes widened from 62px to 140px (row height unchanged, panel size unchanged); TİM and ATO logos trimmed of white margins (new tim-fit.png, ato-fit.webp; originals untouched). Desktop only.

# v395
- Solutions Partners (activity-fields/solutions-partners/): partner logos trimmed of their built-in white margins (new *-fit.webp files; originals untouched) and each sized to the largest rectangle of its aspect ratio inside 88% of the circle - larger and readable, never touching or overflowing the circle. Circle size, positions and rotation unchanged.

# v394
- Download Center viewer: pages at most 760px wide, centred (reading size); no horizontal scrollbar.
- Product pages (11): the Download PDF button and embedded PDF were replaced by the same view-only viewer (canvas, watermark, 760px, page navigation, no download/print/copy). Files: assets/pdf-view.js, assets/pdf-view.css; pdf.js from download-center/pdfjs/.
- assets/.htaccess blocks direct access to /assets/*.pdf. Documents are served to viewers by download-center/api.php (header-checked).

# v393
- PAGE view: the Close strip is 26px (was 59px); the reading area height is computed from the free screen height (minimum 412px, page still scales if the screen is shorter) and the document list grows with it (3 columns x as many rows as fit). Recomputed on resize. MONITOR view unchanged.

# v392
- Visitors (not signed in) can only view Download Center documents: no Open/Download links; PDFs are drawn page by page on a canvas by a self-hosted pdf.js (download-center/pdfjs/, Apache-2.0) with a diagonal 'Direct Trade Ltd. · View only · date' watermark; images likewise. Right-click, drag, copy, Ctrl+S/P and printing of the viewer are blocked.
- Server: for visitors, download-center/api.php and document-portal/vcr.php serve files only to the page viewer (X-DC-View header) and never as attachments; direct URL opening returns 403. Signed-in users (including an administrator in Public View) keep full download through vcr.php (new action dcfile for Download Center documents).

# v391
- Corporate Portal pagination now measures the screen: rows per page = the largest number (cap: documents 10, Operations 24, users 10, requests 8, Download Center 10) that keeps the window at >=75% scale; on very short screens a minimum (3/6/2/2/3) is kept and the window may scale down to 50% but always fits. Recalculated on window resize. Applies to all five lists including the Download Center tab (now compact rows). Page bar shows at most 1 … n-1 n n+1 … last.
- Verified numerically: 5 lists x 1280x720, 1366x768, 1600x900, 1920x1080, 5120x1440 - window top >= 0 and bottom <= screen - footer in all 25 cases.

# v390
- Corporate Portal: long lists are paginated (documents 6, Operations 12, users 5, access requests 4 per page) so the portal window no longer breaks out of the screen. Rows are compact on desktop: title and info on the left, actions on the right; user password/status forms open with Edit. After edits you stay on the same page. Mobile unchanged.

# v389
- PAGE view is now the default on first visit; MONITOR opens only if the visitor switched to it (remembered per browser).

# v388 (built on v387)
- MONITOR / PAGE switch on the VCR (between CHANNEL and RECORD), for every visitor. MONITOR: documents in the monitor (2 x 3). PAGE: the monitor is removed and documents appear in a normal area above the VCR at VCR width (3 x 3); the PDF opens inside that area and the VCR stays usable. Default MONITOR; the choice is remembered in the browser.

# v385
- Desktop: a square beige video monitor sits above the VCR. The document list (2 x 3 per page) and the PDF play inside the monitor screen; the VCR stays visible and usable. EJECT closes the document first, then the section. The monitor's power light follows ON/STANDBY; its own button only darkens the screen.
- The monitor brand plate is a separate file: download-center/monitor-badge.svg (170 x 40). Replace it to change the plate.
- Mobile layout unchanged.

# v384
- Flicker on key switches removed: the panel height comes from CSS (aspect-ratio) and the page-fit zoom settles in a single frame, so the two no longer trigger each other.
- RECORD (administrator only): slide to Public view — the panel behaves exactly as for a visitor, lists are re-fetched and the server answers those requests as for a visitor (as=guest; it can only remove access). Slide back or press LOGIN to return without a password. Visual only for visitors and non-admin users.

# v383
- DTmax follows ON/STANDBY: bright green whenever the panel is on, dark printed text in standby.

# v382
- VCR panel details from the SL-T50ME video frames: key symbols, 8x3 / 16x3 square LEDs (green: TDS, Financials; amber: Certificates, Disclosures, Contracts; red lock warning), DTmax in a centred window, slate 100px EJECT, DT dot logo (orange), white CHANNEL keys, thicker RECORD slider (visual only), two-part upper strip, plate with chrome 7, numbered mode lamps 1 / 2-3 / 4 / 5 with ADMIN, remote-sensor block with LIST / VIEW indicators.

# v381
- ON/STANDBY is a real key with a slim green LED inside. Standby ejects the section and darkens the display (sign-in is kept); any panel key powers it back on.
- DOCUMENT INSIDE has a rectangular amber LED under its label. EJECT moved under the cassette slot (left), as on the SL-T50ME. Orange indicator enlarged to the photo's proportion.

# v380
- VCR display after the SL-T50ME close-up: blue VFD document counter, red framed CHANNEL digit, section row (CERT TDS DISC FIN CON STAT) with the loaded section lit, pink SECURE session lamp with the username beneath it; the sign-out prompt blinks on the display's bottom line.

# v379
- No flicker when switching keys: section lists are prefetched and cached, the old list stays until the new one is ready, and the list area has a fixed height so the panel never moves. No visual effect added.
- Portal requests now wait for the first session check (prevents a one-time 'session expired' on the first sign-in).

# v378
- VCR panel body, key strips and model plate recoloured to the grey-champagne tones measured from the SL-T50ME photo. CSS only.

# v377 fix
- Portal documents opened from the Download Center were blocked inside the PDF window by document-portal/.htaccess (X-Frame-Options DENY). Only vcr.php now allows same-site framing; the rest of the portal keeps DENY.
- The VCR logo is now a file (download-center/dt-logo.png) and LED grids no longer use inline styles, both required by the Download Center's Content-Security-Policy.

# Download Center — v376 (DTmax VCR panel)

Upload: extract the ZIP into public_html as before. Do not touch direct-trade-portal-data. No reinstall needed.

- Desktop /download-center/ now opens with the DTmax VCR panel. Mobile keeps the previous simple page (technical library only).
- Keys: Certificates, TDS · SDS · CoA, Disclosures (open access); Financials, Contracts, Statutory (sign-in); Login.
- New file document-portal/vcr.php serves the panel. It decides on the server what each visitor may list or open; restricted PDFs are refused without a valid portal session and permission.
- Portal changes: "Company Documents" is now shown as "Statutory Records" (same documents, same permissions). New "Disclosures" category (always public). Certificates have a per-document Public option (upload checkbox, and Make Public / Make Private on each certificate). All existing certificates start as private.
- Additive migration: a "public" column is added to the documents table automatically on first use (default 0).
- Rollback: re-upload v375. The extra column is harmless to v375.

# Download Center — v288

## Upload to cPanel
Extract the ZIP contents into the existing website root (normally public_html), retaining the existing directory structure. Replace the supplied site files. Do not delete or replace the existing direct-trade-portal-data directory outside public_html. Existing accounts, private documents and permissions remain in place. No reinstall or password reset is needed.

Requirements: the existing portal's PHP 8.1+ environment, PDO SQLite and Fileinfo. The upload limit is 20 MB per PDF, subject to hosting limits. The existing document-portal/.user.ini specifies 20M upload and 22M POST limits. PHP must retain write access to the existing private data directory.

## Use
Sign in as administrator at /document-portal/. Open Download Center, enter a title, choose a PDF and select Upload to Download Center. This publishes that PDF publicly. Use the regular Upload Document section for confidential files.

/download-center/ lists all 11 PDFs packaged in the website, plus admin uploads. The document list is paginated with 15 cards per page and numbered controls. Selecting a document opens the original PDF in a modal dialog. Close or Escape closes the dialog and unloads the PDF; no PDF is loaded automatically. Open PDF and Download PDF provide alternatives for mobile browsers. The list refreshes on page focus and every 30 seconds while visible. A Refresh documents button is available. Uploads notify other open tabs; successful publication is verified by document ID. Uploaded documents can be removed from the admin Download Center section; packaged PDFs are retained.

An additive download_documents table is created automatically in the existing database. Only this table and the fixed packaged-PDF manifest are exposed by the public API. Existing private tables are not published. Uploads remain outside the website root and are served through the public PDF endpoint.

## Boolean verification
PASS = main/subpage links AND PDF coverage AND admin authorization AND CSRF validation AND valid PDF validation AND publication AND removal AND ZIP integrity AND correct archive permissions.

Verified in the release workspace:
- 2,086 local HTML links checked; zero missing targets.
- 89 existing main menus updated, plus the new Download Center navigation.
- All 11 original PDFs included without changing their bytes.
- PHP syntax validation passed for the changed backend files.
- PHP 8.3 WebAssembly + SQLite integration: anonymous upload denied (401), viewer denied (403), invalid CSRF denied (403), fake PDF denied (400), real PDF upload succeeds and is publicly listed/served; deletion removes it; invalid/private IDs and path traversal rejected (404).
- Public JavaScript: all PDF selections, new-upload refresh, removal refresh, safe text rendering and failure state passed.
- ZIP CRC and Unix mode checks: files 0644, directories 0755.

The existing live cPanel installation and browser rendering were not accessed during these tests. After deployment, sign in and upload one PDF to confirm the host's effective upload limits and write permissions.

## v287 validation
The source contained no 15-document limit. The reported live-host issue could not be reproduced in the isolated PHP environment; its specific cause remains unconfirmed. Cache-busting list requests, explicit totals, cross-tab notification and upload publication verification were added.

PHP 8.3 + SQLite: 21 real multipart PDF uploads took the total from 11 to 32, with every count checked, including 15, 16, 30 and 31. Authorization, invalid PDF rejection, public serving and deletion tests passed.
JavaScript: 0, 1, 15, 16, 30, 31 and 100 documents; each ID appears exactly once across pages; at most 15 cards per page; PDF opens only on selection and unloads on Close/Escape. 2,086 local links checked, zero missing targets. Existing portal LEDs preserved.

## v288 production compatibility correction
Read-only inspection of the live public API returned 15 document records with no total field. The v287 client incorrectly rejected that valid legacy response, producing an empty screen. v288 derives the count from documents.length and accepts legacy/current responses. If the API is unavailable, previously loaded cards remain visible; on first load, packaged PDFs are offered with an explicit uploaded-documents-unavailable notice. A failed request is no longer presented as a confirmed zero count.
Verified using the actual live response, missing/mismatched totals, offline fallback and 0/1/15/16/30/31/100-card pagination/modal checks. This release changes no database or uploaded files.
