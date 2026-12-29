# The Alignment Plan: site build

The site is plain static files. Everything in `site/` except `_build/` is what gets published.

## Rebuild after any change

```
python3 site/_build/build.py
python3 site/_build/og.py
```

`build.py` stops with a list of problems if a title is over 60 characters, a description is over 155, a page contains an em or en dash, or a page has no link from the home page or from another page.

## Where things are

- `content/*.html`: one file per page. The first line is the page's settings (address, title, description, FAQ). The rest is the page body.
- `content/reflection-questions.questions.json`: the 49 questions and the line under each one, in seven parts. It is a copy of `../../method/reflection-questions.v2.json`; change the questions there first. Both are the same file as the app's `app/assets/reflection-questions.json`; keep all three identical, because the app brings answers across from this site by question key. The keys are q1 to q45 for the six parts that were here before 27 December 2026; they must never be renumbered. A part added since carries `"freePrefix"` and its keys are that letter and a number: w1 to w4 for Part 1, "Where you've been". Its questions name years as `{ten}`, `{five}` and `{one}`, filled in from `CYCLE` in `build.py` (the year being planned, the same as `cycle` in the app's settings.js), and are answered in labelled boxes (`BOX_QUESTIONS` in `build.py`, a copy of `boxQuestions` in the app's settings.js; the labels must match the app's exactly). A question that names three months in a row ("What happened in January, February and March?") gets a box for each month on the page (`month_span` in `build.py`); `reflect.js` saves the three as one answer with a line per month ("January: ..."), which is the form the app reads. A part can carry two optional keys: `"scale"` (min, max, and a label for each end) turns its questions into 0 to 10 sliders, and `"closing"` adds one extra scored question after the list that is not numbered or counted, so the total stays at 49. Colours for the part headings are assigned in turn by `build.py`; a `"class"` key overrides that.
- The method itself (what the product asks people to do, the evidence for each part, and what the site may and may not claim) is `../../method/alignment-method.md`. Read it before changing any wording about how the plan works. The public version is `content/the-research.html`.
- `../assets/site.css`: the one shared stylesheet.
- `../assets/wheel.js`, `reflect.js`, `goals.js`, `board.js`, `planner.js`, `bingo.js`, `prompts.js`, `audit.js`, `smart.js`, `habits.js`, `values.js`, `dry.js`: one script per tool. The last four (SMART goals, habit tracker, personal values, Dry January) share one stylesheet, `../assets/newtools.css`, and read their examples and value list from the page text, so edit those in `content/`, not in the script. All save to the visitor's own browser. Nothing is sent to a server.
- `../assets/canvas-kit.js`: shared helpers for the two tools that save a picture (vision board, bingo card).
- `home.html`: the home page. It is the product page: hero with the product screen, three steps, the features, then a "Free tools" section that lists every page in `content/`, so a new page appears there without any editing. Its styles are `assets/home.css` and its wheel script is `assets/home.js`. The example questions come from our own 49 questions and the wheels use the seven areas from the method, scored 0 to 10. Do not paste in wording from the Heights booklet (commitment score, letter to yourself, "who were you with").
- `contact.txt`: the public contact email shown on the home page. One line.
- There is no waiting list any more (removed in December 2026, once the app was open). Nothing on the site posts to Kit. `/check-your-inbox/` and `/welcome/`, where the old form sent people, are written by the build as small pages that send the visitor to the home page (`REDIRECTS` in `build.py`). They are not in the sitemap.
- The reflection questions page shows all 49 questions, but only the first two parts (the app's first sitting) have answer boxes. That is `"open_parts": 2` in the settings line of `content/reflection-questions.html`. The other parts show as text with a call to answer them in the app (`gate_html` in `build.py`). Raise the number to open more parts, or remove it to open them all.
- The app: `APP` and `START` near the top of `build.py` are the app's address and the wording of the main button. Every main button (header, hero, price cards, the foot of the home page, the block under each tool and guide) goes to the app. In page content, write `{{APP:spot}}` for a link into the app (see `app_link`) and `{{START}}` for the button wording. The offer is card first: 3 days free, then £29 once. Its wording (`START`, `START_SHORT`, `TRIAL_LINE`, `TRIAL_NOTE` in `build.py`, and the price area of `home.html`, `start.html` and `example.html`) follows `trial.card` and `trial.terms` in the app's `app/assets/settings.js` word for word; change them together. Do not write "no subscription", "no card" or "the first sitting is free" anywhere.
- `bridge/index.html` is not built by the script. It is a copy of `~/alignmentplan-app/for-marketing-site/bridge/index.html` and lets the app offer to bring in answers from the free reflection questions. It answers only the app's own address and sends nothing to a server. Keep it out of the sitemap and the menus. If the app's copy changes, copy it across again.

The look (colours, fonts, logo, the serif italic rule) is written up in `../../brand/identity.md`. The colours are the `:root` block at the top of `assets/site.css`. The logo mark is `MARK` in `build.py`.
- The product page with the mock-up screens (`reflections-pitch/index.html`) is not part of this site. It stays private for now.

## The address

`BASE` at the top of `build.py` is the only place the web address is written. It is set to https://alignmentplan.com/. Change it there if the domain changes, then rebuild.

## Adding a page

Copy a file in `content/`, change the first line, write the body, run both scripts. The home page, footer, sitemap and share image update themselves.

Settings on the first line worth knowing:

- `"in_nav": false` keeps a page out of the top menu. The menu only has room for four, so new pages should set this.
- `"nav_short"` is a shorter name for the top menu. The footer uses `"nav"`.
- `"order"` sets where the page appears on the home page.
- `"related": ["slug-a", "slug-b"]` picks the two pages shown in the block at the bottom.
- `"script"` can be one file name or a list.
- `"kind": "guide"` marks a written guide with sources (the two how-to guides). It adds article details for search engines. Give it `"published": "2026-11-21"` (the day it first went up) and leave that date alone when you edit the guide later.

## Putting changes online

The site lives in its own git repository inside `site/` and is hosted on GitHub Pages (repository `yourboycal/alignmentplan-site`, branch `main`). After a rebuild:

```
cd site
git add -A
git commit -m "Say what changed"
git push
```

The live site updates about a minute after the push. GitHub leaves out any folder that starts with an underscore, so `_build/` is stored in the repository but never served. Do not add a `.nojekyll` file: that would switch this off.

`meta.py` changes the first line of a page from Python, which avoids hand-editing a long line of JSON.

## Each year

- `year-planner`: add the new year's bank holidays to `HOLS` in `planner.js` from gov.uk/bank-holidays, add the year to the select, and update the title, the bank holiday table and the "at a glance" list.
- `bingo-card`, `vision-board`, `journal-prompts`: change 2027 to the new year in the titles, headings and default text. Do it in September, not December.

## The guides page

`content/guides.html` has `"kind": "hub"`. Its settings line carries `groups`: a list of `[heading, one line of intro, [slugs]]`. The build turns each group into a grid of cards and puts the number of guides where the body says `{{GUIDE_COUNT}}`.

- Every page with `"kind": "guide"` must be in exactly one group, or the build stops and says which one is missing. So a new guide needs two things: its own file in `content/`, and its slug added to a group here.
- Guides are not listed one by one on the home page, in the footer or on the 404 page. Those show the tools and the comparison (`listed()` in `build.py`), plus one link to the guides page.
- A guide's breadcrumb is Home / Guides / its own name, on the page and in the data Google reads.


## The tool use signal

Cal gets an email when someone uses a free tool. One setting switches it on: `endpoint` in `_build/ping.json` (the
address of the `tool-ping` function, which the build session owns). Leave it empty and no page sends anything.

- Every page of kind `tool` gets its slug on `<body data-tool="...">`. Part 2 of `assets/site.js` listens on `<main>`
  and, the first time the visitor types, ticks, moves a slider or presses a button, sends one message with
  `navigator.sendBeacon` (or `fetch` with `keepalive`): `{"tool": slug, "page": path, "ref": referring site's name or ""}`.
  It is sent as plain text holding JSON, so the browser asks no question first.
- Once per page load, held in a variable only. No cookie, no localStorage, no sessionStorage. Opening a page sends nothing.
- Only alignmentplan.com sends. To test from a preview on this computer, build with a test address:
  `AP_PING_TEST=https://... python3 _build/build.py` (http is allowed for localhost). Test, then rebuild without it.
  Never commit or publish that output.
- The function only accepts slugs it knows. When a tool page is added, send its slug to the build session.
- The privacy page describes the signal. Never switch it on without that wording being live in the same publish.

## Adverts, the cookie banner and the Meta pixel

One setting switches all of it on: `meta_pixel_id` in `_build/ads.json`. Leave it empty and the site has no cookie
banner, no pixel and no "Cookie settings" link, and the privacy page says there are no advertising cookies. Put the
ID in (digits only, from Meta's Events Manager), run `build.py`, and every page gets the banner, the footer link and
the privacy page's "Cookies and adverts" section together. Never switch it on without the privacy wording being live
in the same publish.

- `assets/site.js` is on every page. Part 1 copies `utm_` labels and `fbclid` from the page address onto links into
  the app (nothing is stored). Part 2 is the tool use signal (see the next section). Part 3 runs only when the page was built with a pixel ID: it shows the banner, keeps
  the choice in the cookie `ap_consent` (`yes` or `no`, Domain=.alignmentplan.com, Path=/, SameSite=Lax, Secure,
  about six months) and loads Meta's pixel with PageView only after a yes. The app reads the same cookie.
- The pixel only ever loads on alignmentplan.com and only with an all-digit ID, so a preview can never send Meta anything.
- In page content, `<!--ads-->...<!--/ads-->` is kept only when the ID is set and `<!--noads-->...<!--/noads-->` only
  when it is empty. The privacy page uses both.
- To look at the banner before there is an ID: `AP_PREVIEW_ADS=1 python3 _build/build.py`. Rebuild without it before
  committing. Never publish that output.
- `/start/` (`content/start.html`, kind `landing`) is the page adverts send people to: no site menu, noindex, not in
  the sitemap, not linked from any page.

## The example year (/example/)

`content/example.html`, kind `example`: a whole made-up year ("Maya") shown with real app screens. It is indexed, in the
sitemap and in the footer. It has its own stylesheet and script, named in its settings line (`"css"`, `"script"`):
`assets/example.css` (every class starts with `ex-`, so it cannot clash with the rest of the site) and
`assets/example.js` (the 52 Friday dots and the wheel). Its images are in `assets/example/`. Keep the two lines that
say Maya is an example we wrote and that the monthly check-in and quarterly wheel arrive from February and April.
`/start/` loads the same stylesheet and shows lighter, cropped copies of the screens (`start-1` to `start-4`,
`start-plan`). The source draft and full-size captures are in `~/reflections-pitch/drafts/example-year/`.
