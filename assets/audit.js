/* The Alignment Plan: life audit worksheet.
   The standard eight areas. Scores run from 0 to 10.
   For each area: a score, what is working, what is not, and one change.
   Kept in this browser with localStorage. Nothing is sent anywhere.
   If the wheel of life has been used on this device, the audit starts from its area names and scores.

   What is kept under ap-audit-v1:
     areas   the standard eight, in the shape the first version of this page saved
     seven   the same list for an older set of seven areas the page offered in late 2026
     set     "seven" or "eight": the set last on screen (written, no longer read on load)
   The page always opens on the eight. An audit typed under the older seven is kept and can still be
   looked at ("Show my older audit"). */
(function () {
  "use strict";
  var grid = document.getElementById("audit");
  if (!grid) return;
  var KEY = "ap-audit-v1";
  var SETS = {
    seven: ["How you live", "Health", "Progress", "People", "Safety", "Belonging", "The future"],
    eight: ["Career", "Money", "Health", "Family and friends", "Love", "Personal growth", "Fun", "Home"]
  };
  var HINTS = {
    seven: ["Your home, your comforts and what your money lets you do.", "Body and mind, as they are this month.",
      "What you are getting done. Work counts, and so does anything else you are building.", "Partner, family and the friends you would ring first.",
      "How safe and settled you feel, at home, at work and day to day.", "Feeling part of something: a neighbourhood, a team, a club, a group of friends.",
      "How secure the years ahead feel, looked at from here."],
    eight: ["Is your work worthwhile, and is it going where you want?", "Can you cover what you need, and do you feel in control?",
      "Body, sleep, energy and mood.", "Do you see the people who matter, and are things in good repair?",
      "Your partner, or how you feel about not having one.", "Are you still getting better at something?",
      "When did you last do something only because you enjoy it?", "Does the space around you help, or get in your way?"]
  };
  var COUNT = { 7: "seven", 8: "eight" };
  var result = document.getElementById("a-result");
  var status = document.getElementById("save-status");
  var note = document.getElementById("a-note");
  var olderBox = document.getElementById("a-older");
  var olderText = document.getElementById("a-older-text");
  var olderBtn = document.getElementById("a-older-btn");

  function clamp(v) { v = Math.round(+v); if (!(v >= 0)) v = 0; if (v > 10) v = 10; return v; }
  function isSet(s) { return s === "seven" || s === "eight"; }

  // The wheel of life keeps the standard eight in "labels" and "draft" and the seven under "seven".
  // Data from the first version of the wheel has only the eight, and no "set".
  var wheel = { set: null, seven: { labels: null, scores: null }, eight: { labels: null, scores: null } };
  function wheelPart(set, names, draft) {
    var n = SETS[set].length;
    if (Array.isArray(names) && names.length === n) wheel[set].labels = names.map(function (l, i) { return String(l || SETS[set][i]); });
    if (Array.isArray(draft) && draft.length === n) wheel[set].scores = draft.map(clamp);
  }
  try {
    var w = JSON.parse(window.localStorage.getItem("ap-wheel-v1"));
    if (w && typeof w === "object") {
      wheelPart("eight", w.labels, w.draft);
      if (w.seven && typeof w.seven === "object") wheelPart("seven", w.seven.labels, w.seven.draft);
      if (isSet(w.set)) wheel.set = w.set;
      else if (wheel.eight.labels) wheel.set = "eight";
    }
  } catch (e) {}

  function cleanAreas(list, n) {
    if (!Array.isArray(list) || list.length !== n) return null;
    return list.map(function (a) {
      a = a || {};
      return { s: isFinite(+a.s) && a.s !== null && a.s !== "" ? clamp(a.s) : 5, w: String(a.w || ""), n: String(a.n || ""), c: String(a.c || "") };
    });
  }
  var raw = null;
  try { raw = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) { raw = null; }
  if (!raw || typeof raw !== "object") raw = {};
  // null means nothing has been saved for that set yet.
  var areas = { seven: cleanAreas(raw.seven, 7), eight: cleanAreas(raw.areas, 8) };
  var touched = { seven: !!areas.seven, eight: !!areas.eight };
  var seeded = { seven: false, eight: false };
  var cleared = false;
  // The page always opens on the eight.
  var active = "eight";

  // A set with nothing saved starts from the wheel's scores for the same set, if there are any.
  function ensure(set) {
    if (areas[set]) return;
    var s = cleared ? null : wheel[set].scores;
    areas[set] = SETS[set].map(function (_, i) { return { s: s ? s[i] : 5, w: "", n: "", c: "" }; });
    seeded[set] = !!s;
  }
  function label(i) { return (wheel[active].labels || SETS[active])[i]; }

  var timer;
  function save() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      var ok = true;
      // Only sets you have typed in are kept, so an untouched set still follows the wheel next time.
      var out = { set: active, areas: touched.eight ? areas.eight : null, seven: touched.seven ? areas.seven : null };
      try { window.localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) { ok = false; }
      status.textContent = ok ? "Saved in this browser" : "Not saved: this browser is blocking storage";
    }, 400);
  }
  function changed() { touched[active] = true; save(); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fit(t) { t.style.height = "auto"; t.style.height = Math.max(64, t.scrollHeight + 2) + "px"; }

  function build() {
    ensure(active);
    if (note) note.hidden = !seeded[active];
    // An audit typed under the older seven areas is not lost. Say so, and offer a way to look at it as it was.
    if (olderBox) {
      olderBox.hidden = !(active === "seven" || touched.seven);
      olderText.textContent = active === "seven" ? "This is your older audit, with seven areas, as you wrote it." : "You have an older audit saved with a set of seven areas. It is kept as you wrote it.";
      olderBtn.textContent = active === "seven" ? "Back to the eight areas" : "Show my older audit";
    }
    grid.innerHTML = "";
    areas[active].forEach(function (a, i) {
      var card = el("div", "audit-card");
      card.appendChild(el("h3", null, label(i)));
      if (label(i) === SETS[active][i]) card.appendChild(el("p", "note", HINTS[active][i]));
      var row = el("div", "slider");
      var id = "a-score-" + i;
      var lab = el("label", null, "Score, 0 to 10"); lab.htmlFor = id;
      var out = el("output", null, String(a.s)); out.htmlFor = id;
      var range = document.createElement("input"); range.type = "range"; range.id = id; range.min = 0; range.max = 10; range.step = 1; range.value = a.s;
      range.addEventListener("input", function () { a.s = clamp(range.value); out.textContent = a.s; summarise(); changed(); });
      row.appendChild(lab); row.appendChild(out); row.appendChild(range); card.appendChild(row);
      [["w", "What is working", "The part you would keep"], ["n", "What is not", "The part you would change"]].forEach(function (f) {
        var fid = "a-" + f[0] + "-" + i;
        var l = el("label", "lbl", f[1]); l.htmlFor = fid;
        var t = document.createElement("textarea"); t.id = fid; t.rows = 2; t.maxLength = 400; t.value = a[f[0]]; t.placeholder = f[2];
        t.addEventListener("input", function () { a[f[0]] = t.value; fit(t); changed(); });
        card.appendChild(l); card.appendChild(t);
        window.setTimeout(function () { fit(t); }, 0);
      });
      var cid = "a-c-" + i;
      var cl = el("label", "lbl", "One change"); cl.htmlFor = cid;
      var c = document.createElement("input"); c.type = "text"; c.id = cid; c.maxLength = 90; c.value = a.c; c.placeholder = "Small enough to start this month"; c.autocomplete = "off";
      c.addEventListener("input", function () { a.c = c.value; summarise(); changed(); });
      card.appendChild(cl); card.appendChild(c);
      grid.appendChild(card);
    });
  }

  function summarise() {
    var list = areas[active], n = list.length;
    var order = list.map(function (a, i) { return { a: a, i: i }; }).sort(function (x, y) { return x.a.s - y.a.s || x.i - y.i; });
    var gap = order[n - 1].a.s - order[0].a.s;
    var written = list.filter(function (a) { return a.c.trim(); }).length;
    result.innerHTML = "";
    var box = el("div", "result");
    var head, body;
    if (gap === 0) {
      head = "Every area is at " + order[0].a.s + ".";
      body = "Move each score until it feels true for the last few months. An audit where everything scores the same has not started yet.";
    } else {
      head = "Start with " + label(order[0].i) + " (" + order[0].a.s + ") and " + label(order[1].i) + " (" + order[1].a.s + ").";
      body = "Your strongest area is " + label(order[n - 1].i) + " (" + order[n - 1].a.s + "). " +
        (written ? "You have written a change for " + written + " of " + n + " areas. " : "") +
        "Pick one change from your lowest areas and do that first. One change that happens beats " + COUNT[n] + " that do not.";
    }
    box.appendChild(el("b", null, head)); box.appendChild(el("p", null, body));
    result.appendChild(box);

    var bars = el("div", "bars");
    bars.setAttribute("role", "img");
    bars.setAttribute("aria-label", "Your scores. " + list.map(function (a, i) { return label(i) + " " + a.s; }).join(", ") + ".");
    list.forEach(function (a, i) {
      var r = el("div", "bar-row");
      r.appendChild(el("span", "name", label(i)));
      var track = el("span", "track"), fill = el("i", a.s <= 4 ? "low" : (a.s >= 8 ? "high" : ""));
      fill.style.width = (a.s * 10) + "%"; track.appendChild(fill); r.appendChild(track);
      r.appendChild(el("span", "num", String(a.s)));
      bars.appendChild(r);
    });
    result.appendChild(bars);

    if (gap > 0) {
      var top = el("div", "next-steps");
      top.appendChild(el("span", "lbl", "Your three to act on"));
      var ol = el("ol");
      order.slice(0, 3).forEach(function (o) {
        var li = el("li");
        li.appendChild(el("b", null, label(o.i) + " (" + o.a.s + "): "));
        li.appendChild(document.createTextNode(o.a.c.trim() || "no change written yet"));
        ol.appendChild(li);
      });
      top.appendChild(ol); result.appendChild(top);
    }
    nextStep(order, gap, written);
  }

  // The step into the app, under the result. It waits until the visitor has worked on this audit:
  // moved a score or typed here, or written at least one change on an earlier visit.
  function nextStep(order, gap, written) {
    var box = document.getElementById("a-next");
    if (!box) return;
    box.hidden = gap === 0 || !(written || touched[active]);
    if (box.hidden) return;
    var low = order[0], ties = order.filter(function (o) { return o.a.s === low.a.s; }).length;
    var lead = ties === 1 ? label(low.i) + " came out lowest."
      : ties === 2 ? label(low.i) + " and " + label(order[1].i) + " came out lowest."
      : "A few areas came out low.";
    document.getElementById("a-next-head").textContent = lead + " Turn one change into a plan for 2027.";
  }

  // Switching to the older audit and back keeps what you typed under each.
  if (olderBtn) olderBtn.addEventListener("click", function () {
    active = active === "seven" ? "eight" : "seven";
    build(); summarise(); save();
  });

  var blank = false;
  document.getElementById("print").addEventListener("click", function () {
    Array.prototype.forEach.call(grid.querySelectorAll("textarea"), fit);
    window.print();
  });
  document.getElementById("print-blank").addEventListener("click", function () { blank = true; document.body.classList.add("print-blank"); window.print(); });
  window.addEventListener("afterprint", function () { if (blank) { blank = false; document.body.classList.remove("print-blank"); } });
  document.getElementById("clear").addEventListener("click", function () {
    if (!window.confirm("Delete your audit from this browser? This cannot be undone.")) return;
    window.clearTimeout(timer);
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    areas = { seven: null, eight: null }; touched = { seven: false, eight: false }; seeded = { seven: false, eight: false }; cleared = true;
    build(); summarise(); status.textContent = "Audit deleted";
  });

  build(); summarise();
})();
