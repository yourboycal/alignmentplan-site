"""Assemble The Alignment Plan site from content fragments.

Run from anywhere:  python3 site/_build/build.py

Each fragment in content/*.html starts with one JSON line of metadata, then the
HTML body. The script wraps it with the head tags, nav, offer block and footer,
adds canonical and Open Graph tags and JSON-LD, and writes <slug>/index.html.
It also builds the home page (the product page, with the free tools below it) from home.html, a 404
page, sitemap.xml, robots.txt and the CNAME file for the host.

Change BASE when the domain changes. Nothing else holds the address.
"""
import json, os, re, glob, html, datetime, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
BASE = "https://alignmentplan.com/"
DOMAIN = "alignmentplan.com"
# Public contact address, kept in contact.txt. Decide the final one before going live.
CONTACT = open(os.path.join(HERE, "contact.txt"), encoding="utf-8").read().strip()
BRAND = "The Alignment Plan"
TODAY = datetime.date.today().isoformat()
ORG_ID = BASE + "#org"
SITE_ID = BASE + "#site"
# Our own profiles on other sites: a quiet line in the footer, and sameAs on the Organization so Google ties
# them to the site. (name, address). The advert page (/start/) leaves them out on purpose: one way forward.
SOCIAL = [("Instagram", "https://www.instagram.com/alignmentplan/"),
          ("Facebook", "https://www.facebook.com/profile.php?id=61598054038670")]
# Who is behind the site. The About page says it in words; this says it to search engines. AUTHOR is the named person
# on every guide (the byline under the heading, and "author" in the Article data). COMPANY is the legal owner.
AUTHOR = "Callum Matthews"
AUTHOR_ID = BASE + "about/#author"
COMPANY = "Calco Studios Ltd"
PERSON = {"@type": "Person", "@id": AUTHOR_ID, "name": AUTHOR, "url": BASE + "about/", "jobTitle": "Founder",
          "worksFor": {"@id": ORG_ID}}
ORG = {"@type": "Organization", "@id": ORG_ID, "name": BRAND, "legalName": COMPANY, "url": BASE,
       "founder": {"@id": AUTHOR_ID}, "sameAs": [u for _, u in SOCIAL]}
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
         '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap">')

# The logo mark, "Horizon": one solid circle with one level line cut through it, just below the middle.
# Geometry is fixed: viewBox 0 0 100 100, circle r 42 at the centre, a full-width gap at y 54, 8 high.
MARK = ('<svg class="mark" viewBox="0 0 100 100" aria-hidden="true"><defs><mask id="hz" maskUnits="userSpaceOnUse" x="0" y="0" '
        'width="100" height="100"><rect width="100" height="100" fill="#fff"/><rect x="0" y="54" width="100" height="8" fill="#000"/>'
        '</mask></defs><circle cx="50" cy="50" r="42" fill="currentColor" mask="url(#hz)"/></svg>')
# The app. Every main button on the site goes here. The first sitting is free, so the buttons say so.
APP = "https://app.alignmentplan.com/"


def app_link(page, spot):
    """A link into the app that says which page of the site it was on and where on that page, so the app can count
    which pages lead to sign-ups. page is the page's slug ("home" for the home page); spot is one of header, signin,
    hero, price, foot, tool, guide-block, text. Written for an href, so the joins are &amp;.
    The advert page (/start/) does not use this: its links stay bare and carry the advert's own labels."""
    return APP + "?utm_source=alignmentplan.com&amp;utm_medium=site&amp;utm_campaign={}&amp;utm_content={}".format(page, spot)


def app_marks(body, page):
    """{{APP:spot}} in a page's text becomes a labelled link into the app. A bare {{APP}} stays the plain address."""
    return re.sub(r"\{\{APP:([a-z-]+)\}\}", lambda m: app_link(page, m.group(1)), body)
# The offer, in the app's own words (trial.card and trial.terms in its settings.js). Card first: 3 days free, then £29.
# START is the main button. START_SHORT is the one in the header. TRIAL_LINE goes wherever the price is first named.
# TRIAL_NOTE is the small line under a main button. Change them here and in the app together.
START = "Start your 3 free days"
START_SHORT = "Start 3 days free"
TRIAL_LINE = "Free for 3 days. Then £29 for the year."
TRIAL_NOTE = "Card needed. Nothing taken today. Never renews."
# ADVERTISING. One setting: the Meta pixel (dataset) ID, in ads.json. While it is empty the site has no cookie banner,
# no pixel and no "Cookie settings" link, and the privacy page says so. Put the ID in, rebuild, and all of them appear
# together. In page content, <!--ads-->...<!--/ads--> is kept only when the ID is set and <!--noads-->...<!--/noads-->
# only when it is empty. AP_PREVIEW_ADS=1 builds with a stand-in ID that can never load the pixel: for previews only,
# never commit or publish that output.
ADS = json.load(open(os.path.join(HERE, "ads.json"), encoding="utf-8"))
PIXEL = "PREVIEW" if os.environ.get("AP_PREVIEW_ADS") else re.sub(r"\D", "", str(ADS.get("meta_pixel_id") or ""))

# TOOL USE SIGNAL. One setting: the address the free tools tell when one of them is used, in ping.json. While it is
# empty no page sends anything. With it set, assets/site.js sends one short message (which tool, the page, the
# referring site's name) the first time a visitor types, ticks or presses a button in a tool. No cookie and nothing
# stored in the browser. Each tool page carries its slug on <body data-tool>, and the function at that address only
# accepts the slugs it knows: tell the build session when a tool is added.
# The message is only sent from the real site. AP_PING_TEST=<a test address> builds pages that send to that address
# instead, from a preview on this computer too: never commit or publish that output.
PING = str(json.load(open(os.path.join(HERE, "ping.json"), encoding="utf-8")).get("endpoint") or "").strip()
PING_TEST = (os.environ.get("AP_PING_TEST") or "").strip()
if PING and not re.match(r"^https://[A-Za-z0-9.-]+/[A-Za-z0-9/_.-]*$", PING):
    sys.exit("ping.json: the endpoint must be a plain https address")
if PING_TEST:
    if not re.match(r"^(https://[A-Za-z0-9.-]+|http://(localhost|127\.0\.0\.1)(:\d+)?)/[A-Za-z0-9/_.-]*$", PING_TEST):
        sys.exit("AP_PING_TEST must be a test address: https, or http on this computer")
    PING = PING_TEST
    print("TEST BUILD: tool pages send to " + PING + ", from previews too. Do not commit or publish this output.")

# The two pages the old waiting list form sent people to. They now send anyone who still lands on them to the home page.
REDIRECTS = ["check-your-inbox", "welcome"]

problems = []


def aside(p):
    """Pages that are not tools or guides: the privacy page and the two sign-up steps. Kept off the tool cards."""
    return p.get("kind") in ("legal", "step", "landing", "example", "about")


def step(p):
    """The two pages Kit sends people to after signing up and after confirming. Not for search engines, not in the footer."""
    return p.get("kind") == "step"


def landing(p):
    """A page that an advert sends people to: no site menu, one button. Not for search engines, not in any menu."""
    return p.get("kind") == "landing"


def ads_only(text):
    """Keeps the wording that matches whether advertising is switched on (see ADS above)."""
    keep, drop = ("ads", "noads") if PIXEL else ("noads", "ads")
    text = re.sub(r"<!--{d}-->.*?<!--/{d}-->\n?".format(d=drop), "", text, flags=re.S)
    return re.sub(r"<!--/?{k}-->\n?".format(k=keep), "", text)


def site_js(rel):
    """One small script on every page. It carries advert labels from the address into links to the app, and, only when
    a pixel ID is set, shows the cookie banner and loads the pixel after a yes."""
    return '<script src="{rel}assets/site.js" defer{px}{ping}></script>'.format(
        rel=rel, px=' data-pixel="{}"'.format(PIXEL) if PIXEL else "",
        ping=(' data-ping="{}"'.format(PING) + (" data-ping-test" if PING_TEST else "")) if PING else "")


def cookie_link():
    return '<a href="#cookie-settings" data-cookie-settings>Cookie settings</a>' if PIXEL else ""


def page_css(page, rel):
    """A page's own stylesheet, named in its settings line as "css" (one name or a list)."""
    names = page.get("css") or []
    if isinstance(names, str):
        names = [names]
    return "".join('<link rel="stylesheet" href="{rel}assets/{n}">\n'.format(rel=rel, n=n) for n in names)


def hub(p):
    """The guides page: one page that lists every written guide, in groups. Its groups are set in its settings line."""
    return p.get("kind") == "hub"


def listed(p):
    """What the home page cards, the footer and the 404 page show: the free tools and the comparison.
    Written guides are not listed there one by one; they are reached from the guides page."""
    return p.get("kind") in ("tool", "article")


def guides_page(pages):
    return next((p for p in pages if hub(p)), None)


def guides_html(page, pages, rel):
    """The body of the guides page: a heading and a grid of cards for each group named in its settings line."""
    by_slug = {p["slug"]: p for p in pages}
    guides = [p["slug"] for p in pages if p.get("kind") == "guide"]
    seen, out = [], []
    for title, intro, slugs in page["groups"]:
        cards = []
        for x in slugs:
            if x not in by_slug or by_slug[x].get("kind") != "guide":
                problems.append("guides page lists something that is not a guide: " + x)
                continue
            seen.append(x)
            g = by_slug[x]
            cards.append('<a href="{rel}{slug}/"><span class="tag">{tag}</span><b>{name}</b><span class="sub">{sub}</span><span class="go">Read</span></a>'.format(
                rel=rel, slug=x, tag=esc(g["tag"]), name=esc(g["og_title"]), sub=esc(g["card_sub"])))
        out.append('<section class="guide-group gutter"><div class="wrap">\n'
                   '  <div class="sec-head"><h2>{t}</h2><p>{i}</p></div>\n'
                   '  <div class="hub">\n    {c}\n  </div>\n</div></section>'.format(t=esc(title), i=esc(intro), c="\n    ".join(cards)))
    for x in guides:
        if seen.count(x) != 1:
            problems.append("guide /{}/ must be in exactly one group on the guides page (it is in {})".format(x, seen.count(x)))
    return "\n\n".join(out), len(guides)


def start_html(page, spot, ghost="", note=""):
    """The main button: into the app. note is the small line under it, if there is one."""
    return ('<div class="waitlist start">\n'
            '      <div class="wl-row"><a class="btn btn-primary" href="{app}">{start}</a>{ghost}</div>\n'
            + ('      <p class="wl-note">{note}</p>\n' if note else '')
            + '    </div>').format(app=app_link(page, spot), start=START, ghost=ghost, note=note)


def esc(s):
    return html.escape(s, quote=True)


def check(slug, title, desc):
    if len(title) > 60:
        problems.append(f"{slug}: title is {len(title)} characters (limit 60)")
    if len(desc) > 155:
        problems.append(f"{slug}: description is {len(desc)} characters (limit 155)")


def load_fragments():
    pages = []
    for path in sorted(glob.glob(os.path.join(HERE, "content", "*.html"))):
        raw = open(path, encoding="utf-8").read()
        first, body = raw.split("\n", 1)
        meta = json.loads(first)
        meta["body"] = body
        pages.append(meta)
    pages.sort(key=lambda m: m.get("order", 99))
    return pages


def nav(rel, current, pages, name=None):
    name = name or current  # the label for links into the app: the page's slug, or "home" / "404"
    links = "".join(
        '<a href="{rel}{slug}/"{cur}>{name}</a>'.format(
            rel=rel, slug=p["slug"], name=esc(p.get("nav_short", p["nav"])),
            cur=' aria-current="page"' if p["slug"] == current else "")
        for p in pages if p.get("in_nav", True))
    return ('<div class="nav gutter"><div class="wrap">\n'
            '  <a class="logo" href="{rel}">' + MARK + '{brand}</a>\n'
            '  <nav class="nav-links" aria-label="Main">{links}<a class="nav-tools" href="{rel}#tools"><span class="nt-free">Free </span>tools</a>'
            '<a class="nav-signin" href="{signin}">Sign in</a>'
            '<a class="btn btn-primary" href="{app}">{short}</a></nav>\n'
            '</div></div>').format(rel=rel, brand=BRAND, links=links, app=app_link(name, "header"), signin=app_link(name, "signin"), short=START_SHORT)


def footer(rel, pages):
    links = '<a href="{rel}">Home</a>'.format(rel=rel) + "".join(
        '<a href="{rel}{slug}/">{name}</a>'.format(rel=rel, slug=p["slug"], name=esc(p["nav"])) for p in pages if listed(p) or hub(p) or p.get("kind") in ("legal", "example", "about"))
    return ('<footer class="gutter"><div class="wrap">\n'
            '  <p>{brand} is run by {company}. The free tools keep your scores and answers in your own browser.</p>\n'
            '  <nav aria-label="Footer">{links}{cookies}</nav>\n'
            '  <nav class="foot-social" aria-label="Social"><span>Follow</span>{social}</nav>\n'
            '</div></footer>\n{js}').format(brand=BRAND, company=COMPANY, links=links, cookies=cookie_link(), js=site_js(rel), social="".join(
                '<a href="{u}" target="_blank" rel="noopener">{n}</a>'.format(u=esc(u), n=n) for n, u in SOCIAL))


def landing_page(page, pages, body, url):
    """The page an advert lands on. Logo only at the top, so the one way forward is the button."""
    rel = "../"
    top = ('<div class="nav gutter"><div class="wrap">\n  <span class="logo">' + MARK + BRAND + '</span>\n'
           '  <nav class="nav-links" aria-label="Main"><a class="nav-signin" href="{app}">Sign in</a></nav>\n</div></div>').format(app=APP)
    foot = ('<footer class="gutter"><div class="wrap">\n'
            '  <p>{brand} is run by Calco Studios Ltd.</p>\n'
            '  <nav aria-label="Footer"><a href="{rel}privacy/">Privacy</a>{cookies}<a href="mailto:{mail}">{mail}</a>'
            '<a href="{rel}">More about the plan</a></nav>\n'
            '</div></footer>\n{js}').format(brand=BRAND, rel=rel, cookies=cookie_link(), mail=CONTACT, js=site_js(rel))
    return (head(page["title"], page["description"], url, BASE + "og/" + page["slug"] + ".png", rel, graph(page, url, pages),
                 extra='<link rel="stylesheet" href="{rel}assets/home.css">\n'.format(rel=rel) + page_css(page, rel),
                 robots='<meta name="robots" content="noindex">\n')
            + '<body class="home start-page">\n' + top + "\n<main>\n" + body.strip() + "\n</main>\n" + foot + "\n</body>\n</html>\n")


def offer(rel, current, pages):
    by_slug = {p["slug"]: p for p in pages}
    wanted = (by_slug.get(current) or {}).get("related") or []
    others = [by_slug[x] for x in wanted if x in by_slug and x != current][:2]
    if len(others) < 2:
        others += [p for p in pages if p["slug"] != current and p not in others and not aside(p)][:2 - len(others)]
    cards = "".join(
        '<a href="{rel}{slug}/"><b>{name}</b><span>{sub}</span></a>'.format(
            rel=rel, slug=p["slug"], name=esc(p["og_title"]), sub=esc(p["card_sub"])) for p in others)
    cards += ('<a href="{rel}#how"><b>How The Alignment Plan works</b>'
              '<span>Reflect, plan, stay aligned. Three steps.</span></a>').format(rel=rel)
    return ('<section class="offer gutter"><div class="wrap">\n'
            '  <div class="copy">\n'
            '    <span class="kicker">Keep it going</span>\n'
            '    <h2>A reflection is the start. The plan is what keeps you aligned.</h2>\n'
            '    <p>The Alignment Plan takes what you have just worked out and turns it into one main goal '
            'and a step for every month. A tap every Friday and ten minutes on the first of the month keep you on it.</p>\n'
            '    <div class="actions"><a class="btn btn-primary" href="{app}">{start}</a>'
            '<a class="btn btn-ghost" href="{rel}#how">How it works</a></div>\n'
            '    <p class="offer-note">{line} You add a card to start and nothing is taken today. '
            'One payment. It never renews. <a href="{rel}#price">Details</a></p>\n'
            '  </div>\n'
            '  <div class="next">{cards}</div>\n'
            '</div></section>').format(rel=rel, cards=cards, app=app_link(current, "guide-block"), start=START, line=TRIAL_LINE)


def faq_html(faq):
    return '<div class="faq">\n' + "\n".join(
        "    <details><summary>{q}</summary><p>{a}</p></details>".format(q=esc(q), a=esc(a)) for q, a in faq) + "\n  </div>"


def rate_field(key, scale, labelled_by, extra=False):
    """A 0 to 10 slider with a label at each end. Unset until the visitor moves it."""
    return ('<div class="rate unset"><input type="range" data-q="{k}"{x} aria-labelledby="{lb}" min="{lo}" max="{hi}" step="1" value="{mid}">'
            '<output>Not scored</output>'
            '<div class="ends"><span>{lo} · {low}</span><span>{hi} · {high}</span></div></div>').format(
                k=key, x=" data-extra" if extra else "", lb=labelled_by, lo=scale["min"], hi=scale["max"],
                mid=(scale["min"] + scale["max"]) // 2, low=esc(scale["low"]), high=esc(scale["high"]))


def gate_html(rel, first, last, end=False, page="reflection-questions"):
    """The call to carry on in the app, shown after the last part that can be answered on the page and again at the foot."""
    span = "Parts {} to {}".format(first, last) if first != last else "Part {}".format(first)
    verb = "are" if first != last else "is"
    if end:
        head = "Want to answer the rest?"
        text = ("{span} {verb} answered in the app, where your answers are saved and turned into your plan. "
                "{line} You add a card to start and nothing is taken today.").format(span=span, verb=verb, line=TRIAL_LINE)
        kept = ""
    else:
        head = "{span} {verb} answered in the app.".format(span=span, verb=verb)
        text = ("That is where your answers are saved and turned into your plan. {line} "
                "You add a card to start and nothing is taken today. "
                "All the questions are below, so you can see what is coming.").format(line=TRIAL_LINE)
        kept = '  <p class="note" id="kept-note" hidden></p>\n'
    return ('<section class="gate gutter no-print"><div class="wrap">\n'
            '  <h2>{head}</h2>\n  <p>{text}</p>\n'
            '  <div class="actions"><a class="btn btn-primary" href="{app}">{start}</a>'
            '<a class="btn btn-ghost" href="{rel}#price">What the £29 covers</a></div>\n{kept}'
            '</div></section>').format(head=head, text=text, app=app_link(page, "foot" if end else "tool"), start=START, rel=rel, kept=kept)


MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]


def month_span(question):
    """A question that names three months in a row ("What happened in January, February and March?") is answered
    a month at a time, the same as in the app (monthQuestions in its settings.js). Returns those month names, or None."""
    named = [w for w in re.findall(r"[A-Z][a-z]+", question) if w in MONTH_NAMES]
    if len(named) != 3:
        return None
    at = [MONTH_NAMES.index(m) for m in named]
    return named if at[1] == at[0] + 1 and at[2] == at[1] + 1 else None


def months_field(qid, months):
    """One box a month. reflect.js saves them as one answer with a line per month ("January: ..."),
    which is the form the app reads when it brings answers into an account."""
    boxes = "".join(
        '<label class="q-month"><span>{m}</span><textarea data-month="{m}" rows="2" placeholder="What happened in {m}?"></textarea></label>'.format(m=m)
        for m in months)
    return '<div class="q-months" data-q="{q}" role="group" aria-labelledby="{q}">{b}</div>'.format(q=qid, b=boxes)


# The year being planned, the same as "cycle" in the app's settings.js. The reflection looks back over the year before it,
# so for the 2027 plan {ten} in a question is 2016, {five} is 2021 and {one} is 2025. Change it when the app's changes.
CYCLE = 2027
LOOKED = CYCLE - 1
YEARS = {"ten": LOOKED - 10, "five": LOOKED - 5, "one": LOOKED - 1, "year": LOOKED}


def years(text):
    return re.sub(r"\{(ten|five|one|year)\}", lambda m: str(YEARS[m.group(1)]), text)


# Questions answered in a few labelled boxes ("Where you've been"). A copy of boxQuestions in the app's settings.js:
# the label of each box, then the greyed-out example in it. The labels must match the app's exactly, because the
# answer is kept as one text with a line per box ("Label: text") and the app reads it back by those labels.
BOX_QUESTIONS = {
    "where-1": [["Where you lived, and who with", "A flat in Leeds with two friends"], ["What filled your days", "Final year at uni, bar shifts at weekends"], ["What you wanted back then", "To move to London and work in design"]],
    "where-2": [["Where you lived, and who with", "A one-bed in Walthamstow, on my own"], ["What filled your days", "A design job I'd outgrown, and long walks"], ["What you wanted back then", "Something of my own, and more time outside"]],
    "where-3": [["Where you lived, and who with", "The same flat, with Sam now"], ["What filled your days", "Freelance work, the allotment, Sunday football"], ["What you wanted back then", "To feel less stretched"]],
    "where-4": [["Stayed the same", ""], ["Changed most", ""]],
}


def boxes_field(qid, boxes):
    """One box for each label. Saved by reflect.js the same way as the month boxes: one answer, a line per box."""
    made = "".join(
        '<label class="q-month"><span>{l}</span><textarea data-month="{l}" rows="2"{ph}></textarea></label>'.format(
            l=esc(label), ph=' placeholder="{}"'.format(esc(example)) if example else "")
        for label, example in boxes)
    return '<div class="q-months" data-q="{q}" role="group" aria-labelledby="{q}">{b}</div>'.format(q=qid, b=made)


def questions_html(parts, rel="../", open_parts=None, page="reflection-questions"):
    """Each part is a numbered list of questions. A part with a "scale" is scored on a slider instead of written,
    and may end with a "closing" question that sits outside the numbering (so it is not counted).
    open_parts is how many parts, from the first, can be answered on the page. The rest show their questions as text
    only, with a call to answer them in the app. None means every part can be answered.
    The number shown beside a question runs straight through the page. The key its answer is saved under does not:
    q1 to q45 are the questions that were here before December 2026 and must keep meaning the same questions, because
    the app brings answers across by key. A part added since carries "freePrefix" and its keys are that letter and a
    number (w1 to w4 for "Where you've been"), so nothing else moves."""
    out, n, shown = [], 0, 0
    total = len(parts)
    if open_parts is None or open_parts >= total:
        open_parts = total
    for i, part in enumerate(parts):
        items = []
        can = i < open_parts
        scale = part.get("scale")
        prefix = part.get("freePrefix")
        for at, (q, why) in enumerate(part["questions"]):
            shown += 1
            if prefix:
                key = "{}{}".format(prefix, at + 1)
            else:
                n += 1
                key = "q{}".format(n)
            q, why = years(q), years(why)
            boxes = BOX_QUESTIONS.get("{}-{}".format(part["id"], at + 1))
            if not can:
                field = ""
            elif scale:
                field = rate_field(key, scale, key)
            elif boxes:
                field = boxes_field(key, boxes)
            elif month_span(q):
                field = months_field(key, month_span(q))
            else:
                field = ('<textarea data-q="{k}" aria-labelledby="{k}" rows="3" placeholder="Write your answer"></textarea>').format(k=key)
            # Not every question has a line under it.
            items.append('    <li{c}><h3 id="{k}">{q}</h3>{why}{f}</li>'.format(
                c=' class="scored"' if scale and can else "", k=key, q=esc(q),
                why='<p class="why">{}</p>'.format(esc(why)) if why.strip() else "", f=field))
        start = shown - len(part["questions"])
        closing = ""
        if part.get("closing"):
            q, why = part["closing"]
            closing = ('  <div class="q-closing"><h3 id="q-overall">{q}</h3><p class="why">{why}</p>{f}</div>\n').format(
                q=esc(q), why=esc(why), f=rate_field("overall", scale, "q-overall", extra=True) if can else "")
        out.append(
            '<section class="part{lock} gutter" id="{id}"><div class="wrap">\n'
            '  <div style="display:grid; gap:8px;"><span class="kicker {cls}">{kicker}{where}</span><h2>{title}</h2><p class="intro">{intro}</p></div>\n'
            '  <ol class="qs" style="--start:{start};">\n{items}\n  </ol>\n{closing}'
            '</div></section>'.format(id=part["id"], cls=part.get("class") or "k{}".format(i % 3 + 1), kicker=esc(part["kicker"]),
                                      lock="" if can else " locked", where="" if can else " · answered in the app",
                                      title=esc(part["title"]), intro=esc(part["intro"]), start=start, items="\n".join(items),
                                      closing=closing))
        if open_parts < total and i == open_parts - 1:
            out.append(gate_html(rel, open_parts + 1, total, page=page))
    if open_parts < total:
        out.append(gate_html(rel, open_parts + 1, total, end=True, page=page))
    return "\n\n".join(out), shown


def long_date(iso):
    d = datetime.date.fromisoformat(iso)
    return "{} {} {}".format(d.day, d.strftime("%B"), d.year)


def byline(body, page, rel):
    """One line under a guide's opening: who wrote it and when it first went up. It links to the About page.
    It goes just before the row of facts in the page head, or after the lede when a guide has no such row."""
    line = '<p class="byline">By <a href="{rel}about/">{a}</a>{when}</p>\n  '.format(
        rel=rel, a=esc(AUTHOR), when=" · Published " + long_date(page["published"]) if page.get("published") else "")
    if '<div class="facts">' in body:
        return body.replace('<div class="facts">', line + '<div class="facts">', 1)
    return re.sub(r'(<p class="lede">.*?</p>\n)', lambda m: m.group(1) + "  " + line.rstrip() + "\n", body, count=1, flags=re.S)


def graph(page, url, pages=()):
    trail = [("Home", BASE)]
    top = guides_page(pages)
    if page.get("kind") == "guide" and top:
        trail.append((top["crumb"], BASE + top["slug"] + "/"))
    trail.append((page["crumb"], url))
    g = [
        ORG,
        {"@type": "WebSite", "@id": SITE_ID, "url": BASE, "name": BRAND, "publisher": {"@id": ORG_ID}, "inLanguage": "en-GB"},
        {"@type": "WebPage", "@id": url + "#page", "url": url, "name": page["title"], "description": page["description"],
         "isPartOf": {"@id": SITE_ID}, "inLanguage": "en-GB", "dateModified": TODAY},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(trail)]},
    ]
    if hub(page):
        by_slug = {p["slug"]: p for p in pages}
        order = [x for _, _, slugs in page["groups"] for x in slugs if x in by_slug]
        g.append({"@type": "ItemList", "name": page["crumb"], "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": by_slug[x]["og_title"], "url": BASE + x + "/"} for i, x in enumerate(order)]})
    if page.get("kind") == "tool":
        g.append({"@type": "WebApplication", "name": page["app_name"], "url": url, "applicationCategory": "LifestyleApplication",
                  "operatingSystem": "Any", "browserRequirements": "Requires JavaScript",
                  "offers": {"@type": "Offer", "price": "0", "priceCurrency": "GBP"}, "publisher": {"@id": ORG_ID}})
    if page.get("kind") == "guide":
        # A written guide with sources. "published" is the day it first went up; keep it when you edit the guide.
        g.append({"@type": "Article", "headline": page.get("headline", page["og_title"]), "description": page["description"],
                  "mainEntityOfPage": {"@id": url + "#page"}, "image": BASE + "og/" + page["slug"] + ".png",
                  "datePublished": page.get("published", TODAY), "dateModified": TODAY, "inLanguage": "en-GB",
                  "author": {"@id": AUTHOR_ID}, "publisher": {"@id": ORG_ID}})
        g.append(PERSON)
    if page.get("kind") == "about":
        g[2]["@type"] = "AboutPage"
        g.append(PERSON)
    if page.get("faq"):
        g.append({"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in page["faq"]]})
    return json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False, indent=1)


def head(title, desc, url, og_image, rel, ld, extra="", robots=""):
    return ('<!doctype html>\n<html lang="en-GB">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            '<title>{t}</title>\n<meta name="description" content="{d}">\n<link rel="canonical" href="{u}">\n'
            '<meta property="og:type" content="website">\n<meta property="og:site_name" content="{brand}">\n'
            '<meta property="og:title" content="{t}">\n<meta property="og:description" content="{d}">\n'
            '<meta property="og:url" content="{u}">\n<meta property="og:image" content="{img}">\n'
            '<meta property="og:locale" content="en_GB">\n<meta name="twitter:card" content="summary_large_image">\n'
            '<meta name="twitter:image" content="{img}">\n'
            '{robots}{fonts}\n<link rel="icon" href="{rel}favicon.ico" sizes="48x48">\n'
            '<link rel="icon" href="{rel}assets/favicon.svg" type="image/svg+xml">\n'
            '<link rel="apple-touch-icon" href="{rel}apple-touch-icon.png">\n'
            '<link rel="manifest" href="{rel}site.webmanifest">\n'
            '<link rel="stylesheet" href="{rel}assets/site.css">\n{extra}<script type="application/ld+json">\n{ld}\n</script>\n</head>\n').format(
                t=esc(title), d=esc(desc), u=url, brand=BRAND, img=og_image, fonts=FONTS, extra=extra, ld=ld, rel=rel, robots=robots)


def build_page(page, pages):
    rel = "../"
    url = BASE + page["slug"] + "/"
    check(page["slug"], page["title"], page["description"])
    body = ads_only(page["body"]).replace("{{REL}}", rel).replace("{{EMAIL}}", CONTACT)
    body = app_marks(body, page["slug"]).replace("{{APP}}", APP).replace("{{START}}", START)
    if hub(page):
        ghtml, count = guides_html(page, pages, rel)
        body = body.replace("{{GUIDES}}", ghtml).replace("{{GUIDE_COUNT}}", str(count))
    if page.get("faq"):
        body = body.replace("{{FAQ}}", faq_html(page["faq"]))
    if page.get("questions"):
        parts = json.load(open(os.path.join(HERE, "content", page["questions"]), encoding="utf-8"))
        qhtml, n = questions_html(parts, rel, page.get("open_parts"), page["slug"])
        body = body.replace("{{QUESTIONS}}", qhtml)
        page["question_count"] = n
    if page.get("kind") == "guide":
        body = byline(body, page, rel)
    top = guides_page(pages)
    mid = '<a href="{rel}{s}/">{n}</a> / '.format(rel=rel, s=top["slug"], n=esc(top["crumb"])) if page.get("kind") == "guide" and top else ""
    crumbs = ('<div class="crumbs gutter"><div class="wrap"><a href="{rel}">Home</a> / {mid}{c}</div></div>').format(rel=rel, mid=mid, c=esc(page["crumb"]))
    names = page.get("script") or []
    if isinstance(names, str):
        names = [names]
    script = "".join('<script src="{rel}assets/{s}" defer></script>\n'.format(rel=rel, s=n) for n in names)
    if landing(page):
        out_dir = os.path.join(SITE, page["slug"])
        os.makedirs(out_dir, exist_ok=True)
        open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8").write(landing_page(page, pages, body, url))
        return url
    doc = (head(page["title"], page["description"], url, BASE + "og/" + page["slug"] + ".png", rel, graph(page, url, pages),
                extra=page_css(page, rel),
                robots='<meta name="robots" content="noindex">\n' if step(page) else "")
           + ("<body data-tool=\"{}\">\n".format(page["slug"]) if page.get("kind") == "tool" else "<body>\n")
           + nav(rel, page["slug"], pages) + "\n" + crumbs + "\n<main>\n" + body.strip() + "\n</main>\n"
           + ("" if aside(page) else offer(rel, page["slug"], pages) + "\n") + footer(rel, pages) + "\n" + script + "</body>\n</html>\n")
    out_dir = os.path.join(SITE, page["slug"])
    os.makedirs(out_dir, exist_ok=True)
    open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8").write(doc)
    return url


def build_home(pages):
    """The home page is the product page: hero with the product screen, the three steps, the features,
    then every free tool one click away and the contact block. Its styles and script are home.css and home.js."""
    raw = open(os.path.join(HERE, "home.html"), encoding="utf-8").read()
    first, body = raw.split("\n", 1)
    meta = json.loads(first)
    check("home", meta["title"], meta["description"])
    all_pages = pages
    pages = [p for p in pages if listed(p)]  # the tools and the comparison; guides sit behind one link to the guides page
    cards = "\n    ".join(
        '<a href="{slug}/"><span class="tag">{tag}</span><b>{name}</b><span class="sub">{sub}</span><span class="go">Open</span></a>'.format(
            slug=p["slug"], tag=esc(p["tag"]), name=esc(p["og_title"]), sub=esc(p["card_sub"])) for p in pages)
    body = ads_only(body).replace("{{TOOLS}}", cards).replace("{{EMAIL}}", CONTACT)
    top = guides_page(all_pages)
    count = sum(1 for p in all_pages if p.get("kind") == "guide")
    body = body.replace("{{GUIDES_LINK}}", (
        '<a class="guides-link" href="{slug}/"><span class="tag">{n} guides</span><b>{name}</b>'
        '<span class="sub">{sub}</span><span class="go">See all guides</span></a>').format(
            slug=top["slug"], n=count, name=esc(top["og_title"]), sub=esc(top["card_sub"])) if top else "")
    body = body.replace("{{START_TOP}}", start_html("home", "hero", '<a class="btn btn-ghost" href="#how">See how it works</a>'))
    body = body.replace("{{START_END}}", start_html("home", "foot", note=TRIAL_NOTE))
    body = app_marks(body, "home").replace("{{APP}}", APP).replace("{{START}}", START)
    ld = json.dumps({"@context": "https://schema.org", "@graph": [
        ORG,
        {"@type": "WebSite", "@id": SITE_ID, "url": BASE, "name": BRAND, "publisher": {"@id": ORG_ID}, "inLanguage": "en-GB"},
        {"@type": "WebPage", "@id": BASE + "#page", "url": BASE, "name": meta["title"], "description": meta["description"],
         "isPartOf": {"@id": SITE_ID}, "inLanguage": "en-GB", "dateModified": TODAY},
        {"@type": "ItemList", "name": "Free tools", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": p["og_title"], "url": BASE + p["slug"] + "/"} for i, p in enumerate(pages)]}]},
        ensure_ascii=False, indent=1)
    doc = (head(meta["title"], meta["description"], BASE, BASE + "og/home.png", "", ld,
                extra='<link rel="stylesheet" href="assets/home.css">\n<link rel="stylesheet" href="assets/home-v5.css">\n')
           + "<body class=\"home v5\">\n" + nav("", None, all_pages, "home") + "\n<main>\n" + body.strip() + "\n</main>\n" + footer("", all_pages)
           + '\n<script src="assets/home.js" defer></script>\n</body>\n</html>\n')
    open(os.path.join(SITE, "index.html"), "w", encoding="utf-8").write(doc)
    return meta


def build_404(pages):
    links = "".join('<li><a href="/{slug}/">{name}</a></li>'.format(slug=p["slug"], name=esc(p["og_title"])) for p in pages if listed(p) or hub(p))
    ld = json.dumps({"@context": "https://schema.org", "@type": "WebPage", "name": "Page not found"})
    body = ('<section class="page-head gutter" style="padding-top:44px;"><div class="wrap">\n'
            '  <h1>That page is not here.</h1>\n  <p class="lede">It may have moved. These are the pages people usually want.</p>\n'
            '</div></section>\n<section class="prose gutter" style="border-top:0; padding-top:0;"><div class="wrap">\n'
            '  <ul><li><a href="/">Home</a></li>' + links + '</ul>\n</div></section>')
    doc = (head("Page not found | The Alignment Plan", "This page could not be found.", BASE + "404.html", BASE + "og/home.png", "/", ld,
                robots='<meta name="robots" content="noindex">\n')
           + "<body>\n" + nav("/", None, pages, "404") + "\n<main>\n" + body + "\n</main>\n" + footer("/", pages) + "\n</body>\n</html>\n")
    open(os.path.join(SITE, "404.html"), "w", encoding="utf-8").write(doc)


def main():
    pages = load_fragments()
    urls = [BASE]
    home = build_home(pages)
    build_404(pages)
    for p in pages:
        u = build_page(p, pages)
        if not step(p) and not landing(p):
            urls.append(u)
    for slug in REDIRECTS:
        os.makedirs(os.path.join(SITE, slug), exist_ok=True)
        open(os.path.join(SITE, slug, "index.html"), "w", encoding="utf-8").write(
            '<!doctype html>\n<html lang="en-GB">\n<head>\n<meta charset="utf-8">\n<title>{b}</title>\n'
            '<meta name="robots" content="noindex">\n<link rel="canonical" href="{u}">\n'
            '<meta http-equiv="refresh" content="0; url=/">\n</head>\n<body>\n<p><a href="/">Go to {b}</a></p>\n</body>\n</html>\n'.format(b=BRAND, u=BASE))
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    sm += ["  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>".format(u=u, d=TODAY) for u in urls]
    sm.append("</urlset>")
    open(os.path.join(SITE, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(sm) + "\n")
    open(os.path.join(SITE, "robots.txt"), "w", encoding="utf-8").write("User-agent: *\nAllow: /\n\nSitemap: " + BASE + "sitemap.xml\n")
    open(os.path.join(SITE, "CNAME"), "w", encoding="utf-8").write(DOMAIN + "\n")
    manifest = {"name": BRAND, "short_name": "Alignment Plan", "start_url": "/", "display": "browser",
                "background_color": "#f6f3ec", "theme_color": "#1c1f2a",
                "icons": [{"src": "/assets/icon-192.png", "sizes": "192x192", "type": "image/png"},
                          {"src": "/assets/icon-512.png", "sizes": "512x512", "type": "image/png"}]}
    open(os.path.join(SITE, "site.webmanifest"), "w", encoding="utf-8").write(json.dumps(manifest, indent=1) + "\n")
    # No .nojekyll file on purpose: GitHub Pages' default build leaves out folders that start
    # with an underscore, which keeps _build/ off the public site (the First Light site works the same way).
    nj = os.path.join(SITE, ".nojekyll")
    if os.path.exists(nj):
        os.remove(nj)
    # House rule: no em or en dashes anywhere in the published pages.
    for path in [os.path.join(SITE, "index.html")] + [os.path.join(SITE, p["slug"], "index.html") for p in pages]:
        text = open(path, encoding="utf-8").read()
        for ch, name in (("—", "em dash"), ("–", "en dash")):
            if ch in text:
                problems.append(os.path.relpath(path, SITE) + ": contains an " + name)
    for p in pages:
        words = len(re.sub(r"<[^>]+>", " ", p["body"]).split())
        print("built /{slug}/  title {t} chars, description {d} chars, about {w} words in the body{q}".format(
            slug=p["slug"], t=len(p["title"]), d=len(p["description"]), w=words,
            q=", {} questions".format(p["question_count"]) if p.get("question_count") else ""))
    print("built /  title {} chars, description {} chars".format(len(home["title"]), len(home["description"])))
    # No orphans: every page must be linked from the home page (a guide: from the guides page) and from at least one other page.
    home_html = open(os.path.join(SITE, "index.html"), encoding="utf-8").read()
    slugs = {p["slug"] for p in pages}
    for p in pages:
        if step(p) or landing(p):
            continue  # reached from an advert (or once from Kit), not from our own links
        for x in p.get("related", []):
            if x not in slugs:
                problems.append("/" + p["slug"] + "/ lists a related page that does not exist: " + x)
        if p.get("kind") == "guide" and guides_page(pages):
            top_html = open(os.path.join(SITE, guides_page(pages)["slug"], "index.html"), encoding="utf-8").read()
            if 'href="../' + p["slug"] + '/"' not in top_html:
                problems.append("the guides page does not link to /" + p["slug"] + "/")
        elif 'href="' + p["slug"] + '/"' not in home_html:
            problems.append("home does not link to /" + p["slug"] + "/")
        inbound = sum(1 for q in pages if q["slug"] != p["slug"] and
                      ("../" + p["slug"] + "/") in open(os.path.join(SITE, q["slug"], "index.html"), encoding="utf-8").read())
        if inbound == 0:
            problems.append("/" + p["slug"] + "/ has no link from another page")
    print("sitemap: {} addresses, base {}".format(len(urls), BASE))
    if problems:
        print("\nPROBLEMS:")
        for x in problems:
            print(" -", x)
        sys.exit(1)


if __name__ == "__main__":
    main()
