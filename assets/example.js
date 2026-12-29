/* The example year page: the 52 Friday dots and the life wheel. Example data, written by us. */
(function () {
// Maya's 52 Fridays: y yes, a a bit, n no, p pass week
const weeks = "yyyayyyyyayny nyyaayyyyyyna yyppyyayyyyyn yayynyyyayypp".replace(/ /g,"");
const el = document.getElementById("weeks"), t = {y:0,a:0,n:0,p:0};
[...weeks].slice(0,52).forEach(c => { const d = document.createElement("i"); d.className = "ex-wk ex-" + c; el.appendChild(d); t[c]++; });
for (const k in t) document.getElementById("t-" + k).textContent = t[k];
// Life wheel
const areas = ["Career","Money","Health","Family and friends","Love","Personal growth","Fun","Home"];
const dec = [4,5,5,8,7,5,6,6], now = [7,5,7,8,7,5,5,6];
const svg = document.getElementById("wheel"), cx = 200, cy = 180, R = 120, ns = "http://www.w3.org/2000/svg";
const pt = (i, v) => { const a = -Math.PI/2 + i*2*Math.PI/areas.length; return [cx + Math.cos(a)*R*v/10, cy + Math.sin(a)*R*v/10]; };
const add = (tag, attrs) => { const e = document.createElementNS(ns, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
[2.5,5,7.5,10].forEach(r => add("circle",{cx,cy,r:R*r/10,fill:"none",stroke:"rgba(245,240,231,.14)","stroke-width":1}));
areas.forEach((a,i) => { const [x,y] = pt(i,10); add("line",{x1:cx,y1:cy,x2:x,y2:y,stroke:"rgba(245,240,231,.14)","stroke-width":1});
  const [lx,ly] = pt(i,12.4); const t = add("text",{x:lx,y:ly+4,"text-anchor": Math.abs(lx-cx)<8?"middle":(lx>cx?"start":"end"),fill:"rgba(245,240,231,.7)","font-size":12.5,"font-family":"Instrument Sans"});
  let sp = -1; if (a.length > 12) for (let c = 0; c < a.length; c++) if (a[c] === " " && (sp < 0 || Math.abs(c - a.length/2) < Math.abs(sp - a.length/2))) sp = c; const lines = sp > 0 ? [a.slice(0,sp), a.slice(sp+1)] : [a];
  lines.forEach((line,k) => { const s = document.createElementNS(ns,"tspan"); s.setAttribute("x",lx); s.setAttribute("dy", k ? 14 : (lines.length > 1 ? -7 : 0)); s.textContent = line; t.appendChild(s); }); });
const poly = v => v.map((s,i) => pt(i,s).join(",")).join(" ");
add("polygon",{points:poly(dec),fill:"none",stroke:"rgba(245,240,231,.55)","stroke-width":1.5,"stroke-dasharray":"3 5"});
add("polygon",{points:poly(now),fill:"rgba(233,207,143,.14)",stroke:"#e9cf8f","stroke-width":1.5});
now.forEach((s,i) => { const [x,y] = pt(i,s); add("circle",{cx:x,cy:y,r:3.5,fill:"#0f221b",stroke:"#e9cf8f","stroke-width":1.5}); });
})();
