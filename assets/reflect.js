/* The Alignment Plan: reflection questions.
   Answers are kept in this browser with localStorage. Nothing is sent anywhere.
   Written answers are text boxes; the scored part uses 0 to 10 sliders, which count as answered once moved. */
(function () {
  "use strict";
  // v2: the questions changed in November 2026 (six parts). Answers to the earlier set stay under the old key, untouched.
  var KEY = "ap-reflect-v2";
  var fields = Array.prototype.slice.call(document.querySelectorAll("textarea[data-q], input[type=range][data-q]"));
  if (!fields.length) return;
  var counted = fields.filter(function (f) { return !f.hasAttribute("data-extra"); });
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
  function fit(f) { if (isRange(f)) return; f.style.height = "auto"; f.style.height = Math.max(76, f.scrollHeight + 2) + "px"; }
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
  progress();

  document.getElementById("print").addEventListener("click", function () { fields.forEach(fit); window.print(); });
  document.getElementById("clear").addEventListener("click", function () {
    if (!window.confirm("Delete all your answers from this browser? This cannot be undone.")) return;
    answers = {};
    fields.forEach(function (f) { if (isRange(f)) { f.value = 5; show(f); } else { f.value = ""; fit(f); } });
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    progress(); status.textContent = "Answers deleted";
  });
})();
