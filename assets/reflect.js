/* The Alignment Plan: reflection questions.
   Answers are kept in this browser with localStorage. Nothing is sent anywhere.
   Written answers are text boxes; the scored part uses 0 to 10 sliders, which count as answered once moved.
   A question that covers three months has a box for each month. The three are kept as one answer with a line
   per month ("January: ..."), the form the app reads when it brings answers into an account.
   The questions in "Where you've been" have a box for each label, kept the same way ("What filled your days: ...").
   Their answers are saved as w1 to w4. q1 to q45 are the questions that were here before and keep their numbers.
   The page may show only the first part with boxes (see "open_parts" in the page's settings). The count follows the boxes on the page. */
(function () {
  "use strict";
  // v2: the questions changed in November 2026. Answers to the earlier set stay under the old key, untouched.
  var KEY = "ap-reflect-v2";
  var fields = Array.prototype.slice.call(document.querySelectorAll("textarea[data-q], input[type=range][data-q]"));
  var groups = Array.prototype.slice.call(document.querySelectorAll(".q-months[data-q]"));
  if (!fields.length && !groups.length) return;
  // In page order, so the count and the printed page follow the questions.
  var counted = Array.prototype.slice.call(document.querySelectorAll("textarea[data-q], input[type=range][data-q], .q-months[data-q]"))
    .filter(function (f) { return !f.hasAttribute("data-extra"); });
  var count = document.getElementById("count");
  var bar = document.getElementById("bar");
  var status = document.getElementById("save-status");
  var answers = {};
  var canSave = true;

  try { answers = JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { answers = {}; }
  if (typeof answers !== "object" || Array.isArray(answers)) answers = {};

  function isRange(f) { return f.type === "range"; }
  function answered(f) {
    var v = answers[f.getAttribute("data-q")];
    return isRange(f) ? typeof v === "number" : (typeof v === "string" && v.trim().length > 0);
  }
  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(answers)); canSave = true; }
    catch (e) { canSave = false; }
    status.textContent = canSave ? "Saved in this browser" : "Not saved: this browser is blocking storage";
  }
  function progress() {
    var done = counted.filter(answered).length;
    count.textContent = done + " of " + counted.length + " answered";
    bar.style.width = (100 * done / counted.length).toFixed(1) + "%";
  }
  function boxes(g) { return Array.prototype.slice.call(g.querySelectorAll("textarea[data-month]")); }
  /* A month-by-month answer back into its boxes. An answer written before the boxes goes in the first one. */
  function split(text, names) {
    var out = names.map(function () { return ""; }), at = -1, any = false;
    if (typeof text !== "string" || !text.trim()) return out;
    text.split("\n").forEach(function (line) {
      // By the label the line starts with, the same as the app does (a month, or a box label such as "What filled your days").
      var k = -1, rest = "";
      names.forEach(function (name, i) { if (k === -1 && line.indexOf(name + ":") === 0) { k = i; rest = line.slice(name.length + 1).replace(/^ /, ""); } });
      if (k !== -1) { at = k; any = true; out[k] = out[k] ? out[k] + "\n" + rest : rest; }
      else if (at !== -1) out[at] += "\n" + line;
      else out[0] = out[0] ? out[0] + "\n" + line : line;
    });
    if (!any) out[0] = text;
    return out;
  }
  function join(g) {
    return boxes(g).map(function (b) {
      var t = b.value.replace(/\s+$/, "");
      return t.trim() ? b.getAttribute("data-month") + ": " + t.replace(/^\s+/, "") : "";
    }).filter(Boolean).join("\n");
  }
  function fit(f) { if (isRange(f)) return; f.style.height = "auto"; f.style.height = Math.max(f.hasAttribute("data-month") ? 56 : 76, f.scrollHeight + 2) + "px"; }
  function show(f) {
    if (!isRange(f)) return;
    var box = f.parentNode, out = box.querySelector("output"), v = answers[f.getAttribute("data-q")];
    var set = typeof v === "number";
    box.classList.toggle("unset", !set);
    out.textContent = set ? String(v) : "Not scored";
    if (set) f.value = v;
  }

  var timer;
  function later() { window.clearTimeout(timer); timer = window.setTimeout(save, 400); }
  fields.forEach(function (f) {
    var id = f.getAttribute("data-q");
    if (isRange(f)) {
      show(f);
      var set = function () { answers[id] = +f.value; show(f); progress(); later(); };
      f.addEventListener("input", set);
      // A first click or key press on the slider counts, even if it lands on the starting value.
      f.addEventListener("change", set);
    } else {
      if (typeof answers[id] === "string") f.value = answers[id];
      fit(f);
      f.addEventListener("input", function () { answers[id] = f.value; fit(f); progress(); later(); });
    }
  });
  groups.forEach(function (g) {
    var id = g.getAttribute("data-q"), bs = boxes(g);
    var had = split(answers[id], bs.map(function (b) { return b.getAttribute("data-month"); }));
    bs.forEach(function (b, n) {
      b.value = had[n]; fit(b);
      b.addEventListener("input", function () { answers[id] = join(g); fit(b); progress(); later(); });
    });
  });
  progress();

  // Only some parts can be answered on this page. Answers to the other parts, written here before that changed,
  // are still in this browser. Say so, and say where they can go.
  var kept = document.getElementById("kept-note");
  function laterAnswers() {
    var here = {};
    fields.concat(groups).forEach(function (f) { here[f.getAttribute("data-q")] = true; });
    return Object.keys(answers).filter(function (k) {
      var v = answers[k];
      return !here[k] && (typeof v === "number" || (typeof v === "string" && v.trim().length > 0));
    }).length;
  }
  if (kept) {
    var n = laterAnswers();
    if (n) {
      kept.textContent = "You answered " + n + " of the later questions on this page before. They are still saved in this browser, and the app can bring them into your account once you start the year.";
      kept.hidden = false;
    }
  }

  document.getElementById("print").addEventListener("click", function () { fields.forEach(fit); groups.forEach(function (g) { boxes(g).forEach(fit); }); window.print(); });
  document.getElementById("clear").addEventListener("click", function () {
    if (!window.confirm("Delete all your answers from this browser? This cannot be undone.")) return;
    answers = {};
    fields.forEach(function (f) { if (isRange(f)) { f.value = 5; show(f); } else { f.value = ""; fit(f); } });
    groups.forEach(function (g) { boxes(g).forEach(function (b) { b.value = ""; fit(b); }); });
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    if (kept) kept.hidden = true;
    progress(); status.textContent = "Answers deleted";
  });
})();
