/* The Alignment Plan: Dry January 2027 tracker.
   A calendar of 31 days to tick, a count of the money saved, and four questions for the end of the month.
   Kept in this browser with localStorage. Nothing is sent anywhere. */
(function () {
  "use strict";
  var cal = document.getElementById("dry-cal");
  if (!cal) return;
  var KEY = "ap-dry-january-2027-v1";
  var YEAR = 2027, MONTH = 0, DAYS = 31;
  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var result = document.getElementById("result");
  var saved = document.getElementById("dry-saved");
  var printLine = document.getElementById("dry-print");
  var toast = document.getElementById("toast");
  var drinks = document.getElementById("d-drinks");
  var price = document.getElementById("d-price");
  var notes = Array.prototype.slice.call(document.querySelectorAll("[data-note]"));

  function fresh() { return { days: [], drinks: "", price: "", notes: {} }; }
  var state = null;
  try { state = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || typeof state !== "object") state = fresh();
  state.days = (Array.isArray(state.days) ? state.days : []).filter(function (d, i, a) { return d === Math.floor(d) && d >= 1 && d <= DAYS && a.indexOf(d) === i; });
  if (!state.notes || typeof state.notes !== "object") state.notes = {};
  function num(v, max) { var n = parseFloat(v); return isFinite(n) && n >= 0 && n <= max ? n : ""; }
  state.drinks = num(state.drinks, 300); state.price = num(state.price, 100);

  var timer;
  function save() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }, 300);
  }
  function say(msg) { toast.textContent = msg; window.clearTimeout(say.t); say.t = window.setTimeout(function () { toast.textContent = ""; }, 6000); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function pounds(n) { return "£" + Math.round(n); }

  var now = new Date();
  var start = new Date(YEAR, MONTH, 1), end = new Date(YEAR, MONTH, DAYS, 23, 59, 59);
  var today = now >= start && now <= end ? now.getDate() : 0;

  function longest() {
    var best = 0, run = 0, prev = -1;
    state.days.slice().sort(function (a, b) { return a - b; }).forEach(function (d) { run = d === prev + 1 ? run + 1 : 1; prev = d; if (run > best) best = run; });
    return best;
  }

  function renderCal() {
    cal.innerHTML = "";
    var lead = (new Date(YEAR, MONTH, 1).getDay() + 6) % 7; // the week starts on Monday
    for (var i = 0; i < lead; i++) cal.appendChild(el("span", "pad"));
    for (var d = 1; d <= DAYS; d++) (function (d) {
      var wd = new Date(YEAR, MONTH, d).getDay();
      var b = el("button", d === today ? "today" : "");
      b.type = "button";
      b.appendChild(el("span", "n", String(d)));
      b.appendChild(el("span", "mark", "Dry"));
      b.setAttribute("aria-pressed", String(state.days.indexOf(d) >= 0));
      b.setAttribute("aria-label", DAY_NAMES[wd] + " " + d + " January, alcohol-free");
      b.addEventListener("click", function () {
        var at = state.days.indexOf(d);
        if (at >= 0) state.days.splice(at, 1); else state.days.push(d);
        b.setAttribute("aria-pressed", String(at < 0));
        save(); renderResult();
      });
      cal.appendChild(b);
    })(d);
  }

  function renderResult() {
    var n = state.days.length, run = longest(), head, body;
    if (!n && now < start) {
      var left = Math.ceil((start - now) / 86400000);
      head = "Dry January starts on Friday 1 January.";
      body = left + (left === 1 ? " day" : " days") + " to go. Fill in your usual week below, so the money counter is ready.";
    } else if (!n) {
      head = "Tick each day you do not drink.";
      body = "Tap a day to mark it alcohol-free. Tap again to undo it.";
    } else if (n === DAYS) {
      head = "31 dry days. The whole month.";
      body = "Answer the four questions below while it is fresh.";
    } else {
      head = n + (n === 1 ? " dry day" : " dry days") + " of 31.";
      body = (run > 1 ? "Your longest run is " + run + " days in a row. " : "") + "A day with a drink does not end the month. Leave it empty and tick the next one.";
    }
    result.innerHTML = "";
    result.appendChild(el("b", "", head));
    result.appendChild(el("p", "", body));

    var per = state.drinks !== "" && state.price !== "" ? state.drinks / 7 * state.price : null, line;
    saved.innerHTML = "";
    if (per === null) { saved.appendChild(el("span", "note", "Fill in both boxes to see what the month saves you.")); line = ""; }
    else {
      saved.appendChild(el("b", "", pounds(per * n)));
      saved.appendChild(el("span", "", n ? " saved so far, roughly" : " saved so far"));
      saved.appendChild(el("span", "note", "A full dry month would save about " + pounds(per * DAYS) + ". This is an estimate from the two numbers you gave."));
      line = " About " + pounds(per * n) + " saved.";
    }
    printLine.textContent = n ? n + (n === 1 ? " dry day" : " dry days") + " of 31." + line : "";
  }

  drinks.value = state.drinks; price.value = state.price;
  drinks.addEventListener("input", function () { state.drinks = num(drinks.value, 300); save(); renderResult(); });
  price.addEventListener("input", function () { state.price = num(price.value, 100); save(); renderResult(); });
  notes.forEach(function (t) {
    var k = t.getAttribute("data-note");
    t.value = String(state.notes[k] || "").slice(0, 1500);
    t.addEventListener("input", function () { state.notes[k] = t.value; save(); });
  });

  var blank = false;
  document.getElementById("print").addEventListener("click", function () { window.print(); });
  document.getElementById("print-blank").addEventListener("click", function () { blank = true; document.body.classList.add("print-blank"); window.print(); });
  window.addEventListener("afterprint", function () { if (blank) { blank = false; document.body.classList.remove("print-blank"); } });

  document.getElementById("clear").addEventListener("click", function () {
    if (!window.confirm("Delete your ticks, numbers and answers from this browser? This cannot be undone.")) return;
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    state = fresh(); drinks.value = ""; price.value = ""; notes.forEach(function (t) { t.value = ""; });
    renderCal(); renderResult(); say("Cleared. A fresh month.");
  });

  renderCal(); renderResult();
})();
