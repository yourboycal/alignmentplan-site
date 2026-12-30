/* The Alignment Plan: interactive wheel of life.
   No account and no server. Scores are kept in this browser with localStorage.
   A wheel can also be shared as a link: the scores travel in the address.

   The wheel uses the standard eight areas. Scores run from 0 to 10.

   For a few weeks in late 2026 the page opened on a different set of seven areas. Months saved with
   those seven are kept and can still be looked at ("Show the older wheel"), and a link that carries
   seven scores still opens as the seven. Nobody is offered the seven any more.

   What is kept under ap-wheel-v1:
     labels, draft, entries   the standard eight, in exactly the shape the first version of this page saved
     set                      "seven" or "eight": the set last on screen (written, no longer read on load)
     seven                    { labels, draft, entries } for the older seven, left as it was
   audit.js and board.js read this key too, so keep the shape. */
(function () {
  "use strict";
  var KEY = "ap-wheel-v1";
  var SETS = {
    seven: ["How you live", "Health", "Progress", "People", "Safety", "Belonging", "The future"],
    eight: ["Career", "Money", "Health", "Family and friends", "Love", "Personal growth", "Fun", "Home"]
  };
  var NS = "http://www.w3.org/2000/svg";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  var svg = document.getElementById("wheel");
  if (!svg) return;
  var slidersBox = document.getElementById("sliders");
  var resultBox = document.getElementById("result");
  var toast = document.getElementById("toast");
  var compareSel = document.getElementById("compare");
  var savedBox = document.getElementById("saved");
  var compareRow = document.getElementById("compare-row");
  var savedOther = document.getElementById("saved-other");
  var editGrid = document.getElementById("edit-grid");
  var legendThen = document.getElementById("legend-then");
  var olderBtn = document.getElementById("older-set");

  function clamp(v) { v = Math.round(+v); if (!(v >= 0)) v = 0; if (v > 10) v = 10; return v; }
  function fives(n) { var a = []; for (var i = 0; i < n; i++) a.push(5); return a; }
  function other(set) { return set === "seven" ? "eight" : "seven"; }

  function cleanLabels(a, set) {
    var d = SETS[set];
    if (!Array.isArray(a) || a.length !== d.length) return d.slice();
    return d.map(function (name, i) {
      var v = typeof a[i] === "string" ? a[i].replace(/\s+/g, " ").trim() : "";
      return v || name;
    });
  }
  function cleanScores(a, n) {
    if (!Array.isArray(a) || a.length !== n) return null;
    return a.map(clamp);
  }
  function cleanEntries(a, n) {
    var out = [];
    if (!Array.isArray(a)) return out;
    a.forEach(function (e) {
      if (!e || typeof e !== "object" || typeof e.id !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(e.id)) return;
      var s = cleanScores(e.scores, n);
      if (s) out.push({ id: e.id, date: typeof e.date === "string" ? e.date : "", scores: s });
    });
    return out;
  }

  function load() {
    var raw = null;
    try { raw = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) { raw = null; }
    if (!raw || typeof raw !== "object") raw = {};
    var seven = raw.seven && typeof raw.seven === "object" ? raw.seven : {};
    var d = {
      seven: { labels: cleanLabels(seven.labels, "seven"), draft: cleanScores(seven.draft, 7), entries: cleanEntries(seven.entries, 7) },
      eight: { labels: cleanLabels(raw.labels, "eight"), draft: cleanScores(raw.draft, 8), entries: cleanEntries(raw.entries, 8) }
    };
    // The page always opens on the eight, whatever was on screen last time.
    return { data: d, set: "eight" };
  }

  // A link carries eight scores. An older link carries seven, and still opens as the seven.
  function readLink() {
    var m = /[#&]w=([0-9-]+)/.exec(window.location.hash || "");
    if (!m) return null;
    var parts = m[1].split("-");
    if (parts.length !== 7 && parts.length !== 8) return null;
    for (var i = 0; i < parts.length; i++) if (parts[i] === "") return null;
    return parts.map(clamp);
  }

  var loaded = load();
  var data = loaded.data;
  var active = loaded.set;
  var cur = {
    seven: data.seven.draft ? data.seven.draft.slice() : fives(7),
    eight: data.eight.draft ? data.eight.draft.slice() : fives(8)
  };
  // A wheel opened from a link is somebody's scores, not yet yours. It replaces your saved
  // draft only once you move a slider or press Save.
  var own = { seven: true, eight: true };
  var fromLink = readLink();
  if (fromLink) {
    active = fromLink.length === 7 ? "seven" : "eight";
    cur[active] = fromLink;
    own[active] = false;
  }
  var labels = data[active].labels;
  var now = cur[active];
  var compareId = null;
  var blank = false;

  function persist() {
    if (own[active]) data[active].draft = now.slice();
    var out = {
      labels: data.eight.labels, draft: data.eight.draft, entries: data.eight.entries,
      set: active,
      seven: { labels: data.seven.labels, draft: data.seven.draft, entries: data.seven.entries }
    };
    try { window.localStorage.setItem(KEY, JSON.stringify(out)); return true; } catch (e) { return false; }
  }
  function monthId(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2); }
  function monthName(id) { var p = id.split("-"); return MONTHS[+p[1] - 1] + " " + p[0]; }
  function say(msg) { toast.textContent = msg; window.clearTimeout(say.t); say.t = window.setTimeout(function () { toast.textContent = ""; }, 4000); }

  function el(name, attrs, text) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }

  // Split a long area name over two lines so the labels stay large on a phone.
  function wrap(name) {
    if (name.length <= 12 || name.indexOf(" ") < 0) return [name];
    var mid = name.length / 2, best = -1;
    for (var i = 0; i < name.length; i++) if (name.charAt(i) === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    return [name.slice(0, best), name.slice(best + 1)];
  }

  function draw() {
    var cx = 220, cy = 200, R = 112, font = 16, lh = 18;
    var n = labels.length; // eight spokes (seven when an older wheel is on screen)
    svg.setAttribute("viewBox", "0 0 440 400");
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    function pt(i, v) {
      var a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      var r = (v / 10) * R;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }
    function poly(vals) { return vals.map(function (v, i) { return pt(i, v).map(function (x) { return x.toFixed(1); }).join(","); }).join(" "); }
    for (var ring = 2; ring <= 10; ring += 2) {
      svg.appendChild(el("circle", { cx: cx, cy: cy, r: (ring / 10) * R, fill: "none", stroke: "#5d6170", "stroke-opacity": 0.25, "stroke-width": 1 }));
    }
    [5, 10].forEach(function (v) {
      svg.appendChild(el("text", { x: cx + 4, y: cy - (v / 10) * R + 13, fill: "#5d6170", "font-size": 11, "font-family": "Instrument Sans, Arial, sans-serif" }, String(v)));
    });
    labels.forEach(function (name, i) {
      var p = pt(i, 10);
      svg.appendChild(el("line", { x1: cx, y1: cy, x2: p[0], y2: p[1], stroke: "#5d6170", "stroke-opacity": 0.35, "stroke-width": 1 }));
      var lp = pt(i, 11.1);
      var middle = Math.abs(lp[0] - cx) < 10;
      var anchor = middle ? "middle" : (lp[0] < cx ? "end" : "start");
      var lines = wrap(name);
      var y;
      if (middle && lp[1] < cy) y = lp[1] - 4 - (lines.length - 1) * lh;      // top: stack upwards
      else if (middle) y = lp[1] + font;                                       // bottom: stack downwards
      else y = lp[1] + font * 0.35 - (lines.length - 1) * lh / 2;              // sides: centre on the spoke
      var t = el("text", { x: lp[0].toFixed(1), y: y.toFixed(1), "text-anchor": anchor, fill: "#1c1f2a", "font-size": font, "font-family": "Instrument Sans, Arial, sans-serif", "font-weight": 600 });
      lines.forEach(function (line, k) { t.appendChild(el("tspan", { x: lp[0].toFixed(1), dy: k ? lh : 0 }, line)); });
      svg.appendChild(t);
      // A long custom name is shrunk to fit inside the picture instead of being cut off.
      try {
        var box = t.getBBox();
        var room = anchor === "start" ? 436 - lp[0] : (anchor === "end" ? lp[0] - 4 : 2 * Math.min(lp[0] - 4, 436 - lp[0]));
        if (box.width > room && box.width > 0) t.setAttribute("font-size", Math.max(8, Math.floor(font * room / box.width * 10) / 10));
      } catch (e) {}
    });
    if (blank) { svg.setAttribute("aria-label", "A blank wheel of life with " + n + " areas: " + labels.join(", ") + "."); return; }
    var cmp = entryById(compareId);
    if (cmp) svg.appendChild(el("polygon", { points: poly(cmp.scores), fill: "#2c3766", "fill-opacity": 0.16, stroke: "#2c3766", "stroke-width": 1.5 }));
    svg.appendChild(el("polygon", { points: poly(now), fill: "#2f5a45", "fill-opacity": 0.28, stroke: "#2f5a45", "stroke-width": 2.5 }));
    now.forEach(function (v, i) { var p = pt(i, v); svg.appendChild(el("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 4.5, fill: "#2f5a45" })); });
    svg.setAttribute("aria-label", "Your wheel of life. " + labels.map(function (l, i) { return l + " " + now[i]; }).join(", ") + ".");
  }

  // Saved months belong to one set of areas. Only the months for the set on screen are offered.
  function entryById(id) {
    var entries = data[active].entries;
    for (var i = 0; i < entries.length; i++) if (entries[i].id === id) return entries[i];
    return null;
  }
  // The most recent month before this one, if there is one.
  function latestEarlier() {
    var thisMonth = monthId(new Date());
    var earlier = data[active].entries.filter(function (e) { return e.id < thisMonth; }).sort(function (a, b) { return a.id < b.id ? 1 : -1; });
    return earlier.length ? earlier[0].id : null;
  }

  function buildSliders() {
    slidersBox.innerHTML = "";
    labels.forEach(function (name, i) {
      var row = document.createElement("div"); row.className = "slider";
      var id = "area-" + i;
      var label = document.createElement("label"); label.htmlFor = id; label.textContent = name;
      var out = document.createElement("output"); out.id = id + "-out"; out.htmlFor = id; out.textContent = now[i];
      var input = document.createElement("input");
      input.type = "range"; input.id = id; input.min = 0; input.max = 10; input.step = 1; input.value = now[i];
      input.addEventListener("input", function () {
        now[i] = clamp(input.value); out.textContent = now[i];
        own[active] = true;
        draw(); summarise(); persist();
      });
      row.appendChild(label); row.appendChild(out); row.appendChild(input);
      slidersBox.appendChild(row);
    });
  }

  function summarise() {
    var n = now.length;
    var order = now.map(function (v, i) { return { v: v, i: i }; }).sort(function (a, b) { return a.v - b.v || a.i - b.i; });
    var low = order[0], low2 = order[1], high = order[n - 1];
    var gap = high.v - low.v;
    var head, body;
    if (gap === 0) {
      head = "An even wheel at " + low.v + ".";
      body = "Every area has the same score. Move each slider until it feels true for this month, not for a good week.";
    } else {
      head = "Lowest: " + labels[low.i] + " (" + low.v + ") and " + labels[low2.i] + " (" + low2.v + ").";
      body = "Your highest is " + labels[high.i] + " (" + high.v + "), so the gap between your highest and lowest area is " + gap + (gap === 1 ? " point. " : " points. ") +
        (gap >= 5 ? "That is a lopsided wheel. One low area is usually pulling on the others." : "That is a fairly even wheel.") +
        " Pick one low area to work on this month, not all of them.";
    }
    var cmp = entryById(compareId);
    if (cmp) {
      var ups = [], downs = [];
      now.forEach(function (v, i) { var d = v - cmp.scores[i]; if (d > 0) ups.push(labels[i] + " +" + d); if (d < 0) downs.push(labels[i] + " " + d); });
      body += " Since " + monthName(cmp.id) + ": " + (ups.length ? "up in " + ups.join(", ") : "nothing is up") + "; " + (downs.length ? "down in " + downs.join(", ") : "nothing is down") + ".";
    }
    resultBox.innerHTML = "";
    var b = document.createElement("b"); b.textContent = head;
    var p = document.createElement("p"); p.textContent = body;
    resultBox.appendChild(b); resultBox.appendChild(p);
    nextStep(low, low2, order, gap);
  }

  // The step into the app, under the result. It waits for a wheel the visitor has scored: not the even
  // wheel the page opens on, and not somebody else's wheel opened from a link.
  function nextStep(low, low2, order, gap) {
    var box = document.getElementById("wheel-next");
    if (!box) return;
    box.hidden = gap === 0 || !own[active];
    if (box.hidden) return;
    var ties = order.filter(function (o) { return o.v === low.v; }).length;
    var lead = ties === 1 ? labels[low.i] + " came out lowest."
      : ties === 2 ? labels[low.i] + " and " + labels[low2.i] + " came out lowest."
      : "A few areas came out low.";
    document.getElementById("wheel-next-head").textContent = lead + " Turn that into a plan for 2027.";
  }

  function refreshSaved() {
    var entries = data[active].entries;
    var older = data.seven.entries.length;
    var thisMonth = monthId(new Date());
    entries.sort(function (a, b) { return a.id < b.id ? 1 : -1; });
    compareSel.innerHTML = "";
    var none = document.createElement("option"); none.value = ""; none.textContent = "Nothing";
    compareSel.appendChild(none);
    entries.forEach(function (e) {
      var o = document.createElement("option"); o.value = e.id; o.textContent = monthName(e.id) + (e.id === thisMonth ? " (saved this month)" : "");
      compareSel.appendChild(o);
    });
    if (compareId && !entryById(compareId)) compareId = null;
    compareSel.value = compareId || "";
    savedBox.hidden = entries.length + older === 0 && active === "eight";
    if (compareRow) compareRow.hidden = entries.length === 0;
    // Months saved with the older seven areas are not lost. Say so, and offer a way to look at them as they were.
    if (savedOther) {
      var msg = "";
      if (active === "seven") msg = "This is an older wheel with seven areas. " + (older ? "Your saved months are shown as you scored them." : "It is shown as it was scored.");
      else if (older) msg = "You have " + older + (older === 1 ? " month" : " months") + " saved with an older set of seven areas. " + (older === 1 ? "It is" : "They are") + " kept as you scored " + (older === 1 ? "it" : "them") + ".";
      savedOther.hidden = !msg;
      savedOther.textContent = msg;
    }
    if (olderBtn) {
      olderBtn.hidden = !(active === "seven" || older > 0);
      olderBtn.textContent = active === "seven" ? "Back to the eight areas" : "Show the older wheel";
    }
    legendThen.hidden = !compareId;
    if (compareId) legendThen.textContent = monthName(compareId);
  }

  function renderAll() { buildSliders(); buildEdit(); refreshSaved(); draw(); summarise(); }

  function setActive(set) {
    if (set === active || !SETS[set]) return;
    active = set;
    labels = data[active].labels;
    now = cur[active];
    compareId = latestEarlier();
    persist();
    renderAll();
  }
  if (olderBtn) olderBtn.addEventListener("click", function () { setActive(other(active)); });

  document.getElementById("save").addEventListener("click", function () {
    var id = monthId(new Date());
    var existing = entryById(id);
    own[active] = true;
    if (existing) { existing.scores = now.slice(); existing.date = new Date().toISOString(); }
    else data[active].entries.push({ id: id, date: new Date().toISOString(), scores: now.slice() });
    var ok = persist();
    refreshSaved();
    say(ok ? (existing ? "Updated your wheel for " + monthName(id) + "." : "Saved for " + monthName(id) + ". Come back next month and score again.") : "Your browser would not save it. Private windows often block this. Copy the link instead.");
  });

  compareSel.addEventListener("change", function () {
    compareId = compareSel.value || null;
    refreshSaved(); draw(); summarise();
  });

  document.getElementById("forget").addEventListener("click", function () {
    if (!window.confirm("Delete every saved month from this browser? This cannot be undone.")) return;
    data.seven.entries = []; data.eight.entries = []; compareId = null; persist(); refreshSaved(); draw(); summarise(); say("Saved months deleted.");
  });

  document.getElementById("copy").addEventListener("click", function () {
    var url = window.location.href.split("#")[0] + "#w=" + now.join("-");
    var done = function () { say("Link copied. It opens this exact wheel."); };
    var fallback = function () { window.prompt("Copy this link:", url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback); else fallback();
  });

  document.getElementById("print").addEventListener("click", function () { window.print(); });
  document.getElementById("print-blank").addEventListener("click", function () {
    blank = true; document.body.classList.add("print-blank"); draw();
    window.print();
  });
  window.addEventListener("afterprint", function () {
    if (!blank) return;
    blank = false; document.body.classList.remove("print-blank"); draw();
  });

  function buildEdit() {
    editGrid.innerHTML = "";
    labels.forEach(function (name, i) {
      var input = document.createElement("input");
      input.type = "text"; input.value = name; input.maxLength = 18; input.setAttribute("aria-label", "Name of area " + (i + 1));
      input.addEventListener("change", function () {
        var v = input.value.replace(/\s+/g, " ").trim();
        labels[i] = v || SETS[active][i]; input.value = labels[i];
        persist(); buildSliders(); draw(); summarise();
      });
      editGrid.appendChild(input);
    });
  }
  // Puts back the original names for the set on screen. The other set is left alone.
  document.getElementById("reset-areas").addEventListener("click", function () {
    data[active].labels = SETS[active].slice(); labels = data[active].labels;
    persist(); buildEdit(); buildSliders(); draw(); summarise();
  });

  compareId = latestEarlier();
  renderAll();
})();
