/* The Alignment Plan: one small script on every page.

   1. Advert labels. If the address this page was opened with carries utm_ labels or Meta's click ID (fbclid),
      they are added to every link into the app, so the app can record which advert a person came from.
      They replace the labels those links carry already (which page of this site, and which button).
      Nothing is stored in the browser for this.

   2. Cookie choice and the Meta pixel. Only when the page was built with a pixel ID (data-pixel on this
      script's tag). Nothing from Meta loads until the visitor says yes. The choice is kept in one cookie of
      our own, ap_consent = yes or no, shared with app.alignmentplan.com, for six months.
      "Cookie settings" in the footer opens the panel again. Saying no later stops the pixel and removes Meta's cookies. */
(function () {
  "use strict";
  var me = document.currentScript;
  var APP = "https://app.alignmentplan.com";

  /* ---------- 1. advert labels into app links ---------- */
  (function carry() {
    var here;
    try { here = new URLSearchParams(window.location.search); } catch (e) { return; }
    var keep = [];
    here.forEach(function (value, key) {
      if ((/^utm_[a-z_]{1,20}$/.test(key) || key === "fbclid") && value && value.length <= 500) keep.push([key, value]);
    });
    if (!keep.length) return;
    var SITE_LABELS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    var fromAd = keep.some(function (pair) { return pair[0].indexOf("utm_") === 0; });
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="' + APP + '"]'), function (a) {
      var url;
      try { url = new URL(a.href); } catch (e) { return; }
      if (url.origin !== APP) return;
      // Links into the app already say which page of the site they are on. A visitor who arrived from an advert
      // keeps the advert's labels instead, so the advert gets the credit, not the page.
      if (fromAd) SITE_LABELS.forEach(function (k) { url.searchParams.delete(k); });
      keep.forEach(function (pair) { url.searchParams.set(pair[0], pair[1]); });
      a.href = url.toString();
    });
  })();

  /* ---------- 2. cookie choice and the Meta pixel ---------- */
  var PIXEL = me && me.getAttribute("data-pixel");
  if (!PIXEL) return;

  var NAME = "ap_consent";
  var SIX_MONTHS = 60 * 60 * 24 * 182;
  var LIVE = /(^|\.)alignmentplan\.com$/.test(window.location.hostname);
  // On the real site the cookie is shared with the app. Anywhere else (a preview on this computer) it stays local.
  var SCOPE = LIVE ? "; Domain=.alignmentplan.com; Secure" : "";

  function read() {
    var m = document.cookie.match(/(?:^|;\s*)ap_consent=(yes|no)(?:;|$)/);
    return m ? m[1] : null;
  }
  function write(value) {
    document.cookie = NAME + "=" + value + "; Path=/; Max-Age=" + SIX_MONTHS + "; SameSite=Lax" + SCOPE;
  }
  function drop(name) {
    document.cookie = name + "=; Path=/; Max-Age=0; SameSite=Lax" + SCOPE;
    document.cookie = name + "=; Path=/; Max-Age=0; SameSite=Lax";
  }

  var loaded = false;
  function pixelOn() {
    if (loaded) { if (window.fbq) window.fbq("consent", "grant"); return; }
    loaded = true;
    // A real pixel ID is all digits, and the pixel only ever loads on the real site.
    if (!LIVE || !/^\d{5,20}$/.test(PIXEL)) { window.apPixelWouldLoad = true; return; }
    /* Meta's standard loader, unchanged. */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", PIXEL);
    window.fbq("track", "PageView");
  }
  function pixelOff() {
    window.apPixelWouldLoad = false;
    if (window.fbq) window.fbq("consent", "revoke");
    drop("_fbp"); drop("_fbc");
  }

  var panel = null;
  function close() { if (panel) { panel.remove(); panel = null; } }
  function choose(value) {
    write(value);
    if (value === "yes") pixelOn(); else pixelOff();
    close();
  }
  function open() {
    if (panel) { panel.querySelector("button").focus(); return; }
    var root = me.getAttribute("src").replace(/assets\/site\.js.*$/, "");
    panel = document.createElement("section");
    panel.className = "cookie-panel";
    panel.setAttribute("aria-label", "Cookie choice");
    var now = read();
    panel.innerHTML =
      '<p>We\'d like to use a Meta cookie to see which of our ads bring people here, and to show our ads to people likely to find them useful. ' +
      'It stays off unless you say yes. <a href="' + root + 'privacy/#cookies">More on our privacy page</a>.</p>' +
      (now ? '<p class="cookie-now">Your choice at the moment: <b>' + (now === "yes" ? "allowed" : "not allowed") + '</b>.</p>' : "") +
      '<div class="cookie-acts"><button type="button" data-choice="yes">Allow</button><button type="button" data-choice="no">No thanks</button></div>';
    panel.addEventListener("click", function (ev) {
      var value = ev.target && ev.target.getAttribute && ev.target.getAttribute("data-choice");
      if (value) choose(value);
    });
    document.body.appendChild(panel);
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-cookie-settings]"), function (a) {
    a.addEventListener("click", function (ev) { ev.preventDefault(); open(); });
  });

  var choice = read();
  if (choice === "yes") pixelOn();
  else if (choice === null) open();
})();
