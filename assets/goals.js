/* The Alignment Plan: yearly goals template.
   One main goal and up to two more. Each goal has a weekly action, a milestone for each quarter
   and a step for each month up to its finish. The main goal also has its best result, the obstacle
   and one if-then plan. The year is in pencil: one month is in ink and the later ones get rewritten.
   Everything is kept in this browser with localStorage. Nothing is sent anywhere. */
(function () {
  "use strict";
  var KEY = "ap-goals-v1";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var QUARTER_END = ["March", "June", "September", "December"];
  var NAME_HINT = ["Finally start the business", "Feel fit again", "Three months of savings"];
  var WEEKLY_HINT = ["Two mornings a week on the business", "Three runs a week", "Put money aside every Friday"];
  var grid = document.getElementById("goals-grid");
  if (!grid) return;
  var status = document.getElementById("save-status");
  var inkSel = document.getElementById("ink-month");

  function text(v, max) { return typeof v === "string" ? v.slice(0, max) : ""; }
  function month(v, fallback) { var n = Number(v); return n >= 0 && n <= 11 && n % 1 === 0 ? n : fallback; }
  function list(v, n, max) { var out = []; for (var i = 0; i < n; i++) out.push(text(Array.isArray(v) ? v[i] : "", max)); return out; }
  // The month to fix in ink when the visitor has not chosen one. A yearly plan is usually written in the last weeks
  // of the year for the year ahead, so from November onwards the ink starts on January. Otherwise it is next month.
  function nextMonth() { var m = new Date().getMonth(); return m >= 10 ? 0 : m + 1; }

  /* Makes a full, safe plan out of whatever was saved. The first version of this template saved
     { focus, goals: [{ name, by, steps }] }. Its goals and steps are kept as they are. Its focus
     becomes the main goal when the first goal is empty, and is kept to one side when it is not. */
  function load(raw) {
    var old = raw && typeof raw === "object" ? raw : {};
    var goals = Array.isArray(old.goals) ? old.goals : [];
    var s = { v: 2, goals: [], best: text(old.best, 160), obstacle: text(old.obstacle, 160),
      ifWhen: text(old.ifWhen, 90), ifThen: text(old.ifThen, 90), focus: "",
      ink: old.ink === null || old.ink === undefined ? null : month(old.ink, null) };
    for (var i = 0; i < 3; i++) {
      var g = goals[i] && typeof goals[i] === "object" ? goals[i] : {};
      s.goals.push({ name: text(g.name, 80), weekly: text(g.weekly, 80), by: month(g.by, 11), q: list(g.q, 4, 90), steps: list(g.steps, 12, 90) });
    }
    var focus = text(old.focus, 80).trim();
    if (focus && old.v !== 2) {
      if (!s.goals[0].name.trim()) s.goals[0].name = focus; else s.focus = focus;
    } else if (old.v === 2) s.focus = focus;
    return s;
  }

  var state;
  try { state = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) { state = null; }
  state = load(state);
  function ink() { return state.ink === null ? nextMonth() : state.ink; }

  var timer;
  function save() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      var ok = true;
      try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { ok = false; }
      if (status) status.textContent = ok ? "Saved in this browser" : "Not saved: this browser is blocking storage";
    }, 400);
  }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function input(value, max, hint, onType) {
    var inp = document.createElement("input"); inp.type = "text"; inp.value = value; inp.maxLength = max; inp.placeholder = hint;
    inp.addEventListener("input", function () { onType(inp.value); save(); });
    return inp;
  }
  // A label above a box. "area" gives a two-line box for answers that run on.
  function field(id, label, note, value, max, hint, onType, area) {
    var wrap = el("div", "field");
    var lab = el("label", "lbl", label); lab.htmlFor = id; wrap.appendChild(lab);
    var box;
    if (area) {
      box = document.createElement("textarea"); box.rows = 2; box.value = value; box.maxLength = max; box.placeholder = hint;
      box.addEventListener("input", function () { onType(box.value); save(); });
    } else box = input(value, max, hint, onType);
    box.id = id;
    if (note) { var n = el("p", "note", note); n.id = id + "-note"; box.setAttribute("aria-describedby", n.id); wrap.appendChild(n); }
    wrap.appendChild(box);
    return wrap;
  }
  // A short name on the left and a box on the right, the way the month steps are laid out.
  function line(name, value, hint, spoken, onType, cls) {
    var l = el("label", cls || null);
    l.appendChild(el("span", null, name));
    var inp = input(value, 90, hint, onType); inp.setAttribute("aria-label", spoken);
    l.appendChild(inp);
    return l;
  }

  function render() {
    var inkMonth = ink();
    grid.innerHTML = "";
    state.goals.forEach(function (g, gi) {
      var title = gi ? "Goal " + (gi + 1) : "Main goal";
      var card = el("div", "goal-card" + (gi ? "" : " main"));
      card.appendChild(el("span", "lbl", gi ? title + " (optional)" : title));

      var row = el("div", "row");
      var name = input(g.name, 80, NAME_HINT[gi], function (v) { g.name = v; });
      name.setAttribute("aria-label", title);
      var by = document.createElement("select"); by.setAttribute("aria-label", "Finish " + title.toLowerCase() + " by");
      LONG.forEach(function (m, mi) { var o = document.createElement("option"); o.value = mi; o.textContent = "by " + m; by.appendChild(o); });
      by.value = g.by;
      by.addEventListener("change", function () { g.by = +by.value; save(); render(); });
      row.appendChild(name); row.appendChild(by);
      card.appendChild(row);

      card.appendChild(field("g" + gi + "-weekly", "Weekly action", null, g.weekly, 80, WEEKLY_HINT[gi], function (v) { g.weekly = v; }));

      if (!gi) {
        card.appendChild(field("g-best", "Best result", null, state.best, 160, "The best thing about getting there, in one line", function (v) { state.best = v; }, true));
        card.appendChild(field("g-obstacle", "The obstacle", "What in you is most likely to get in the way?", state.obstacle, 160, "I am tired after work and I put it off", function (v) { state.obstacle = v; }, true));
        card.appendChild(el("span", "lbl", "Your plan for it"));
        var plan = el("div", "if-then");
        plan.appendChild(line("If", state.ifWhen, "I am too tired after work", "If: the obstacle", function (v) { state.ifWhen = v; }));
        plan.appendChild(line("then I will", state.ifThen, "do twenty minutes before dinner", "Then I will: what you will do", function (v) { state.ifThen = v; }));
        card.appendChild(plan);
      }

      card.appendChild(el("span", "lbl", "A milestone for each quarter"));
      var quarters = el("div", "steps-list by-quarter");
      for (var qi = 0; qi <= Math.floor(g.by / 3); qi++) {
        (function (qi) {
          quarters.appendChild(line("Q" + (qi + 1), g.q[qi], "By the end of " + (qi === Math.floor(g.by / 3) ? LONG[g.by] : QUARTER_END[qi]),
            title + ", milestone for quarter " + (qi + 1), function (v) { g.q[qi] = v; }));
        })(qi);
      }
      card.appendChild(quarters);

      card.appendChild(el("span", "lbl", "A step for each month"));
      card.appendChild(el("p", "note", inkMonth <= g.by ? LONG[inkMonth] + " is in ink. Later months are in pencil." : "Every month here is before " + LONG[inkMonth] + ", the month in ink."));
      var months = el("div", "steps-list by-month");
      for (var mi = 0; mi <= g.by; mi++) {
        (function (mi) {
          var kind = mi === inkMonth ? "ink" : (mi > inkMonth ? "pencil" : "");
          months.appendChild(line(MONTHS[mi], g.steps[mi], mi === g.by ? "Done" : (kind === "pencil" ? "A rough step" : "One step"),
            title + ", step for " + LONG[mi] + (kind ? ", in " + kind : ""), function (v) { g.steps[mi] = v; }, kind));
        })(mi);
      }
      card.appendChild(months);
      grid.appendChild(card);
    });
  }

  // Shown only to someone whose saved plan had both a focus and a first goal, so the focus is not lost.
  function oldFocus() {
    var had = document.getElementById("old-focus");
    if (had) had.remove();
    if (!state.focus) return;
    var p = el("p", "note no-print", "Your earlier focus was \"" + state.focus + "\". The template no longer has a focus line. Your first goal is now your main goal. ");
    p.id = "old-focus";
    var rm = el("button", "linkish", "Remove this note"); rm.type = "button";
    rm.addEventListener("click", function () { state.focus = ""; save(); p.remove(); });
    p.appendChild(rm);
    grid.parentNode.insertBefore(p, grid);
  }

  if (inkSel) {
    LONG.forEach(function (m, mi) { var o = document.createElement("option"); o.value = mi; o.textContent = m; inkSel.appendChild(o); });
    inkSel.value = ink();
    inkSel.addEventListener("change", function () { state.ink = month(inkSel.value, null); save(); render(); });
  }
  var printBtn = document.getElementById("print");
  if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
  var clearBtn = document.getElementById("clear");
  if (clearBtn) clearBtn.addEventListener("click", function () {
    if (!window.confirm("Delete your goals, your plan and your steps from this browser? This cannot be undone.")) return;
    window.clearTimeout(timer);
    state = load(null);
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    if (inkSel) inkSel.value = ink();
    oldFocus(); render();
    if (status) status.textContent = "Template cleared";
  });
  oldFocus();
  render();
})();
