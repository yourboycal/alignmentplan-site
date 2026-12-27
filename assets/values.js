/* The Alignment Plan: personal values exercise.
   Four steps: choose every value that matters, keep ten, keep five, then score how fully you live each one.
   Kept in this browser with localStorage. Nothing is sent anywhere. */
(function () {
  "use strict";
  var stage = document.getElementById("values-step");
  if (!stage) return;
  var KEY = "ap-values-v1";
  var card = document.getElementById("values-card");
  var toast = document.getElementById("toast");
  var steps = Array.prototype.slice.call(document.querySelectorAll("#values-steps li"));

  // The list of values is the one written on the page, so the two cannot drift apart.
  var ALL = [], MEANING = {};
  Array.prototype.forEach.call(document.querySelectorAll("[data-v]"), function (b) {
    var name = b.textContent.trim();
    if (!name || MEANING[name] !== undefined) return;
    ALL.push(name);
    MEANING[name] = (b.parentNode.textContent || "").replace(name, "").replace(/^[\s.:,]+/, "").trim();
  });
  ALL.sort();

  function fresh() { return { step: 1, picked: [], ten: [], five: [], scores: {}, note: "" }; }
  function only(list, from) { return (Array.isArray(list) ? list : []).filter(function (v, i, a) { return from.indexOf(v) >= 0 && a.indexOf(v) === i; }); }
  var state = null;
  try { state = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || typeof state !== "object") state = fresh();
  state.picked = only(state.picked, ALL);
  state.ten = only(state.ten, state.picked).slice(0, 10);
  state.five = only(state.five, state.ten).slice(0, 5);
  if (!state.scores || typeof state.scores !== "object") state.scores = {};
  state.note = String(state.note || "").slice(0, 200);
  state.step = [1, 2, 3, 4].indexOf(state.step) < 0 ? 1 : state.step;
  if (state.step === 4 && state.five.length !== 5) state.step = 1;
  if (state.step === 3 && state.ten.length < 5) state.step = 1;
  if (state.step === 2 && state.picked.length < 5) state.step = 1;

  var timer;
  function save() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }, 300);
  }
  function say(msg) { toast.textContent = msg; window.clearTimeout(say.t); say.t = window.setTimeout(function () { toast.textContent = ""; }, 6000); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el("button", cls, text); b.type = "button"; b.addEventListener("click", fn); return b; }
  function score(v) { var n = state.scores[v]; return typeof n === "number" && n >= 0 && n <= 10 ? n : null; }

  // A set of chips to tap. `chosen` is the list being built, `max` the most it can hold.
  function chips(from, chosen, max, onChange) {
    var box = el("div", "val-chips");
    from.forEach(function (v) {
      var b = btn("", v, function () {
        var at = chosen.indexOf(v);
        if (at >= 0) chosen.splice(at, 1);
        else if (chosen.length >= max) { say("That is " + max + ". Take one out before you add another."); return; }
        else chosen.push(v);
        b.setAttribute("aria-pressed", String(at < 0));
        save(); onChange();
      });
      b.setAttribute("aria-pressed", String(chosen.indexOf(v) >= 0));
      if (MEANING[v]) b.title = MEANING[v];
      box.appendChild(b);
    });
    return box;
  }
  function go(n) {
    state.step = n; save(); render();
    var top = document.getElementById("values-top");
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView();
  }

  var TITLES = {
    1: ["Choose every value that matters to you", "Tap as many as you like. Do not think too hard: if a word pulls at you, take it. Each word is explained in the list further down the page."],
    2: ["Now keep ten", "This is where it starts to cost something. Ask which ones you would defend if somebody questioned them."],
    3: ["Now keep five", "The hard cut. When two feel alike, keep the one you would be most sorry to lose."],
    4: ["How fully are you living each one?", "0 is not at all. 10 is completely. Score the last month, not the person you hope to be."]
  };

  function render() {
    steps.forEach(function (li, i) { li.className = i + 1 === state.step ? "now" : i + 1 < state.step ? "done" : ""; });
    stage.innerHTML = "";
    var t = TITLES[state.step];
    stage.appendChild(el("h2", "val-h", t[0]));
    stage.appendChild(el("p", "note", t[1]));
    var count = el("p", "val-count"), nav = el("div", "actions"), next;
    function foot(back, label, ready, onNext, hint) {
      if (back) nav.appendChild(btn("btn btn-ghost", "Back", back));
      next = btn("btn btn-green", label, function () { if (ready()) onNext(); else say(hint()); });
      nav.appendChild(next);
    }
    if (state.step === 1) {
      var upd1 = function () { count.textContent = state.picked.length + " chosen"; };
      stage.appendChild(chips(ALL, state.picked, ALL.length, upd1)); upd1();
      foot(null, "Next: narrow them down", function () { return state.picked.length >= 5; }, function () {
        state.ten = only(state.ten, state.picked); state.five = only(state.five, state.ten);
        if (state.picked.length <= 5) { state.ten = state.picked.slice(); state.five = state.picked.slice(); go(4); }
        else if (state.picked.length <= 10) { state.ten = state.picked.slice(); go(3); }
        else go(2);
      }, function () { return "Choose at least five to carry on."; });
    } else if (state.step === 2) {
      var upd2 = function () { count.textContent = state.ten.length + " of 10 kept"; };
      stage.appendChild(chips(state.picked.slice().sort(), state.ten, 10, upd2)); upd2();
      foot(function () { go(1); }, "Next: choose five", function () { return state.ten.length === 10; }, function () { state.five = only(state.five, state.ten); go(3); },
        function () { return "Keep exactly ten. You have " + state.ten.length + "."; });
    } else if (state.step === 3) {
      var upd3 = function () { count.textContent = state.five.length + " of 5 kept"; };
      stage.appendChild(chips(state.ten.slice().sort(), state.five, 5, upd3)); upd3();
      foot(function () { go(state.picked.length > 10 ? 2 : 1); }, "Next: score them", function () { return state.five.length === 5; }, function () { go(4); },
        function () { return "Keep exactly five. You have " + state.five.length + "."; });
    } else {
      var list = el("div", "val-rates");
      state.five.forEach(function (v, i) {
        var row = el("div", "val-rate");
        var id = "val-r" + i, s = score(v);
        var lab = el("label", "", v); lab.htmlFor = id;
        var mean = el("span", "note", MEANING[v] || "");
        var rate = el("div", "rate" + (s === null ? " unset" : ""));
        var inp = el("input"); inp.type = "range"; inp.min = 0; inp.max = 10; inp.step = 1; inp.id = id; inp.value = s === null ? 5 : s;
        var out = el("output", "", s === null ? "Not scored" : String(s)); out.htmlFor = id;
        var set = function () { state.scores[v] = +inp.value; out.textContent = inp.value; rate.className = "rate"; save(); renderCard(); };
        inp.addEventListener("input", set); inp.addEventListener("click", function () { if (score(v) === null) set(); });
        rate.appendChild(inp); rate.appendChild(out);
        row.appendChild(lab); row.appendChild(mean); row.appendChild(rate); list.appendChild(row);
      });
      stage.appendChild(list);
      var f = el("div", "field"), nl = el("label", "lbl", "One thing I will do this week for the value I scored lowest"); nl.htmlFor = "val-note";
      var ni = el("input"); ni.type = "text"; ni.id = "val-note"; ni.maxLength = 200; ni.value = state.note; ni.autocomplete = "off";
      ni.placeholder = "Ring my sister on Sunday";
      ni.addEventListener("input", function () { state.note = ni.value; save(); renderCard(); });
      f.appendChild(nl); f.appendChild(ni); stage.appendChild(f);
      nav.appendChild(btn("btn btn-ghost", "Back", function () { go(state.picked.length > 5 ? 3 : 1); }));
      nav.appendChild(btn("btn btn-green", "Print or save as PDF", function () { window.print(); }));
    }
    if (state.step < 4) stage.appendChild(count);
    stage.appendChild(nav);
    renderCard();
  }

  // The card on the left: what you have so far. On step 4 it is the finished result.
  function renderCard() {
    card.innerHTML = "";
    var done = state.step === 4;
    var show = done || state.step === 3 && state.five.length ? state.five : state.step >= 2 && state.ten.length ? state.ten : state.picked;
    card.appendChild(el("span", "lbl", done ? "My five values" : state.step === 1 ? "Chosen so far" : "Kept so far"));
    if (!show.length) { card.appendChild(el("p", "val-empty", "Your values will collect here as you choose them.")); return; }
    if (!done) {
      var ul = el("ul", "val-kept");
      show.forEach(function (v) { ul.appendChild(el("li", "", v)); });
      card.appendChild(ul); return;
    }
    var rows = el("div", "val-bars"), low = null, scored = 0;
    state.five.forEach(function (v) {
      var s = score(v), row = el("div", "val-bar");
      row.appendChild(el("b", "", v));
      var track = el("span", "track"), fill = el("i");
      fill.style.width = (s === null ? 0 : s * 10) + "%"; if (s !== null && s <= 4) fill.className = "low"; if (s !== null && s >= 8) fill.className = "high";
      track.appendChild(fill); row.appendChild(track);
      row.appendChild(el("span", "num", s === null ? "" : String(s)));
      rows.appendChild(row);
      if (s !== null) { scored++; if (low === null || s < score(low)) low = v; }
    });
    card.appendChild(rows);
    var p = el("p", "val-read");
    if (scored < 5) p.textContent = "Score all five to see where the gap is.";
    else {
      var hi = state.five.slice().sort(function (a, b) { return score(b) - score(a); })[0];
      p.textContent = score(hi) === score(low)
        ? "You scored all five the same, at " + score(low) + " out of 10. Is that true, or is it the comfortable answer?"
        : "You live " + hi + " most fully, at " + score(hi) + " out of 10. The widest gap is " + low + ", at " + score(low) + ". That is the one to do something about.";
    }
    card.appendChild(p);
    if (state.note.trim()) { var n = el("p", "val-note"); n.appendChild(el("b", "", "This week: ")); n.appendChild(document.createTextNode(state.note.trim())); card.appendChild(n); }
    card.appendChild(el("p", "print-only val-credit", "Free personal values exercise at alignmentplan.com"));
  }

  document.getElementById("clear").addEventListener("click", function () {
    if (!window.confirm("Start the exercise again? Your choices and scores will be deleted from this browser.")) return;
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    state = fresh(); render(); say("Cleared. Start from the full list.");
  });

  render();
})();
