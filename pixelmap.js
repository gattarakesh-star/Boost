// pixelmap.js — retro pixel-art animated route map for Boost.
// Draws the real Narsipatnam ⇄ Chodavaram road (from road.json) as a
// pixel map, with marching dashes and pixel buses driving both ways.
// Standalone: no libraries, no build step.
(function () {
  "use strict";

  var KEY_STOPS = [
    { n: "Narsipatnam", lat: 17.66326, lon: 82.61621 },
    { n: "Kothakota", lat: 17.75059, lon: 82.69688 },
    { n: "Vaddadi", lat: 17.85091, lon: 82.86818 },
    { n: "Chodavaram", lat: 17.82693, lon: 82.93507 }
  ];

  var C = {
    grass: ["#6fae5c", "#67a555", "#77b663"],
    field: "#a4c46e", fieldEdge: "#8fb35c",
    tree: "#2e6b34", treeTrunk: "#5b4632",
    roadEdge: "#6e675c", road: "#b8b0a2", dash: "#f2c94c",
    houseRoof: "#c96b4a", houseWall: "#e8dcc0", houseDoor: "#7a5b3a",
    busBody: "#2f46c9", busRoof: "#1f2f8f", busWin: "#dff3ff",
    busWheel: "#22221f", busLight: "#ffe066",
    stopPole: "#4a4a44", stopFlag: "#e04b3a",
    label: "#ffffff", labelEdge: "#1b2f1e"
  };

  var W = 160;           // grid width in cells (height auto from real geo)
  var H = 100;
  var ps = 2;            // screen pixels per cell
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- DOM + CSS -------------------------------------------------------
  var style = document.createElement("style");
  style.textContent =
    ".pxmap{padding:0!important;overflow:hidden}" +
    ".pxmap canvas{display:block;margin:0 auto;image-rendering:pixelated;background:#6fae5c}" +
    ".pxmap .cap{font-size:12px;color:var(--muted);text-align:center;padding:8px 10px}";
  document.head.appendChild(style);

  var wrap = document.querySelector(".wrap") || document.body;
  var section = document.createElement("section");
  section.className = "card pxmap";
  section.setAttribute("aria-label", "Animated pixel-art map of the bus route");
  section.innerHTML =
    '<canvas role="img" aria-label="Pixel map of the Narsipatnam to Chodavaram bus route with moving buses"></canvas>' +
    '<div class="cap">🚌 Narsipatnam ⇄ Chodavaram · retro pixel route</div>';
  var canvas = section.querySelector("canvas");
  var ctx = canvas.getContext("2d");
  var mapEl = document.getElementById("map");
  if (mapEl && mapEl.parentNode) mapEl.parentNode.insertBefore(section, mapEl);
  else wrap.appendChild(section);

  // ---- Data -------------------------------------------------------------
  fetch("road.json").then(function (r) {
    return r.ok ? r.json() : Promise.reject();
  }).then(init).catch(function () { section.parentNode.removeChild(section); });

  var minLat, maxLat, minLon, maxLon, proj, res, roadSet, off, stops = [];

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function init(data) {
    var shape = data.shape;
    if (!shape || !shape.length) throw new Error("no shape");

    minLat = Infinity; maxLat = -Infinity; minLon = Infinity; maxLon = -Infinity;
    for (var i = 0; i < shape.length; i++) {
      if (shape[i][0] < minLat) minLat = shape[i][0];
      if (shape[i][0] > maxLat) maxLat = shape[i][0];
      if (shape[i][1] < minLon) minLon = shape[i][1];
      if (shape[i][1] > maxLon) maxLon = shape[i][1];
    }
    var midLat = (minLat + maxLat) / 2 * Math.PI / 180;
    var mW = (maxLon - minLon) * 111320 * Math.cos(midLat);
    var mH = (maxLat - minLat) * 110540;
    H = Math.max(60, Math.round(W * mH / mW));

    proj = function (lat, lon) {
      return [
        (lon - minLon) / (maxLon - minLon) * (W - 1),
        (maxLat - lat) / (maxLat - minLat) * (H - 1)
      ];
    };

    // Resample the polyline every ~0.45 cells (used for road + bus motion)
    var pts = shape.map(function (p) { return proj(p[0], p[1]); });
    res = [pts[0].slice()];
    for (var j = 1; j < pts.length; j++) {
      var a = pts[j - 1], b = pts[j];
      var d = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
      var steps = Math.max(1, Math.ceil(d / 0.45));
      for (var s = 1; s <= steps; s++) {
        res.push([a[0] + (b[0] - a[0]) * s / steps, a[1] + (b[1] - a[1]) * s / steps]);
      }
    }

    // Road cells (center + neighbours) for collision checks
    roadSet = {};
    for (var k = 0; k < res.length; k++) {
      var x = Math.round(res[k][0]), y = Math.round(res[k][1]);
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) roadSet[(x + dx) + "|" + (y + dy)] = 1;
    }

    // Stop cells (road.json stopAt indexes into shape)
    if (data.stopAt) {
      for (var q = 0; q < data.stopAt.length; q++) {
        var idx = data.stopAt[q];
        if (shape[idx]) {
          var p = proj(shape[idx][0], shape[idx][1]);
          stops.push({ x: Math.round(p[0]), y: Math.round(p[1]) });
        }
      }
    }

    buildStatic();
    fit();
    if (REDUCED) draw(0); else observe();
  }

  // ---- Static layer (drawn once at 1px per cell, then scaled) -----------
  function buildStatic() {
    off = document.createElement("canvas");
    off.width = W; off.height = H;
    var g = off.getContext("2d");
    var pr = mulberry32(20260205);

    // grass
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      g.fillStyle = C.grass[Math.floor(pr() * 3)];
      g.fillRect(x, y, 1, 1);
    }

    // farm fields (skipped if the road crosses them)
    for (var f = 0; f < 16; f++) {
      var fx = Math.floor(pr() * (W - 20)), fy = Math.floor(pr() * (H - 14));
      var fw = 8 + Math.floor(pr() * 12), fh = 5 + Math.floor(pr() * 8);
      var bad = false;
      for (var yy = fy; yy < fy + fh && !bad; yy++)
        for (var xx = fx; xx < fx + fw && !bad; xx++) if (roadSet[xx + "|" + yy]) bad = true;
      if (bad) continue;
      g.fillStyle = C.field; g.fillRect(fx, fy, fw, fh);
      g.fillStyle = C.fieldEdge; g.fillRect(fx, fy, fw, 1); g.fillRect(fx, fy, 1, fh);
    }

    // trees
    for (var ty = 2; ty < H - 3; ty++) for (var tx = 1; tx < W - 2; tx++) {
      if (pr() < 0.028 && !roadSet[tx + "|" + ty] && !roadSet[(tx + 1) + "|" + ty]) {
        g.fillStyle = C.tree;
        g.fillRect(tx, ty, 2, 2); g.fillRect(tx + 1, ty - 1, 1, 1);
        g.fillStyle = C.treeTrunk; g.fillRect(tx, ty + 2, 1, 1);
      }
    }

    // little houses clustered near each stop (villages)
    for (var si = 0; si < stops.length; si++) {
      var st = stops[si];
      for (var h = 0; h < 3; h++) {
        var hx = st.x + Math.round((pr() - 0.5) * 16);
        var hy = st.y + Math.round((pr() - 0.5) * 12);
        if (hx < 1 || hy < 1 || hx > W - 4 || hy > H - 3) continue;
        if (roadSet[hx + "|" + hy] || roadSet[(hx + 1) + "|" + hy] || roadSet[(hx + 2) + "|" + hy]) continue;
        g.fillStyle = C.houseRoof; g.fillRect(hx, hy, 3, 1);
        g.fillStyle = C.houseWall; g.fillRect(hx, hy + 1, 3, 1);
        g.fillStyle = C.houseDoor; g.fillRect(hx + 1, hy + 1, 1, 1);
      }
    }

    // road: thick edge pass, then centre line
    g.fillStyle = C.roadEdge;
    for (var r1 = 0; r1 < res.length; r1++) {
      var cx = Math.round(res[r1][0]), cy = Math.round(res[r1][1]);
      g.fillRect(cx - 1, cy - 1, 3, 3);
    }
    g.fillStyle = C.road;
    for (var r2 = 0; r2 < res.length; r2++) {
      g.fillRect(Math.round(res[r2][0]), Math.round(res[r2][1]), 1, 1);
    }
  }

  // ---- Animated layer ---------------------------------------------------
  var cw = 0, ch = 0;
  function fit() {
    var avail = section.clientWidth || 320;
    ps = Math.max(1, Math.floor(avail / W));
    cw = W * ps; ch = H * ps;
    canvas.width = cw; canvas.height = ch;
    canvas.style.width = cw + "px"; canvas.style.height = ch + "px";
    ctx.imageSmoothingEnabled = false;
    if (REDUCED) draw(0);
  }

  var SPR = ["ooooooo", "bwwbwwb", "k.k.k.."];
  function drawBus(x, y, dir, t) {
    for (var r = 0; r < 3; r++) for (var c = 0; c < 7; c++) {
      var k = SPR[r][c];
      if (k === ".") continue;
      var cc = dir > 0 ? c : 6 - c;
      ctx.fillStyle = k === "o" ? C.busRoof : k === "b" ? C.busBody :
        k === "w" ? C.busWin : k === "k" ? C.busWheel : C.busLight;
      ctx.fillRect((x - 3 + cc) * ps, (y - 1 + r) * ps, ps, ps);
    }
    if (Math.floor(t * 2) % 2 === 0) {           // blinking headlight
      ctx.fillStyle = C.busLight;
      ctx.fillRect((dir > 0 ? x + 4 : x - 4) * ps, y * ps, ps, ps);
    }
  }

  var T = 40;                                   // seconds per one-way trip
  var BUSES = [{ o: 0 }, { o: 0.37 }, { o: 0.72 }];

  function draw(t) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, 0, 0, W, H, 0, 0, cw, ch);

    // marching centre dashes
    ctx.fillStyle = C.dash;
    var m = Math.floor(t * 3);
    for (var i = 0; i < res.length; i += 3) {
      var s = i / 3;
      if (((s - m) % 6 + 6) % 6 < 3) {
        ctx.fillRect(Math.round(res[i][0]) * ps, Math.round(res[i][1]) * ps, ps, ps);
      }
    }

    // stop flags
    for (var q = 0; q < stops.length; q++) {
      var sx = stops[q].x, sy = stops[q].y;
      ctx.fillStyle = C.stopPole; ctx.fillRect(sx * ps, (sy + 1) * ps, ps, ps * 2);
      ctx.fillStyle = C.stopFlag; ctx.fillRect((sx - 1) * ps, (sy - 1) * ps, ps * 2, ps);
      ctx.fillStyle = "#fff"; ctx.fillRect((sx - 1) * ps, (sy - 1) * ps, ps, ps);
    }

    // key stop labels
    ctx.font = "700 " + (ps * 5) + "px system-ui,sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.lineJoin = "round"; ctx.lineWidth = Math.max(2, ps * 1.5);
    for (var l = 0; l < KEY_STOPS.length; l++) {
      var lp = proj(KEY_STOPS[l].lat, KEY_STOPS[l].lon);
      var lx = Math.min(cw - 50, Math.max(50, lp[0] * ps));
      var ly = Math.max(ps * 6, (lp[1] - 2) * ps);
      ctx.strokeStyle = C.labelEdge; ctx.strokeText(KEY_STOPS[l].n, lx, ly);
      ctx.fillStyle = C.label; ctx.fillText(KEY_STOPS[l].n, lx, ly);
    }

    // buses (ping-pong up and down the route)
    for (var b = 0; b < BUSES.length; b++) {
      var qq = ((t / T) + BUSES[b].o) % 2;
      var pos = qq < 1 ? qq : 2 - qq;
      var dir = qq < 1 ? 1 : -1;
      var bi = Math.floor(pos * (res.length - 1));
      drawBus(Math.round(res[bi][0]), Math.round(res[bi][1]), dir, t);
    }
  }

  // ---- Run only while visible; honour reduced motion ---------------------
  var running = false, start = null;
  function loop(ts) {
    if (!running) return;
    if (start === null) start = ts;
    draw((ts - start) / 1000);
    requestAnimationFrame(loop);
  }
  function play() { if (running || REDUCED) return; running = true; start = null; requestAnimationFrame(loop); }
  function halt() { running = false; }

  function observe() {
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) play(); else halt();
      }).observe(canvas);
    } else play();
  }

  var rt = null;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { fit(); }, 200);
  });
})();
