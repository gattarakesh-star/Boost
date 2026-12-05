// pixelmap.js — isometric pixel-art animated route map for Boost.
// Draws the real Narsipatnam ⇄ Chodavaram road (from road.json) in isometric
// pixel style, with marching dashes and pixel buses driving both ways.
// Standalone: no libraries, no build step.
(function () {
  "use strict";

  var TW = 16, TH = 8; // isometric diamond tile (screen px)
  var C = {
    grass: ["#6fae5c", "#67a555", "#77b663"],
    road: "#a09886", roadEdge: "#5c564c", dash: "#f2c94c",
    buildingRoof: "#c96b4a", buildingWallL: "#d8c8b0", buildingWallR: "#b8a890",
    buildingDoor: "#7a5b3a",
    tree: "#2e6b34", treeTrunk: "#5b4632",
    busBody: "#2f46c9", busRoof: "#1f2f8f", busWin: "#dff3ff",
    busWheel: "#22221f", busLight: "#ffe066",
    stopFlag: "#e04b3a", stopPole: "#4a4a44",
    label: "#ffffff", labelEdge: "#1b2f1e"
  };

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
  section.setAttribute("aria-label", "Isometric pixel map of the bus route");
  section.innerHTML =
    '<canvas role="img" aria-label="Isometric pixel map of the Narsipatnam to Chodavaram bus route"></canvas>' +
    '<div class="cap">🚌 Narsipatnam ⇄ Chodavaram · isometric pixel route</div>';
  var canvas = section.querySelector("canvas");
  var ctx = canvas.getContext("2d");
  var mapEl = document.getElementById("map");
  if (mapEl && mapEl.parentNode) mapEl.parentNode.insertBefore(section, mapEl);
  else wrap.appendChild(section);

  // ---- Data -------------------------------------------------------------
  var minLat, maxLat, minLon, maxLon, roadPts = [], stops = [];
  var cx, cy, sc = 1;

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
    var pad = 2, GW = 56;
    var gxRange = maxLon - minLon, gyRange = maxLat - minLat;
    var GH = Math.max(24, Math.round(GW / (gxRange / gyRange) * 0.85));

    function toGrid(lat, lon) {
      return {
        x: (lon - minLon) / gxRange * (GW - 2*pad) + pad,
        y: (maxLat - lat) / gyRange * (GH - 2*pad) + pad
      };
    }

    roadPts = shape.map(function (p) { return toGrid(p[0], p[1]); });

    if (data.stopAt) {
      for (var q = 0; q < data.stopAt.length; q++) {
        var idx = data.stopAt[q];
        if (shape[idx]) {
          var g = toGrid(shape[idx][0], shape[idx][1]);
          stops.push({ x: g.x, y: g.y });
        }
      }
    }

    resize();
    if (!REDUCED) animate();
  }

  // isometric screen coords
  function iso(gx, gy) {
    return {
      sx: cx + (gx - gy) * TW * sc / 2,
      sy: cy + (gx + gy) * TH * sc / 2
    };
  }

  function resize() {
    var w = section.clientWidth || 320;
    var h = 300;
    canvas.width = w; canvas.height = h;
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    canvas.style.imageRendering = "pixelated";
    cx = w / 2; cy = h / 2 + 10;

    // fit road into view
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < roadPts.length; i++) {
      var p = iso(roadPts[i].x, roadPts[i].y);
      if (p.sx < minX) minX = p.sx; if (p.sx > maxX) maxX = p.sx;
      if (p.sy < minY) minY = p.sy; if (p.sy > maxY) maxY = p.sy;
    }
    var iw = maxX - minX, ih = maxY - minY;
    sc = Math.min((w - 30) / iw, (h - 40) / ih, 1.2);
    cx = w / 2 - (minX + maxX) * sc / 2;
    cy = h / 2 - (minY + maxY) * sc / 2 + 10;
    ctx.imageSmoothingEnabled = false;
    drawStatic();
  }

  // ---- Static layer -----------------------------------------------------
  function drawStatic() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var pr = mulberry32(20260205);

    // grass background
    ctx.fillStyle = C.grass[1];
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // random fields
    for (var f = 0; f < 12; f++) {
      var gx = pr() * 44 + 6, gy = pr() * 20 + 6;
      var near = false;
      for (var i = 0; i < roadPts.length; i++) {
        if (Math.hypot(gx - roadPts[i].x, gy - roadPts[i].y) < 2.5) { near = true; break; }
      }
      if (near) continue;
      var p = iso(gx, gy);
      ctx.fillStyle = C.grass[0];
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - 12*sc);
      ctx.lineTo(p.sx + 16*sc, p.sy);
      ctx.lineTo(p.sx, p.sy + 8*sc);
      ctx.lineTo(p.sx - 16*sc, p.sy);
      ctx.closePath();
      ctx.fill();
    }

    // road edge + center
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = C.roadEdge; ctx.lineWidth = 5 * sc;
    for (var i = 1; i < roadPts.length; i++) {
      var a = iso(roadPts[i-1].x, roadPts[i-1].y);
      var b = iso(roadPts[i].x, roadPts[i].y);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }
    ctx.strokeStyle = C.road; ctx.lineWidth = 2.5 * sc;
    for (var i = 1; i < roadPts.length; i++) {
      var a = iso(roadPts[i-1].x, roadPts[i-1].y);
      var b = iso(roadPts[i].x, roadPts[i].y);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }

    // buildings at stops
    for (var s = 0; s < stops.length; s++) {
      var p = iso(stops[s].x, stops[s].y);
      drawBuilding(p.sx, p.sy - 14*sc);
    }
  }

  function drawBuilding(cx, cy, sc) {
    var w = 10*sc, h = 6*sc;
    ctx.fillStyle = C.buildingRoof;
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx + w/2, cy + h/4);
    ctx.lineTo(cx, cy + h/2); ctx.lineTo(cx - w/2, cy + h/4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.buildingWallL;
    ctx.beginPath();
    ctx.moveTo(cx - w/2, cy + h/4); ctx.lineTo(cx, cy + h/2);
    ctx.lineTo(cx, cy + h); ctx.lineTo(cx - w/2, cy + h/4 + h/2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.buildingWallR;
    ctx.beginPath();
    ctx.moveTo(cx + w/2, cy + h/4); ctx.lineTo(cx, cy + h/2);
    ctx.lineTo(cx, cy + h); ctx.lineTo(cx + w/2, cy + h/4 + h/2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.buildingDoor;
    ctx.fillRect(cx - sc, cy + h/2, 2*sc, h/2);
  }

  // ---- Animation --------------------------------------------------------
  var T = 40, BUSES = [{ o: 0 }, { o: 0.37 }, { o: 0.72 }];
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function interpAlongRoad(pos) {
    if (roadPts.length < 2) return roadPts[0] || { x: 0, y: 0 };
    var total = 0, segs = [];
    for (var i = 1; i < roadPts.length; i++) {
      var d = Math.hypot(roadPts[i].x - roadPts[i-1].x, roadPts[i].y - roadPts[i-1].y);
      segs.push({ d: d, f: roadPts[i-1], t: roadPts[i] });
      total += d;
    }
    var target = pos * total, acc = 0;
    for (var i = 0; i < segs.length; i++) {
      if (acc + segs[i].d >= target) {
        var tt = (target - acc) / segs[i].d;
        return { x: segs[i].f.x + (segs[i].t.x - segs[i].f.x) * tt,
                 y: segs[i].f.y + (segs[i].t.y - segs[i].f.y) * tt };
      }
      acc += segs[i].d;
    }
    return roadPts[roadPts.length - 1];
  }

  function drawBus(gx, gy, dir, t) {
    var p = iso(gx, gy), w = 6*sc, h = 3*sc;
    ctx.fillStyle = C.busBody;
    ctx.fillRect(p.sx - w/2, p.sy - h/2, w, h);
    ctx.fillStyle = C.busRoof;
    ctx.fillRect(p.sx - w/2 + sc, p.sy - h/2, w - 2*sc, h/2);
    ctx.fillStyle = C.busWin;
    ctx.fillRect(p.sx - w/2 + 1.5*sc, p.sy - h/2 + h/4, w - 3*sc, h/3);
    ctx.fillStyle = C.busWheel;
    ctx.fillRect(p.sx - w/2 + sc, p.sy - h/2 + h, 2*sc, h/2);
    ctx.fillRect(p.sx + w/2 - 3*sc, p.sy - h/2 + h, 2*sc, h/2);
    if (Math.floor(t * 4) % 2 === 0) {
      ctx.fillStyle = C.busLight;
      var hx = dir > 0 ? p.sx + w/2 : p.sx - w/2;
      ctx.fillRect(hx - sc, p.sy - h/3, 2*sc, h/2);
    }
  }

  function draw(t) {
    drawStatic();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    // marching dashes
    ctx.strokeStyle = C.dash; ctx.lineWidth = 1.2; ctx.lineCap = "round";
    var m = Math.floor(t * 5);
    for (var i = 0; i < roadPts.length - 1; i++) {
      if (((i - m) % 6 + 6) % 6 < 3) {
        ctx.beginPath(); ctx.moveTo(roadPts[i].x, roadPts[i].y);
        ctx.lineTo(roadPts[i+1].x, roadPts[i+1].y); ctx.stroke();
      }
    }

    // stop flags
    ctx.fillStyle = C.stopPole;
    for (var s = 0; s < stops.length; s++) {
      var p = iso(stops[s].x, stops[s].y);
      ctx.fillRect(p.sx - 0.5, p.sy - 13, 1, 9);
      ctx.fillStyle = C.stopFlag;
      ctx.fillRect(p.sx - 3, p.sy - 14, 6, 2);
      ctx.fillStyle = C.stopPole;
    }

    // key labels
    ctx.fillStyle = C.labelEdge; ctx.font = "bold 10px system-ui";
    ctx.textAlign = "center";
    var labels = [
      { gx: roadPts[0].x, gy: roadPts[0].y, name: "Narsipatnam" },
      { gx: roadPts[Math.floor(roadPts.length/2)].x, gy: roadPts[Math.floor(roadPts.length/2)].y, name: "Kothakota 👑" },
      { gx: roadPts[roadPts.length-1].x, gy: roadPts[roadPts.length-1].y, name: "Chodavaram" }
    ];
    for (var l = 0; l < labels.length; l++) {
      var p = iso(labels[l].gx, labels[l].gy);
      ctx.strokeText(labels[l].name, p.sx, p.sy - 17);
      ctx.fillStyle = C.label; ctx.fillText(labels[l].name, p.sx, p.sy - 17);
      ctx.fillStyle = C.labelEdge;
    }

    ctx.restore();

    // buses
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(sc, sc);
    for (var b = 0; b < BUSES.length; b++) {
      var qq = ((t / T) + BUSES[b].o) % 2;
      var pos = qq < 1 ? qq : 2 - qq;
      var dir = qq < 1 ? 1 : -1;
      var gp = interpAlongRoad(pos);
      drawBus(gp.x, gp.y, dir, t);
    }
    ctx.restore();
  }

  // ---- Run --------------------------------------------------------------
  var running = false, start = null;
  function loop(ts) {
    if (!running) return;
    if (start === null) start = ts;
    draw((ts - start) / 1000);
    requestAnimationFrame(loop);
  }
  function play() { if (running || REDUCED) return; running = true; start = null; requestAnimationFrame(loop); }
  function halt() { running = false; }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) play(); else halt();
    }).observe(canvas);
  } else play();

  window.addEventListener("resize", function () {
    clearTimeout(window._pmRT);
    window._pmRT = setTimeout(resize, 200);
  });

  fetch("road.json").then(function (r) {
    return r.ok ? r.json() : Promise.reject();
  }).then(init).catch(function () {
    if (section.parentNode) section.parentNode.removeChild(section);
  });
})();
