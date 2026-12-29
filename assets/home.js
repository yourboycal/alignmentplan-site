/* Home page: draws the life wheels in the product screens and wires the sliders under the big one.
   Eight areas, scored 0 to 10. They are the standard eight the method uses (see method/alignment-method.md). */
(function () {
  var areas = ["Career", "Money", "Health", "Family and friends", "Love", "Personal growth", "Fun", "Home"];
  var DEC = [5, 5, 4, 7, 6, 5, 6, 6];
  var NOW = [6, 5, 6, 7, 6, 6, 7, 6];
  var now = NOW;
  var NS = "http://www.w3.org/2000/svg";

  function el(name, attrs, text) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    return e;
  }

  /* Colours and line weights come from home.css (the wh- classes), so the wheel follows whichever screen it sits in. */
  function drawWheel(svg, cx, cy, R, fontSize, labelR, nowVals, thenVals) {
    var now = nowVals || NOW, dec = thenVals || DEC;
    function pt(i, v) {
      var a = -Math.PI / 2 + (i / areas.length) * Math.PI * 2;
      var r = (v / 10) * R;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }
    function poly(vals) { return vals.map(function (v, i) { return pt(i, v).join(","); }).join(" "); }
    for (var ring = 2; ring <= 10; ring += 2) svg.appendChild(el("circle", { cx: cx, cy: cy, r: (ring / 10) * R, "class": "wh-ring" }));
    areas.forEach(function (name, i) {
      var p = pt(i, 10);
      svg.appendChild(el("line", { x1: cx, y1: cy, x2: p[0], y2: p[1], "class": "wh-spoke" }));
      if (!fontSize) return;
      var lp = pt(i, labelR);
      var anchor = Math.abs(lp[0] - cx) < 10 ? "middle" : (lp[0] < cx ? "end" : "start");
      /* A long name goes on two lines so it stays inside the picture. */
      var lines = [name], sp = name.length > 12 ? name.lastIndexOf(" ") : -1;
      if (sp > 0) { var mid = name.length / 2, best = -1; for (var c = 0; c < name.length; c++) if (name.charAt(c) === " " && (best < 0 || Math.abs(c - mid) < Math.abs(best - mid))) best = c; lines = [name.slice(0, best), name.slice(best + 1)]; }
      var lh = fontSize * 1.12;
      var t = el("text", { x: lp[0], y: lp[1] + fontSize * 0.35 - (lines.length - 1) * lh / 2, "text-anchor": anchor, "font-size": fontSize, "class": "wh-label" });
      lines.forEach(function (line, k) { t.appendChild(el("tspan", { x: lp[0], dy: k ? lh : 0 }, line)); });
      svg.appendChild(t);
    });
    svg.appendChild(el("polygon", { points: poly(dec), "class": "wh-dec" }));
    var nowPoly = el("polygon", { points: poly(now), "class": "wh-now" });
    svg.appendChild(nowPoly);
    var dots = now.map(function (v, i) { var p = pt(i, v); var d = el("circle", { cx: p[0], cy: p[1], r: Math.max(2.4, R * 0.024), "class": "wh-dot" }); svg.appendChild(d); return d; });
    return { update: function () { nowPoly.setAttribute("points", poly(now)); dots.forEach(function (d, i) { var p = pt(i, now[i]); d.setAttribute("cx", p[0]); d.setAttribute("cy", p[1]); }); } };
  }

  var wheels = [];
  /* A small wheel can carry its own figures in data-now and data-then; those ones do not follow the sliders. */
  function nums(s) { return s ? s.split(",").map(Number) : null; }
  document.querySelectorAll("svg.wheel-static").forEach(function (s) {
    var own = nums(s.getAttribute("data-now"));
    var w = drawWheel(s, 120, 120, 108, 0, 0, own, nums(s.getAttribute("data-then")));
    if (!own) wheels.push(w);
  });
  var big = document.getElementById("home-wheel");
  if (big) wheels.push(drawWheel(big, 300, 222, 140, 17, 11.7));

  var box = document.getElementById("home-dials");
  if (!box) return;
  areas.forEach(function (name, i) {
    var row = document.createElement("div"); row.className = "dial";
    var id = "area-" + i;
    row.innerHTML = '<label for="' + id + '">' + name + '</label><output id="' + id + '-out" for="' + id + '">' + now[i] + '</output>' +
      '<input id="' + id + '" type="range" min="0" max="10" step="1" value="' + now[i] + '">';
    box.appendChild(row);
    var input = row.querySelector("input"), out = row.querySelector("output");
    input.addEventListener("input", function () {
      now[i] = +input.value; out.textContent = input.value;
      wheels.forEach(function (w) { w.update(); });
    });
  });
})();
