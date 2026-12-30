// Byline, browser bar colour, and a user-switchable Auto / Light / Dark theme.
(function () {
  // "Built by Rakesh" card above the footer
  var f = document.querySelector("footer");
  if (f) {
    var d = document.createElement("div");
    d.className = "by";
    d.innerHTML = '<img src="rakesh.jpg" alt="Rakesh" width="56" height="56"><div><b>Built by Rakesh</b><span>Made for Narsipatnam–Chodavaram commuters</span></div>';
    d.querySelector("img").onerror = function () { this.style.display = "none"; };
    f.parentNode.insertBefore(d, f);
  }

  // Theme switch: Auto -> Light -> Dark -> Auto ...
  var KEY = "nc.theme";
  var MODES = ["auto", "light", "dark"];
  var LABEL = { auto: "Auto", light: "Light", dark: "Dark" };
  var ICON = { auto: "◐", light: "☀", dark: "☾" };
  var root = document.documentElement;
  var saved = localStorage.getItem(KEY);
  var mode = MODES.indexOf(saved) >= 0 ? saved : "auto";

  var header = document.querySelector("header");
  if (!header) return;

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "theme-btn";
  btn.setAttribute("aria-label", "Change theme");
  header.appendChild(btn);

  var meta = document.querySelector('meta[name="theme-color"]');
  var mq = window.matchMedia("(prefers-color-scheme: dark)");

  function apply() {
    if (mode === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", mode);

    btn.textContent = ICON[mode] + " " + LABEL[mode];
    btn.title = "Theme: " + LABEL[mode] + " (tap to change)";

    if (meta) {
      var dark = mode === "dark" || (mode === "auto" && mq.matches);
      meta.content = dark ? "#1f2f8f" : "#2f46c9";
    }
  }

  btn.addEventListener("click", function () {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    localStorage.setItem(KEY, mode);
    apply();
  });

  if (mq.addEventListener) mq.addEventListener("change", function () { if (mode === "auto") apply(); });
  else if (mq.addListener) mq.addListener(function () { if (mode === "auto") apply(); });

  apply();
})();


// Show only the first 3 live buses, with a "See more" button for the rest.
// Re-applies itself whenever the page re-renders the live list (every ~15s).
(function () {
  var live = document.getElementById("live");
  if (!live) return;

  var LIMIT = 3;
  var KEY = "nc.liveMore";
  var expanded = localStorage.getItem(KEY) === "1";
  var btn = null;

  function trim() {
    var cards = [].slice.call(live.querySelectorAll(".bus"));
    var extra = cards.slice(LIMIT);

    var attached = btn && live.contains && live.contains(btn);

    if (!extra.length) {
      if (attached) live.removeChild(btn);
      btn = null;
      cards.forEach(function (c) { if (c.style.display) c.style.display = ""; });
      return;
    }

    if (!attached) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "more live-more";
      btn.addEventListener("click", function () {
        expanded = !expanded;
        localStorage.setItem(KEY, expanded ? "1" : "0");
        trim();
      });
      live.appendChild(btn);
    }

    var label = expanded ? "Show less" : "See more (" + extra.length + " more)";
    if (btn.textContent !== label) btn.textContent = label;

    cards.forEach(function (c, i) {
      var want = !expanded && i >= LIMIT ? "none" : "";
      if (c.style.display !== want) c.style.display = want;
    });
  }

  if (window.MutationObserver) {
    new window.MutationObserver(function () { trim(); }).observe(live, { childList: true });
  }
  trim();
})();

// Hide the decorative route line on the map (the blue line).
// Bus markers, stop dots and ETAs keep working normally.
(function () {
  var s = document.createElement("style");
  s.textContent = '.leaflet-overlay-pane path[stroke-width="5"],.leaflet-overlay-pane path[stroke-opacity="0.75"]{display:none!important}';
  document.head.appendChild(s);
})();
// Decorate the Narsipatnam ⇄ Chodavaram route line: green with a soft glow.
// Append AFTER the previous "hide blue line" snippet so it overrides it.
(function () {
  var s = document.createElement("style");
  s.textContent = '.leaflet-overlay-pane path[stroke-width="5"],.leaflet-overlay-pane path[stroke-opacity="0.75"]{' +
    'display:block!important;' +
    'stroke:#12a267!important;' +
    'stroke-width:6!important;' +
    'stroke-opacity:.95!important;' +
    'stroke-linecap:round!important;' +
    'stroke-linejoin:round!important;' +
    'stroke-dasharray:none!important;' +
    'filter:drop-shadow(0 0 3px rgba(18,162,103,.95)) drop-shadow(0 0 9px rgba(18,162,103,.55));' +
    '}';
  document.head.appendChild(s);
})();

// Final byline (dedication + contact) and a crown beside Kothakota.
(function () {
  var css = document.createElement("style");
  css.textContent = '.by div span{display:block;margin-top:2px}.by a{color:var(--bus);font-weight:600}';
  document.head.appendChild(css);

  var by = document.querySelector(".by");
  if (by) {
    by.innerHTML =
      '<img src="rakesh.jpg" alt="Rakesh" width="56" height="56">' +
      '<div><b>Built by Rakesh</b>' +
      '<span>Made for kothakota students...</span>' +
      '<span>Dedicated to that orange dress girl i saw at sivalayam temple on nov 20 night🫠...</span>' +
      '<span>Any queries? <a href="tel:9494882167">Msg / call 9494882167</a></span></div>';
    var img = by.querySelector("img");
    if (img) img.onerror = function () { this.style.display = "none"; };
  }

  // Remove the older standalone contact paragraph if it is still there.
  [].slice.call(document.querySelectorAll("footer p")).forEach(function (p) {
    if (/Any queries/i.test(p.textContent)) p.parentNode.removeChild(p);
  });

  // Crown beside Kothakota everywhere it appears (route line, timetable, tooltips).
  var CROWN = " \uD83D\uDC51";
  function crown(root) {
    if (!root || !root.querySelectorAll) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var hits = [], t;
    while ((t = w.nextNode())) {
      if (t.nodeValue && /Kothakota/i.test(t.nodeValue) && t.nodeValue.indexOf("\uD83D\uDC51") < 0) hits.push(t);
    }
    hits.forEach(function (t) { t.nodeValue = t.nodeValue.replace(/(Kothakota)/gi, "$1" + CROWN); });
  }
  crown(document.body);
  if (window.MutationObserver) {
    new window.MutationObserver(function (ms) {
      ms.forEach(function (m) {
        [].slice.call(m.addedNodes).forEach(function (n) {
          if (n.nodeType === 1) crown(n);
          else if (n.nodeType === 3 && /Kothakota/i.test(n.nodeValue) && n.nodeValue.indexOf("\uD83D\uDC51") < 0) {
            n.nodeValue = n.nodeValue.replace(/(Kothakota)/gi, "$1" + CROWN);
          }
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
})();

// Live viewers, views and passenger reviews.
(function () {
  var API = "/api/social";
// One ID per browser (localStorage, shared by all tabs) so refreshes/tabs don't add views.
  var vid;
  try {
    vid = localStorage.getItem("nc.vid");
    if (!vid) { vid = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("nc.vid", vid); }
  } catch (e) { vid = "anon-" + Math.random().toString(36).slice(2); }

  // Stable fingerprint (hashed locally) so incognito/private sessions dedupe with the normal browser.
  function fpHash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
  }
  function deviceFp() {
    try {
      var sig = "";
      try {
        var c = document.createElement("canvas"), ctx = c.getContext("2d");
        if (ctx) {
          c.width = 220; c.height = 40;
          ctx.textBaseline = "top"; ctx.font = "14px Arial";
          ctx.fillStyle = "#f60"; ctx.fillRect(0, 0, 110, 20);
          ctx.fillStyle = "#069"; ctx.fillText("Narsipatnam-Chodavaram-bus", 2, 16);
          sig = c.toDataURL();
        }
      } catch (e) {}
      var parts = [
        navigator.userAgent || "", navigator.language || "", (navigator.languages || []).join(","),
        screen.width + "x" + screen.height, screen.colorDepth || "", window.devicePixelRatio || 1,
        new Date().getTimezoneOffset(), (Intl.DateTimeFormat().resolvedOptions().timeZone || ""),
        navigator.hardwareConcurrency || "", navigator.deviceMemory || "", navigator.platform || "",
        navigator.maxTouchPoints || 0, sig
      ];
      return fpHash(parts.join("|"));
    } catch (e) { return ""; }
  }
  var fp = deviceFp();

  var css = document.createElement("style");
  css.textContent =
    '.social-stats{display:flex;gap:14px;align-items:center;font-size:14px;color:var(--muted);margin:6px 2px 12px;flex-wrap:wrap}' +
    '.social-stats b{color:var(--ink)}' +
    '.flash-news{display:flex;align-items:center;gap:8px;margin:0 2px 12px;padding:9px 10px;border-radius:14px;border:2px solid #f2a900;background:linear-gradient(90deg,#fff6d8,#ffe3b8);color:#5a2b00;font:700 14px/1.35 system-ui;box-shadow:0 0 14px rgba(242,169,0,.35)}' +
    '.flash-news{display:flex;align-items:center;gap:8px;margin:0 2px 12px;padding:9px 10px;border-radius:14px;border:2px solid #f2a900;background:linear-gradient(90deg,#fff6d8,#ffe3b8);color:#5a2b00;font:700 14px/1.35 system-ui;box-shadow:0 0 14px rgba(242,169,0,.35)}' +
    '.flash-news[hidden]{display:none}' +
    '.flash-news .flash-text{flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere;word-break:break-word;text-align:center}' +
    '.flash-news .alarm{font-size:18px;line-height:1;flex:none;filter:drop-shadow(0 0 5px #e33);animation:alarmBlink .8s ease-in-out infinite alternate}' +
    '.flash-news .alarm-r{animation-delay:.4s}' +
    '@keyframes alarmBlink{from{opacity:.35;transform:scale(.88)}to{opacity:1;transform:scale(1.12)}}' +
    '@media(prefers-color-scheme:dark){.flash-news{background:#3a2a12;border-color:#f5b82e;color:#ffe3ad;box-shadow:0 0 14px rgba(245,184,46,.25)}}' +
    '@media(prefers-reduced-motion:reduce){.flash-news .alarm{animation:none}}' +
    '.reviews{margin-top:26px}' +
    '.reviews h2{font-size:17px;margin:0 2px 10px}' +
    '.reviews h2 span{font-size:13px;color:var(--muted);font-weight:500}' +
    '.review-list{display:flex;flex-direction:column;gap:10px}' +
    '.review{background:var(--card);border-radius:14px;padding:12px 14px}' +
    '.review .who{font-weight:700;font-size:14px}' +
    '.review .stars{color:var(--accent);font-size:14px;margin-left:6px}' +
    '.review .txt{font-size:15px;margin-top:4px;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.review .when{font-size:12px;color:var(--muted);margin-top:4px}' +
    '.review-form{display:flex;flex-direction:column;gap:8px;margin-top:12px}' +
    '.review-form input,.review-form select,.review-form textarea{font:600 15px system-ui;color:var(--ink);background:var(--card);border:2px solid var(--line);border-radius:12px;padding:10px;width:100%}' +
    '.review-form textarea{min-height:84px;font-weight:400;resize:vertical}' +
    '.review-form button{border:0;border-radius:12px;padding:11px;background:var(--bus);color:#fff;font:700 15px system-ui;cursor:pointer}' +
    '.rv-msg{font-size:13px;color:var(--muted);min-height:16px;margin:0}' +
    '.source-badge{margin-left:10px;padding:2px 8px;border-radius:10px;background:var(--soft);color:var(--muted);font-size:12px;border:1px solid var(--line);font-weight:600}' +
    '.source-badge b{color:var(--ink)}';
  document.head.appendChild(css);

  var stat = document.getElementById("stat");
  var bar = document.createElement("div");
  bar.className = "social-stats";
  bar.innerHTML = '<span>👥 <b id="liveViewers">…</b> live</span><span>👁 <b id="pageViews">…</b> views</span><span id="sourceBadge" class="source-badge" style="display:none">source: <b id="sourceVal">…</b></span>';
  if (stat && stat.parentNode) stat.parentNode.insertBefore(bar, stat.nextSibling);

  var newsBar = document.createElement("div");
  newsBar.className = "flash-news";
  newsBar.id = "flashNews";
  newsBar.innerHTML =
    '<span class="alarm alarm-l" aria-hidden="true">🚨</span>' +
    '<span class="flash-text" id="flashText">No flash news right now.</span>' +
    '<span class="alarm alarm-r" aria-hidden="true">🚨</span>';
  if (bar && bar.parentNode) bar.parentNode.insertBefore(newsBar, bar.nextSibling);
  else if (stat && stat.parentNode) stat.parentNode.insertBefore(newsBar, stat.nextSibling);

  var footer = document.querySelector("footer");
  var sec = document.createElement("section");
  sec.className = "reviews";
  sec.innerHTML =
    '<h2>Reviews <span>from passengers</span></h2>' +
    '<div class="review-list" id="reviewList"><div class="review"><div class="txt">Loading reviews…</div></div></div>' +
    '<form class="review-form" id="reviewForm">' +
      '<input id="rvName" maxlength="40" placeholder="Your name (optional)">' +
      '<select id="rvRating"><option value="5">★★★★★</option><option value="4">★★★★☆</option><option value="3">★★★☆☆</option><option value="2">★★☆☆☆</option><option value="1">★☆☆☆☆</option></select>' +
      '<textarea id="rvText" maxlength="300" placeholder="Tell others about this bus tracker…" required></textarea>' +
      '<button type="submit" id="rvBtn">Post review</button>' +
      '<p class="rv-msg" id="rvMsg"></p>' +
    '</form>';
  if (footer && footer.parentNode) footer.parentNode.insertBefore(sec, footer);

  function renderNews(n) {
    var el = document.getElementById("flashText");
    var bar = document.getElementById("flashNews");
    if (!el) return;
    var text = typeof n === "string" ? n : (n && n.text) || "";
    text = String(text).trim();
    el.textContent = text ? text : "No flash news right now.";
    if (bar) bar.hidden = !(typeof n === "string" || !n || n.on !== false);
  }

  function renderStats(d) {
    var v = document.getElementById("liveViewers");
    var p = document.getElementById("pageViews");
    if (v) v.textContent = d.viewers == null ? "…" : d.viewers;
    if (p) p.textContent = d.views == null ? "…" : d.views;
    renderNews(d.news);
    // Admin-only source tag: only show when admin is unlocked
    var src = document.getElementById("sourceBadge");
    var sv = document.getElementById("sourceVal");
    var KEY = "nc.adminKey";
    var isAdmin = false;
    try { isAdmin = !!localStorage.getItem(KEY); } catch (e) {}
    if (src && sv) {
      if (isAdmin && d.source) {
        sv.textContent = d.source;
        src.style.display = "inline-block";
      } else {
        src.style.display = "none";
      }
    }
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderReviews(list) {
    var box = document.getElementById("reviewList");
    if (!box) return;
    if (!list || !list.length) { box.innerHTML = '<div class="review"><div class="txt">No reviews yet — be the first! 🚌</div></div>'; return; }
    box.innerHTML = list.map(function (r) {
      var rating = r.rating || 5;
      var stars = "★".repeat(rating) + "☆".repeat(Math.max(0, 5 - rating));
      var when = new Date(r.ts || Date.now()).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      return '<div class="review"><div><span class="who">' + esc(r.name) + '</span><span class="stars">' + stars + '</span></div>' +
        '<div class="txt">' + esc(r.text) + '</div><div class="when">' + esc(when) + '</div></div>';
    }).join("");
  }

  async function post(action, extra) {
    var village = "";
    try { village = localStorage.getItem("nc.my") || "244110"; } catch (e) { village = "244110"; }
    var body = Object.assign({ action: action, id: vid, fp: fp, village: village }, extra || {});
    var r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return r.json();
  }

  function apply(d) {
    if (!d) return;
    renderStats(d);
    if (Array.isArray(d.reviews)) renderReviews(d.reviews);
    try {
      sessionStorage.setItem("nc.stats", JSON.stringify({ views: d.views, viewers: d.viewers, news: d.news }));
    } catch (e) {}
    if (d.news) storeNews(d.news);
  }

  async function refresh() {
    try { apply(await fetch(API, { cache: "no-store" }).then(function (r) { return r.json(); })); } catch (e) {}
  }

  function storeNews(n) {
    if (!n || typeof n !== "object") return;
    try { localStorage.setItem("nc.news", JSON.stringify(n)); } catch (e) {}
  }
  function updateNews(n) {
    if (!n) return;
    renderNews(n);
    storeNews(n);
  }

  // The admin editor announces changes here so the bar updates without a reload.
  window.addEventListener("nc-news", function () {
    fetch(API + "?type=news", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) { updateNews(d.news); }).catch(function () {});
  });

  // When admin unlocks (in either admin panel), re-render stats so the source badge appears.
  window.addEventListener("nc-admin-unlocked", function () { refresh(); });

  // Paint the flash news bar immediately from the last saved news, or a loading bar.
  var cachedNews = null;
  try { cachedNews = JSON.parse(localStorage.getItem("nc.news") || "null"); } catch (e) {}
  renderStats({ views: 0, viewers: 0, reviews: [], news: cachedNews || { text: 'Loading flash news…', ts: 0, on: true } });
  // Then override views/viewers with cached stats if available (news stays as painted above).
  try {
    var cached = JSON.parse(sessionStorage.getItem("nc.stats") || "null");
    if (cached) {
      var cv = document.getElementById("liveViewers");
      var cp = document.getElementById("pageViews");
      if (cv) cv.textContent = cached.viewers == null ? "…" : cached.viewers;
      if (cp) cp.textContent = cached.views == null ? "…" : cached.views;
    }
  } catch (e) {}

  // News comes from the tiny endpoint started early in <head>, not the slow full snapshot.
  var newsPromise = window.__ncNewsP || fetch(API + "?type=news", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (d) { return d && d.news ? d.news : null; })
    .catch(function () { return null; });
  Promise.resolve(newsPromise).then(function (n) {
    if (n) updateNews(n);
    else if (!cachedNews) renderNews({ text: "", ts: 0, on: true });
  });

  // Always announce a view on load; the server dedupes one view per browser per IST day.
  // The POST itself returns stats + reviews + news, so no second GET is needed.
  post("view").then(apply).catch(refresh);
  setInterval(function () { if (!document.hidden) { post("ping").then(apply).catch(function () {}); } }, 20000);

  var form = document.getElementById("reviewForm");
  if (form) form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var text = document.getElementById("rvText").value.trim();
    var msg = document.getElementById("rvMsg");
    var btn = document.getElementById("rvBtn");
    if (!text) return;
    btn.disabled = true;
    try {
      var d = await post("review", { name: document.getElementById("rvName").value, text: text, rating: +document.getElementById("rvRating").value });
      renderReviews(d.reviews || []);
      document.getElementById("rvText").value = "";
      msg.textContent = "Posted! Thanks ✨";
      refresh();
    } catch (err) { msg.textContent = "Could not post. Try again."; }
    finally { btn.disabled = false; }
  });
})();

// Admin-only review deletion. Unlock with your secret key, then pick a review to remove.
(function () {
  var API = "/api/social";
  var KEY = "nc.adminKey";
  var key = localStorage.getItem(KEY) || "";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var css = document.createElement("style");
  css.textContent =
    '.admin-panel{margin:16px 2px}' +
    '.admin-btn{border:0;border-radius:12px;padding:10px 14px;background:var(--card);color:var(--ink);font:700 14px system-ui;cursor:pointer}' +
    '.admin-body{display:flex;flex-direction:column;gap:8px;margin-top:8px}' +
    '.admin-body[hidden]{display:none}' +
    '.admin-body select{font:15px system-ui;color:var(--ink);background:var(--card);border:2px solid var(--line);border-radius:12px;padding:10px;width:100%}' +
    '.admin-body textarea{font:400 15px/1.35 system-ui;color:var(--ink);background:var(--card);border:2px solid var(--line);border-radius:12px;padding:10px;width:100%;min-height:76px;resize:vertical}' +
    '.admin-body button{border:0;border-radius:12px;padding:10px;background:#d33;color:#fff;font:700 14px system-ui;cursor:pointer}' +
    '.admin-body .save-news{background:var(--bus);color:#fff}' +
    '.news-toggle{display:flex;align-items:center;gap:8px;font:600 14px system-ui;color:var(--ink)}' +
    '.news-toggle input{width:18px;height:18px;accent-color:var(--bus)}' +
    '.admin-msg{font-size:13px;color:var(--muted);margin:0}';
  document.head.appendChild(css);

  var footer = document.querySelector("footer");
  if (!footer) return;

  var box = document.createElement("section");
  box.className = "admin-panel";
  box.innerHTML =
    '<button type="button" class="admin-btn" id="adminBtn">🔑 Manage reviews (admin)</button>' +
    '<div class="admin-body" id="adminBody" hidden>' +
      '<label class="news-toggle"><input type="checkbox" id="adminNewsOn" checked> Show flash news on site</label>' +
      '<textarea id="adminNews" maxlength="500" placeholder="Flash news shown below live views…"></textarea>' +
      '<button type="button" class="save-news" id="adminSaveNews">📣 Save flash news</button>' +
      '<select id="adminSelect"></select>' +
      '<button type="button" id="adminDelete">🗑 Delete selected review</button>' +
      '<p class="admin-msg" id="adminMsg"></p>' +
    '</div>';
  footer.parentNode.insertBefore(box, footer);

  var btn = document.getElementById("adminBtn");
  var body = document.getElementById("adminBody");
  var sel = document.getElementById("adminSelect");
  var msg = document.getElementById("adminMsg");

  function show(open) {
    body.hidden = !open;
    btn.textContent = open ? "🔒 Close admin" : "🔑 Manage reviews (admin)";
  }

  async function load() {
    try {
      var d = await fetch(API + "?type=reviews", { cache: "no-store" }).then(function (r) { return r.json(); });
      var list = d.reviews || [];
      sel.innerHTML = list.length
        ? list.map(function (r) {
            return '<option value="' + esc(r.id) + '">' + esc((r.name || "Anonymous") + " — " + String(r.text || "").slice(0, 60)) + '</option>';
          }).join("")
        : '<option value="">No reviews yet</option>';
      msg.textContent = list.length ? list.length + " review(s) loaded." : "No reviews yet.";
      var ta = document.getElementById("adminNews");
      if (ta) ta.value = (d.news && d.news.text) || "";
      var tog = document.getElementById("adminNewsOn");
      if (tog) tog.checked = !d.news || d.news.on !== false;
    } catch (e) { msg.textContent = "Could not load reviews."; }
  }

  btn.addEventListener("click", async function () {
    if (!body.hidden) { show(false); return; }
    if (!key) {
      var entered = window.prompt("Enter your admin key:");
      if (!entered) return;
      try {
        var r = await fetch(API, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "admin-check", key: entered })
        }).then(function (x) { return x.json(); });
        if (!r.ok) { window.alert("Wrong key."); return; }
        key = entered;
        localStorage.setItem(KEY, key);
        window.dispatchEvent(new Event("nc-admin-unlocked"));
      } catch (e) { msg.textContent = "Could not verify key."; return; }
    }
    show(true);
    load();
  });

  document.getElementById("adminSaveNews").addEventListener("click", async function () {
    var text = document.getElementById("adminNews").value.trim();
    msg.textContent = "Saving…";
    try {
      var r = await fetch(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "set-news",
          key: key,
          text: text,
          on: document.getElementById("adminNewsOn").checked
        })
      }).then(function (x) { return x.json(); });
      if (r.error) { msg.textContent = r.error; return; }
      msg.textContent = text ? "Flash news saved ✅" : "Flash news cleared ✅";
      window.dispatchEvent(new Event("nc-news"));
    } catch (e) { msg.textContent = "Could not save news."; }
  });

  document.getElementById("adminDelete").addEventListener("click", async function () {
    var id = sel.value;
    if (!id) { msg.textContent = "Select a review first."; return; }
    if (!window.confirm("Delete this review?")) return;
    try {
      var r = await fetch(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "delete", key: key, reviewId: id })
      });
      if (!r.ok) { msg.textContent = "Could not delete."; return; }
      location.reload();
    } catch (e) { msg.textContent = "Could not delete."; }
  });
})();


// Background song — Chrome blocks sound autoplay, so the first tap anywhere starts it.
(function () {
  var SRC = "/song.mp3";
  var KEY = "nc.music";
  var state = sessionStorage.getItem(KEY) || "on";
  var a = document.createElement("audio");
  a.src = SRC;
  a.loop = true;
  a.autoplay = false;
  a.preload = "none";
  a.volume = 0.6;
  document.body.appendChild(a);

  var css = document.createElement("style");
  css.textContent =
    '.music-btn{position:fixed;right:14px;bottom:18px;z-index:10000;width:46px;height:46px;' +
    'border:2px solid rgba(0,0,0,.18);border-radius:50%;background:#fff;color:#000;font-size:20px;' +
    'box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '.music-btn .micon{display:block;line-height:1;filter:grayscale(1) brightness(0)}' +
    '.music-tip{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:10000;' +
    'background:var(--card,#fff);color:var(--ink,#222);border:2px solid var(--line,#ddd);' +
    'border-radius:999px;padding:9px 16px;font:700 14px system-ui;white-space:nowrap;' +
    'box-shadow:0 4px 16px rgba(0,0,0,.25);cursor:pointer}' +
    '.music-tip[hidden]{display:none}';
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "music-btn";
  btn.setAttribute("aria-label", "Toggle music");
  document.body.appendChild(btn);

  var tip = document.createElement("div");
  tip.className = "music-tip";
  tip.textContent = "🎵 Tap anywhere to start music";
  document.body.appendChild(tip);

  function showTip(v) { tip.hidden = !v; }

  function paint() {
    var icon = state === "off" ? "🔇" : a.muted && !a.paused ? "🔈" : "🎶";
    btn.innerHTML = '<span class="micon" aria-hidden="true">' + icon + '</span>';
  }

  function attempt(mute) {
    a.muted = mute;
    var p;
    try { p = a.play(); } catch (e) { return Promise.resolve(false); }
    if (!p || !p.then) return Promise.resolve(true);
    return p.then(function () { return true; }, function () {
      if (!mute) {
        a.muted = true;
        try { p = a.play(); } catch (e) { return Promise.resolve(false); }
        return p && p.then ? p.then(function () { return true; }, function () { return false; }) : Promise.resolve(true);
      }
      return false;
    });
  }

  function afterStart(ok) {
    paint();
    showTip(state === "on" && (!ok || a.muted));
  }

  // Don't fetch/play the 1.5 MB song during page load; the first tap starts it.
  if (state === "on") showTip(true);
  else { a.paused = true; showTip(false); }
  paint();

  function removeKick() {
    document.removeEventListener("pointerdown", kick, true);
    document.removeEventListener("touchend", kick, true);
    document.removeEventListener("click", kick, true);
    document.removeEventListener("keydown", kick, true);
  }

  function kick() {
    if (state !== "on") { showTip(false); removeKick(); return; }
    attempt(false).then(function (ok) {
      afterStart(ok);
      if (ok && !a.muted) { showTip(false); removeKick(); }
    });
  }

  ["pointerdown", "touchend", "click", "keydown"].forEach(function (ev) {
    document.addEventListener(ev, kick, true);
  });

  function stopBubble(e) { e.stopPropagation(); }
  btn.addEventListener("pointerdown", stopBubble);
  btn.addEventListener("touchend", stopBubble);
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    if (state === "off") {
      state = "on";
      sessionStorage.setItem(KEY, "on");
      attempt(false).then(afterStart);
    } else if (a.paused) {
      attempt(false).then(afterStart);
    } else if (a.muted) {
      a.muted = false;
      showTip(false);
      removeKick();
      paint();
    } else {
      a.pause();
      state = "off";
      sessionStorage.setItem(KEY, "off");
      showTip(false);
      paint();
    }
  });

  a.addEventListener("play", paint);
  a.addEventListener("pause", paint);
  a.addEventListener("volumechange", paint);
  paint();
  if (state === "on") showTip(true);
})();

// Village-wise views — admin report using each visitor's chosen stop as their village.
(function () {
  var API = "/api/social";
  var KEY = "nc.adminKey";
  var key = localStorage.getItem(KEY) || "";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var css = document.createElement("style");
  css.textContent =
    '.village-panel{margin:26px 2px}' +
    '.village-panel h2{font-size:17px;margin:0 2px 8px}' +
    '.village-panel h2 span{font-size:13px;color:var(--muted);font-weight:500}' +
    '.village-panel h3{font-size:14px;margin:14px 0 6px;color:var(--muted)}' +
    '.village-unlock{border:0;border-radius:12px;padding:9px 14px;background:var(--card);color:var(--ink);font:700 14px system-ui;cursor:pointer}' +
    '.village-body{margin-top:10px}' +
    '.village-body[hidden]{display:none}' +
    '.village-row{position:relative;background:var(--card);border-radius:10px;padding:8px 10px;margin-bottom:6px;display:flex;' +
    'justify-content:space-between;align-items:center;font-size:14px;overflow:hidden}' +
    '.village-row i{position:absolute;left:0;bottom:0;height:3px;background:var(--bus);opacity:.7}' +
    '.village-row span,.village-row b{position:relative}' +
    '.village-msg{font-size:13px;color:var(--muted);margin:6px 0}';
  document.head.appendChild(css);

  var footer = document.querySelector("footer");
  if (!footer) return;

  var sec = document.createElement("section");
  sec.className = "village-panel";
  sec.innerHTML =
    '<h2>📍 Village-wise views <span>from your stop</span></h2>' +
    '<button type="button" class="village-unlock" id="villageUnlock">' +
      (key ? "🔒 Show report" : "🔑 Unlock report (admin)") + '</button>' +
    '<div class="village-body" id="villageBody" hidden>' +
      '<div id="villageRows"><p class="village-msg">Loading…</p></div>' +
    '</div>';
  footer.parentNode.insertBefore(sec, footer);

  var btn = document.getElementById("villageUnlock");
  var body = document.getElementById("villageBody");
  var rows = document.getElementById("villageRows");

  function table(title, obj, icon) {
    var entries = Object.keys(obj || {}).map(function (k) { return [k, obj[k]]; });
    entries.sort(function (a, b) { return b[1] - a[1]; });
    if (!entries.length) return '<h3>' + icon + ' ' + title + '</h3><p class="village-msg">No data yet.</p>';
    var max = entries[0][1] || 1;
    return '<h3>' + icon + ' ' + title + '</h3>' + entries.map(function (e) {
      var pct = Math.max(4, Math.round(e[1] / max * 100));
      return '<div class="village-row"><span>' + esc(e[0]) + '</span><b>' + e[1] + '</b>' +
        '<i style="width:' + pct + '%"></i></div>';
    }).join("");
  }

  function render(d) {
    rows.innerHTML = table("Views today", d.viewsByVillage, "👁") + table("Watching now", d.liveByVillage, "👥");
  }

  async function load() {
    try {
      var r = await fetch(API, { cache: "no-store" });
      if (!r.ok) throw new Error("bad");
      render(await r.json());
    } catch (e) {
      rows.innerHTML = '<p class="village-msg">Could not load report.</p>';
    }
  }

  btn.addEventListener("click", async function () {
    if (!body.hidden) { body.hidden = true; btn.textContent = "🔒 Show report"; return; }
    if (!key) {
      var entered = window.prompt("Enter your admin key:");
      if (!entered) return;
      try {
        var r = await fetch(API, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "admin-check", key: entered })
        }).then(function (x) { return x.json(); });
        if (!r.ok) { window.alert("Wrong key."); return; }
        key = entered;
        localStorage.setItem(KEY, key);
        window.dispatchEvent(new Event("nc-admin-unlocked"));
      } catch (e) { rows.innerHTML = '<p class="village-msg">Could not verify key.</p>'; return; }
    }
    body.hidden = false;
    btn.textContent = "🔒 Hide report";
    rows.innerHTML = '<p class="village-msg">Loading…</p>';
    load();
    if (!window.__villageTimer) {
      window.__villageTimer = setInterval(function () {
        if (!document.hidden && !body.hidden) load();
      }, 20000);
    }
  });
})();
