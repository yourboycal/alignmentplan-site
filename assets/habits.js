/* The Alignment Plan: habit tracker.
   Up to eight habits, one month at a time, a box to tick for each day.
   Kept in this browser with localStorage. Nothing is sent anywhere. */
(function () {
  "use strict";
  var table = document.getElementById("habit-grid");
  if (!table) return;
  var KEY = "ap-habits-v1";
  var MAX = 8;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["S", "M", "T", "W", "T", "F", "S"];
  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var monthSel = document.getElementById("h-month");
  var list = document.getElementById("habit-list");
  var addBtn = document.getElementById("add-habit");
  var result = document.getElementById("result");
  var toast = document.getElementById("toast");
  var heading = document.getElementById("habit-title");
  var EXAMPLES = ["Walk for 20 minutes", "Read 10 pages", "In bed by 11pm"];
  var printing = false, blank = false;

  // The months on offer: December 2026 to December 2027. January 2027 is the one a new visitor starts on.
  var OPTIONS = ["2026-12"];
  for (var mi = 1; mi <= 12; mi++) OPTIONS.push("2027-" + ("0" + mi).slice(-2));
  var today = new Date();
  var todayKey = today.getFullYear() + "-" + ("0" + (today.getMonth() + 1)).slice(-2);
  function startMonth() { return OPTIONS.indexOf(todayKey) > 0 ? todayKey : "2027-01"; }

  function fresh() { return { month: startMonth(), next: 4, habits: [{ id: 1, name: "" }, { id: 2, name: "" }, { id: 3, name: "" }], ticks: {} }; }
  var state = null;
  try { state = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || typeof state !== "object" || !Array.isArray(state.habits)) state = fresh();
  if (OPTIONS.indexOf(state.month) < 0) state.month = startMonth();
  state.habits = state.habits.slice(0, MAX).map(function (h, i) { return { id: +(h && h.id) || i + 1, name: String((h && h.name) || "").slice(0, 40) }; });
  if (!state.habits.length) state.habits = fresh().habits;
  state.next = Math.max(+state.next || 1, 1 + Math.max.apply(null, state.habits.map(function (h) { return h.id; })));
  if (!state.ticks || typeof state.ticks !== "object") state.ticks = {};

  var timer;
  function save() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }, 300);
  }
  function say(msg) { toast.textContent = msg; window.clearTimeout(say.t); say.t = window.setTimeout(function () { toast.textContent = ""; }, 6000); }
  function ym() { var p = state.month.split("-"); return { y: +p[0], m: +p[1] - 1 }; }
  function daysIn() { var d = ym(); return new Date(d.y, d.m + 1, 0).getDate(); }
  function monthName() { var d = ym(); return MONTHS[d.m] + " " + d.y; }
  function named() { return state.habits.filter(function (h) { return h.name.trim(); }); }
  // The ticks for one habit in the month on screen: a list of day numbers.
  function ticks(id, make) {
    var m = state.ticks[state.month];
    if (!m) { if (!make) return []; m = state.ticks[state.month] = {}; }
    if (!m[id]) { if (!make) return []; m[id] = []; }
    return m[id];
  }
  function isToday(day) { return state.month === todayKey && day === today.getDate(); }
  // The longest run of days in a row.
  function longest(days) {
    var best = 0, run = 0, prev = -1;
    days.slice().sort(function (a, b) { return a - b; }).forEach(function (d) { run = d === prev + 1 ? run + 1 : 1; prev = d; if (run > best) best = run; });
    return best;
  }

  function cell(tag, text, cls) { var c = document.createElement(tag); if (text !== undefined) c.textContent = text; if (cls) c.className = cls; return c; }
  function renderGrid() {
    var n = daysIn(), d = ym(), rows = named(), ghost = !rows.length && !printing;
    if (printing && (blank || !rows.length)) {
      rows = rows.slice();
      while (rows.length < MAX) rows.push({ id: -100 - rows.length, name: "" });
    }
    heading.textContent = "Habit tracker: " + monthName();
    table.innerHTML = "";
    var thead = document.createElement("thead"), tr = document.createElement("tr");
    tr.appendChild(cell("th", "Habit", "h-name"));
    for (var day = 1; day <= n; day++) {
      var wd = new Date(d.y, d.m, day).getDay();
      var th = cell("th", undefined, (wd === 0 || wd === 6 ? "we" : "") + (isToday(day) ? " today" : ""));
      th.appendChild(cell("span", DAYS[wd], "wd")); th.appendChild(document.createTextNode(day));
      th.setAttribute("scope", "col");
      tr.appendChild(th);
    }
    tr.appendChild(cell("th", "Done", "h-sum"));
    thead.appendChild(tr); table.appendChild(thead);
    var tbody = document.createElement("tbody");
    (ghost ? EXAMPLES.map(function (x, i) { return { id: -1 - i, name: x }; }) : rows).forEach(function (h) {
      var row = document.createElement("tr"); if (ghost) row.className = "ghost";
      var name = cell("th", h.name, "h-name"); name.setAttribute("scope", "row"); row.appendChild(name);
      var mine = ghost || h.id < 0 || (printing && blank) ? [] : ticks(h.id);
      var sum = cell("td", ghost || printing ? "" : mine.length + "/" + n, "h-sum");
      for (var day = 1; day <= n; day++) (function (day) {
        var wd = new Date(d.y, d.m, day).getDay();
        var td = cell("td", undefined, (wd === 0 || wd === 6 ? "we" : "") + (isToday(day) ? " today" : ""));
        var b = document.createElement("button"); b.type = "button";
        var on = mine.indexOf(day) >= 0;
        b.setAttribute("aria-pressed", String(on));
        b.setAttribute("aria-label", h.name + ", " + DAY_NAMES[wd] + " " + day + " " + MONTHS[d.m]);
        b.addEventListener("click", function () {
          if (ghost) { var first = list.querySelector("input"); if (first) first.focus(); say("Name your first habit, then tick the days you do it."); return; }
          var arr = ticks(h.id, true), at = arr.indexOf(day);
          if (at >= 0) arr.splice(at, 1); else arr.push(day);
          b.setAttribute("aria-pressed", String(at < 0));
          sum.textContent = arr.length + "/" + n;
          save(); renderResult();
        });
        td.appendChild(b); row.appendChild(td);
      })(day);
      row.appendChild(sum); tbody.appendChild(row);
    });
    table.appendChild(tbody);
    renderResult();
    // On a narrow screen, bring today's column into view.
    var wrap = table.parentNode, now = table.querySelector("thead th.today");
    if (now && !printing && wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = Math.max(0, now.offsetLeft - wrap.clientWidth / 2);
  }

  function renderResult() {
    var rows = named(), n = daysIn(), head, body;
    var total = rows.reduce(function (s, h) { return s + ticks(h.id).length; }, 0);
    if (!rows.length) { head = "No habits yet."; body = "Name one to three habits to start with. Small ones you could do on your worst day are the ones that last."; }
    else if (!total) { head = rows.length + (rows.length === 1 ? " habit" : " habits") + " for " + monthName() + "."; body = "Tick a box each day you do it. A missed day is not a failed month. Tick the next one."; }
    else {
      var best = rows.map(function (h) { return { name: h.name.trim(), n: ticks(h.id).length, run: longest(ticks(h.id)) }; }).sort(function (a, b) { return b.n - a.n; })[0];
      head = total + (total === 1 ? " tick" : " ticks") + " in " + monthName() + ".";
      body = "Most kept: " + best.name + ", " + best.n + " of " + n + " days" + (best.run > 1 ? ", with " + best.run + " days in a row" : "") + ".";
    }
    result.innerHTML = "";
    var hb = document.createElement("b"); hb.textContent = head;
    var p = document.createElement("p"); p.textContent = body;
    result.appendChild(hb); result.appendChild(p);
  }

  function renderList() {
    list.innerHTML = "";
    state.habits.forEach(function (h, i) {
      var row = document.createElement("div"); row.className = "habit-row";
      var num = cell("span", String(i + 1));
      var inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 40; inp.value = h.name; inp.autocomplete = "off";
      inp.placeholder = EXAMPLES[i] || "Another habit"; inp.setAttribute("aria-label", "Habit " + (i + 1));
      var t;
      inp.addEventListener("input", function () { h.name = inp.value; save(); window.clearTimeout(t); t = window.setTimeout(renderGrid, 250); });
      var rm = document.createElement("button"); rm.type = "button"; rm.className = "habit-rm"; rm.textContent = "×";
      rm.setAttribute("aria-label", "Remove habit " + (i + 1));
      rm.addEventListener("click", function () {
        var has = Object.keys(state.ticks).some(function (m) { return (state.ticks[m][h.id] || []).length; });
        if (has && !window.confirm("Remove \"" + (h.name.trim() || "this habit") + "\" and its ticks in every month?")) return;
        state.habits.splice(i, 1);
        Object.keys(state.ticks).forEach(function (m) { delete state.ticks[m][h.id]; });
        if (!state.habits.length) state.habits.push({ id: state.next++, name: "" });
        save(); all();
      });
      row.appendChild(num); row.appendChild(inp); row.appendChild(rm); list.appendChild(row);
    });
    addBtn.disabled = state.habits.length >= MAX;
    addBtn.textContent = state.habits.length >= MAX ? "Eight is the most" : "Add a habit";
  }
  function all() { renderList(); renderGrid(); }

  OPTIONS.forEach(function (k) {
    var o = document.createElement("option"), p = k.split("-"); o.value = k; o.textContent = MONTHS[+p[1] - 1] + " " + p[0];
    monthSel.appendChild(o);
  });
  monthSel.value = state.month;
  monthSel.addEventListener("change", function () { state.month = monthSel.value; save(); renderGrid(); });
  addBtn.addEventListener("click", function () {
    if (state.habits.length >= MAX) return;
    state.habits.push({ id: state.next++, name: "" }); save(); renderList();
    var inputs = list.querySelectorAll("input"); inputs[inputs.length - 1].focus();
  });

  document.getElementById("print").addEventListener("click", function () { window.print(); });
  document.getElementById("print-blank").addEventListener("click", function () { blank = true; window.print(); });
  window.addEventListener("beforeprint", function () { printing = true; renderGrid(); });
  window.addEventListener("afterprint", function () { printing = false; blank = false; renderGrid(); });

  document.getElementById("clear").addEventListener("click", function () {
    if (!window.confirm("Delete your habits and every tick from this browser? This cannot be undone.")) return;
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    state = fresh(); monthSel.value = state.month; all(); say("Cleared. A fresh tracker.");
  });

  all();
})();
