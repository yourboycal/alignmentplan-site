/* The Alignment Plan: SMART goal builder.
   Type a goal in plain words, answer one prompt per letter, and the page writes it up as one goal.
   Up to three goals, kept in this browser with localStorage. Nothing is sent anywhere. */
(function () {
  "use strict";
  var out = document.getElementById("smart-goal");
  if (!out) return;
  var KEY = "ap-smart-v1";
  var LETTERS = [
    { k: "s", name: "Specific", miss: "Say exactly what you will do." },
    { k: "m", name: "Measurable", miss: "Add a number, or a finish line you could tick." },
    { k: "a", name: "Achievable", miss: "Say what makes it possible for you." },
    { k: "r", name: "Relevant", miss: "Say why it matters to you." },
    { k: "t", name: "Time-bound", miss: "Pick a date." }
  ];
  // The examples are the ones written on the page, so the two cannot drift apart.
  var EXAMPLES = {};
  Array.prototype.forEach.call(document.querySelectorAll("[data-example]"), function (row) {
    var get = function (n) { var c = row.querySelector("[data-" + n + "]"); return c ? c.textContent.replace(/\s+/g, " ").trim() : ""; };
    EXAMPLES[row.getAttribute("data-example")] = { plain: get("plain"), s: get("s"), m: get("m"), a: get("a"), r: get("r"), t: row.getAttribute("data-date") || "" };
  });

  var fields = {
    plain: document.getElementById("g-plain"), s: document.getElementById("g-s"), m: document.getElementById("g-m"),
    a: document.getElementById("g-a"), r: document.getElementById("g-r"), t: document.getElementById("g-t")
  };
  var parts = document.getElementById("smart-parts");
  var result = document.getElementById("result");
  var toast = document.getElementById("toast");
  var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-goal]"));
  var exBtns = Array.prototype.slice.call(document.querySelectorAll("[data-fill]"));

  function blank() { return { plain: "", s: "", m: "", a: "", r: "", t: "" }; }
  function fresh() { return { at: 0, goals: [blank(), blank(), blank()] }; }
  var state = null;
  try { state = JSON.parse(window.localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || typeof state !== "object" || !Array.isArray(state.goals) || state.goals.length !== 3) state = fresh();
  state.at = [0, 1, 2].indexOf(state.at) < 0 ? 0 : state.at;
  state.goals = state.goals.map(function (g) {
    var b = blank(); Object.keys(b).forEach(function (k) { b[k] = String((g && g[k]) || "").slice(0, 300); }); return b;
  });

  var timer;
  function save() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }, 300);
  }
  function say(msg) { toast.textContent = msg; window.clearTimeout(say.t); say.t = window.setTimeout(function () { toast.textContent = ""; }, 6000); }
  function goal() { return state.goals[state.at]; }

  // Tidy an answer so it reads on inside a sentence: no full stop at the end, no repeated lead-in, a small first letter.
  function inside(text, drop) {
    var t = text.replace(/\s+/g, " ").trim().replace(/[.!\s]+$/, "");
    drop.forEach(function (re) { t = t.replace(re, ""); });
    t = t.trim();
    if (!t) return "";
    var first = t.split(" ")[0];
    if (!/^I('|$)/.test(first) && !/^[A-Z0-9]{2,}/.test(first)) t = t.charAt(0).toLowerCase() + t.slice(1);
    return t;
  }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function when(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? (+m[3]) + " " + MONTHS[+m[2] - 1] + " " + m[1] : "";
  }
  // The goal, written out. Each sentence is added only when its part has been answered.
  function sentences(g) {
    var lines = [];
    var what = inside(g.s || g.plain, [/^(i will|i'll|i want to|i am going to|i'm going to|to)\s+/i]);
    var date = when(g.t);
    if (what) lines.push((date ? "By " + date + ", I will " : "I will ") + what + ".");
    else if (date) lines.push("By " + date + ".");
    var m = inside(g.m, [/^(i will know (it is|it's) done when|i'll know when|when)\s+/i]);
    if (m) lines.push("I will know it is done when " + m + ".");
    var a = inside(g.a, [/^(it is achievable because|because|as|since)\s+/i]);
    if (a) lines.push("It is within reach because " + a + ".");
    var r = inside(g.r, [/^(it matters because|because|as|since)\s+/i]);
    if (r) lines.push("It matters to me because " + r + ".");
    return lines;
  }
  function has(g, k) { return !!(g[k] || "").trim(); }
  // A part is "done" when it is answered and passes one plain check.
  function weak(g, k) {
    if (!has(g, k)) return true;
    if (k === "s") return g.s.trim().split(/\s+/).length < 3;
    if (k === "m") return !/\d/.test(g.m) && g.m.trim().split(/\s+/).length < 4;
    return false;
  }

  function render() {
    var g = goal(), lines = sentences(g);
    out.innerHTML = "";
    if (!lines.length) {
      out.className = "smart-goal empty";
      out.textContent = "Your goal will be written here as you answer.";
    } else {
      out.className = "smart-goal";
      lines.forEach(function (l, i) { var p = document.createElement("p"); p.textContent = l; if (i) p.className = "more"; out.appendChild(p); });
    }
    parts.innerHTML = "";
    var done = 0, next = null;
    LETTERS.forEach(function (L) {
      var li = document.createElement("li"), ok = !weak(g, L.k);
      if (ok) { li.className = "done"; done++; } else if (!next) next = L;
      var badge = document.createElement("span"); badge.className = "ltr"; badge.textContent = L.name.charAt(0); badge.setAttribute("aria-hidden", "true");
      var body = document.createElement("div");
      var b = document.createElement("b"); b.textContent = L.name;
      var s = document.createElement("span"); s.className = "say";
      s.textContent = ok ? (L.k === "t" ? when(g.t) : g[L.k].trim()) : (has(g, L.k) ? L.miss : "Not written yet.");
      body.appendChild(b); body.appendChild(s); li.appendChild(badge); li.appendChild(body); parts.appendChild(li);
    });
    var head, text;
    if (!lines.length) { head = "Start with the goal in your own words."; text = "Then answer the five prompts. One line each is plenty."; }
    else if (done === 5) { head = "All five parts are written."; text = "Read it aloud once. If it still sounds like you, copy it or print it and put it where you will see it."; }
    else { head = done + " of 5 parts written."; text = "Next: " + next.name + ". " + next.miss; }
    result.innerHTML = "";
    var hb = document.createElement("b"); hb.textContent = head;
    var p = document.createElement("p"); p.textContent = text;
    result.appendChild(hb); result.appendChild(p);
    tabs.forEach(function (b, i) {
      b.setAttribute("aria-pressed", String(i === state.at));
      var filled = sentences(state.goals[i]).length;
      b.textContent = "Goal " + (i + 1) + (filled && i !== state.at ? " ·" : "");
    });
  }
  // The answer boxes grow with what is typed, so nothing is cut off on a phone.
  function fit(t) { if (t.tagName !== "TEXTAREA") return; t.style.height = "auto"; t.style.height = (t.scrollHeight + 2) + "px"; }
  function load() { var g = goal(); Object.keys(fields).forEach(function (k) { fields[k].value = g[k]; fit(fields[k]); }); render(); }

  Object.keys(fields).forEach(function (k) {
    var ev = k === "t" ? "change" : "input";
    fields[k].addEventListener(ev, function () { goal()[k] = fields[k].value; fit(fields[k]); save(); render(); });
    if (k === "t") fields[k].addEventListener("input", function () { goal()[k] = fields[k].value; save(); render(); });
  });
  tabs.forEach(function (b, i) { b.addEventListener("click", function () { state.at = i; save(); load(); }); });
  exBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var ex = EXAMPLES[b.getAttribute("data-fill")], g = goal();
      if (!ex) return;
      if (sentences(g).length && !window.confirm("Replace what you have written for this goal with the example?")) return;
      Object.keys(ex).forEach(function (k) { g[k] = ex[k]; });
      save(); load(); say("Example filled in. Change every line so it is yours.");
      fields.plain.focus();
    });
  });

  function text() { return sentences(goal()).join(" "); }
  document.getElementById("copy").addEventListener("click", function () {
    var t = text();
    if (!t) { say("Nothing to copy yet. Write the goal first."); return; }
    function ok() { say("Copied. Paste it wherever you keep your goals."); }
    function manual() {
      var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var done = false; try { done = document.execCommand("copy"); } catch (e) { done = false; }
      document.body.removeChild(ta);
      if (done) ok(); else say("Your browser would not copy it. Select the goal and copy it by hand.");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, manual); else manual();
  });
  document.getElementById("print").addEventListener("click", function () {
    if (!text()) { say("Write the goal first, then print it."); return; }
    window.print();
  });
  document.getElementById("clear").addEventListener("click", function () {
    if (!sentences(goal()).length) return;
    if (!window.confirm("Clear goal " + (state.at + 1) + "? This cannot be undone.")) return;
    state.goals[state.at] = blank(); save(); load(); say("Cleared.");
  });

  // The date box starts no earlier than today.
  var now = new Date();
  fields.t.min = now.getFullYear() + "-" + ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);
  load();
  window.addEventListener("resize", function () { Object.keys(fields).forEach(function (k) { fit(fields[k]); }); });
})();
