(function () {
  "use strict";

  var SVGNS = "http://www.w3.org/2000/svg";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fmt = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 0 });

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, attrs, ns) {
    var node = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    for (var k in attrs || {}) node.setAttribute(k, attrs[k]);
    return node;
  }
  function pad2(h) { return String(h % 24).padStart(2, "0"); }
  function kr(n) { return fmt.format(Math.round(n)) + " kr"; }

  /* =========================================================
     Vyer: För gäster / För barer
     ========================================================= */
  var panels = $$("[data-panel]");
  var switches = $$("[data-view]");
  var onShowGaster = [];

  function showView(name, scrollTarget) {
    panels.forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    switches.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === name)); });
    if (name === "gaster") onShowGaster.forEach(function (fn) { fn(); });
    if (scrollTarget) {
      scrollTarget.scrollIntoView({ behavior: "auto", block: "start" });
    } else {
      window.scrollTo(0, 0);
    }
    try { history.replaceState(null, "", name === "barer" ? "#barer" : "#"); } catch (e) { /* sandbox */ }
  }

  switches.forEach(function (b) {
    b.addEventListener("click", function () { showView(b.dataset.view); });
  });
  $$("[data-go]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); showView(a.dataset.go); });
  });

  function initialView() {
    var h = "";
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = ""; }
    if (h === "barer") return showView("barer");
    var target = h && document.getElementById(h);
    var panel = target && target.closest("[data-panel]");
    if (panel) return showView(panel.dataset.panel, target);
  }

  /* =========================================================
     Hero: stationens QR-kod, platser och laddningsanimation
     ========================================================= */
  function drawQr() {
    var g = document.getElementById("qr");
    if (!g) return;
    var n = 21, size = 80, c = size / n, d = "";
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function finder(x, y) {
      return (x >= 0 && x < 7 && y >= 0 && y < 7) &&
        (x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4));
    }
    function inFinderZone(x, y) {
      return (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    }
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        var on;
        if (inFinderZone(x, y)) {
          on = finder(x, y) || finder(x - (n - 7), y) || finder(x, y - (n - 7));
        } else {
          on = rnd() > 0.52;
        }
        if (on) d += "M" + (x * c).toFixed(2) + " " + (y * c).toFixed(2) + "h" + c.toFixed(2) + "v" + c.toFixed(2) + "h-" + c.toFixed(2) + "z";
      }
    }
    g.appendChild(el("path", { d: d, "class": "art-qr" }, SVGNS));
  }

  function drawSlots() {
    var g = document.getElementById("slots");
    if (!g) return;
    var levels = [4, 4, 3, 0, 4, 3, 4, 4];
    for (var i = 0; i < 8; i++) {
      var x = i % 2 ? 204 : 126;
      var y = 172 + Math.floor(i / 2) * 52;
      g.appendChild(el("rect", { x: x, y: y, width: 70, height: 44, rx: 8, "class": "art-slot" }, SVGNS));
      if (i === 3) {
        g.appendChild(el("rect", { x: x + 5, y: y + 5, width: 60, height: 34, rx: 6, "class": "art-slot-empty" }, SVGNS));
        continue;
      }
      g.appendChild(el("rect", { x: x + 6, y: y + 6, width: 58, height: 32, rx: 6, "class": "art-bank" }, SVGNS));
      for (var k = 0; k < 4; k++) {
        g.appendChild(el("rect", {
          x: x + 36 + k * 6, y: y + 18, width: 4, height: 8, rx: 1,
          "class": "art-led" + (k < levels[i] ? " on" : "")
        }, SVGNS));
      }
    }
  }

  function animateHeroBattery() {
    var pct = document.getElementById("hero-pct");
    var bar = document.getElementById("hero-batt");
    if (!pct || !bar) return;
    var from = 6, to = 64;
    function set(v) { pct.textContent = v; bar.style.width = v + "%"; }
    if (reduceMotion) return set(to);
    set(from);
    var v = from;
    var timer = setInterval(function () {
      v += 1;
      set(v);
      if (v >= to) clearInterval(timer);
    }, 90);
  }

  /* =========================================================
     Karta
     ========================================================= */
  var GEO = window.SCV_GEO;
  var STATIONS = window.SCV_STATIONS || [];
  var LAT0 = 57.703, LON0 = 11.955, M_PER_DEG = 111320;
  var COS0 = Math.cos(LAT0 * Math.PI / 180);
  function project(lat, lon) { return [(lon - LON0) * COS0 * M_PER_DEG, (LAT0 - lat) * M_PER_DEG]; }

  function haversine(a, b) {
    var R = 6371000, toRad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toRad, dLon = (b.lon - a.lon) * toRad;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  function distText(m) {
    if (m < 1000) return Math.round(m / 10) * 10 + " m";
    return (m / 1000).toFixed(1).replace(".", ",") + " km";
  }

  // Catmull-Rom till kubiska Bézierkurvor, för mjukare linjer
  function smoothPath(points, closed) {
    var p = points.map(function (q) { return project(q[0], q[1]); });
    if (p.length < 3) return "M" + p.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L");
    var n = p.length, d = "M" + p[0][0].toFixed(1) + " " + p[0][1].toFixed(1);
    var last = closed ? n : n - 1;
    for (var i = 0; i < last; i++) {
      var p0 = p[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)];
      var p1 = p[i];
      var p2 = p[closed ? (i + 1) % n : i + 1];
      var p3 = p[closed ? (i + 2) % n : Math.min(i + 2, n - 1)];
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += "C" + [c1x, c1y, c2x, c2y, p2[0], p2[1]].map(function (v) { return v.toFixed(1); }).join(" ");
    }
    return d + (closed ? "Z" : "");
  }

  function initMap() {
    var mapEl = document.getElementById("map");
    if (!mapEl || !GEO) return;
    var svg = document.getElementById("map-svg");
    var overlay = document.getElementById("map-overlay");
    var listEl = document.getElementById("list");
    var detailEl = document.getElementById("detail");
    var countEl = document.getElementById("count");
    var toastEl = document.getElementById("toast");

    var b = GEO.bounds;
    var tl = project(b.latMax, b.lonMin), br = project(b.latMin, b.lonMax);
    var X0 = tl[0], Y0 = tl[1], X1 = br[0], Y1 = br[1];

    // --- Bakgrundsgeometri
    svg.appendChild(el("rect", { x: X0 - 4000, y: Y0 - 4000, width: X1 - X0 + 8000, height: Y1 - Y0 + 8000, "class": "land" }, SVGNS));
    GEO.parks.forEach(function (pk) { svg.appendChild(el("path", { d: smoothPath(pk.ring, true), "class": "park" }, SVGNS)); });
    svg.appendChild(el("path", { d: smoothPath(GEO.river, true), "class": "water" }, SVGNS));
    GEO.canals.forEach(function (c) { svg.appendChild(el("path", { d: smoothPath(c, false), "class": "canal", "stroke-width": 30 }, SVGNS)); });
    GEO.roads.forEach(function (r) {
      svg.appendChild(el("path", { d: smoothPath(r.pts, false), "class": "road-edge", "stroke-width": r.major ? 30 : 20 }, SVGNS));
    });
    GEO.roads.forEach(function (r) {
      svg.appendChild(el("path", { d: smoothPath(r.pts, false), "class": "road" + (r.major ? " major" : ""), "stroke-width": r.major ? 20 : 12 }, SVGNS));
    });

    // --- Överlägg: etiketter, min position, nålar
    var items = [];
    GEO.labels.forEach(function (l) {
      var node = el("span", { "class": "map-label" + (l.water ? " water" : "") + (l.poi ? " poi" : "") + (l.park ? " park" : "") });
      node.textContent = l.text;
      overlay.appendChild(node);
      var xy = project(l.lat, l.lon);
      items.push({ node: node, x: xy[0], y: xy[1], kind: l.poi || l.water ? "poi" : "district" });
    });

    var me = { lat: window.SCV_DEMO_POSITION.lat, lon: window.SCV_DEMO_POSITION.lon, label: "Du (demo)" };
    var meDot = el("span", { "class": "me" });
    var meLabel = el("span", { "class": "me-label" });
    overlay.appendChild(meDot);
    overlay.appendChild(meLabel);
    var meItems = [{ node: meDot }, { node: meLabel }];
    function placeMe() {
      var xy = project(me.lat, me.lon);
      meItems.forEach(function (it) { it.x = xy[0]; it.y = xy[1]; });
      meLabel.textContent = me.label;
    }
    meItems.forEach(function (it) { items.push(it); });
    placeMe();

    var batteryIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="4" width="11" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="13" y="6.5" width="1.8" height="3" rx=".6" fill="currentColor"/><rect x="3.5" y="6" width="6" height="4" rx="1" fill="currentColor"/></svg>';

    // --- Tid: ett exempelläge (fredag 22:00) eller viewerns klocka
    var clockMode = "demo";
    function hourNow() {
      if (clockMode === "demo") return 22;
      var d = new Date();
      return d.getHours() + d.getMinutes() / 60;
    }
    function isOpen(st) {
      var h = hourNow(), o = st.hours[0], c = st.hours[1];
      return c > o ? (h >= o && h < c) : (h >= o || h < c);
    }
    function stateOf(st) {
      if (!isOpen(st)) return "closed";
      if (st.available === 0) return "empty";
      if (st.available <= 2) return "low";
      return "ok";
    }
    function pillText(st, s) {
      if (s === "closed") return "Stängt";
      if (s === "empty") return "Tom just nu";
      return st.available + (st.available === 1 ? " ledig" : " lediga");
    }
    function openText(st) {
      return isOpen(st) ? "Öppet till " + pad2(st.hours[1]) + ":00" : "Stängt · öppnar " + pad2(st.hours[0]) + ":00";
    }

    var pins = {};
    STATIONS.forEach(function (st) {
      var xy = project(st.lat, st.lon);
      st.x = xy[0]; st.y = xy[1];
      var pin = el("button", { type: "button", "class": "pin", "aria-pressed": "false" });
      pin.innerHTML = '<span class="head"><span class="inner">' + batteryIcon + '<span class="n"></span></span></span><span class="stem"></span>';
      pin.addEventListener("click", function (e) { e.stopPropagation(); select(st.id, true); });
      overlay.appendChild(pin);
      pins[st.id] = pin;
      items.push({ node: pin, x: st.x, y: st.y, station: st });
    });

    // --- Vy och rendering
    var W = 1, H = 1;
    var view = { cx: 0, cy: 0, w: 4000 };
    var MIN_W = 500, MAX_W = 7000;

    function viewH() { return view.w * H / W; }
    function clampView() {
      view.w = Math.max(MIN_W, Math.min(MAX_W, view.w));
      view.cx = Math.max(X0, Math.min(X1, view.cx));
      view.cy = Math.max(Y0, Math.min(Y1, view.cy));
    }
    function render() {
      clampView();
      var h = viewH();
      var vx = view.cx - view.w / 2, vy = view.cy - h / 2;
      svg.setAttribute("viewBox", vx + " " + vy + " " + view.w + " " + h);
      var sx = W / view.w;
      var showDistricts = view.w < 5200;
      var blockers = [];
      items.forEach(function (it) {
        it.px = (it.x - vx) * sx;
        it.py = (it.y - vy) * sx;
        if (it.hidden) { it.node.style.display = "none"; return; }
        it.node.style.left = it.px.toFixed(1) + "px";
        it.node.style.top = it.py.toFixed(1) + "px";
        if (it.station) blockers.push([it.px - 20, it.py - 46, it.px + 20, it.py + 2]);
        if (it.node === meDot) blockers.push([it.px - 34, it.py - 12, it.px + 34, it.py + 30]);
      });
      // Göm etiketter som krockar med nålar, så att nålarna alltid går att läsa
      items.forEach(function (it) {
        if (!it.kind) return;
        if (it.kind === "district" && !showDistricts) { it.node.style.display = "none"; return; }
        it.node.style.display = "";
        if (!it.w) { it.w = it.node.offsetWidth; it.h = it.node.offsetHeight; }
        var r = [it.px - it.w / 2 - 2, it.py - it.h / 2 - 2, it.px + it.w / 2 + 2, it.py + it.h / 2 + 2];
        var hit = blockers.some(function (q) { return r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]; });
        it.node.style.display = hit ? "none" : "";
      });
    }
    function measure() {
      var r = mapEl.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      W = r.width; H = r.height;
      return true;
    }
    function fitStations() {
      var xs = STATIONS.map(function (s) { return s.x; }), ys = STATIONS.map(function (s) { return s.y; });
      var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
      var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
      view.cx = (minX + maxX) / 2;
      view.cy = (minY + maxY) / 2 + 60;
      view.w = Math.max((maxX - minX) * 1.18, (maxY - minY) * 1.35 * W / H);
      if (W < 600) {
        // Smal skärm: börja närmare, kring stationerna inom 1,6 km
        var near = STATIONS.filter(function (s) { return haversine(me, s) < 1600; });
        view.cx = near.reduce(function (a, s) { return a + s.x; }, 0) / near.length;
        view.cy = near.reduce(function (a, s) { return a + s.y; }, 0) / near.length + 80;
        view.w = 2600;
      }
    }
    var fitted = false;
    function resize() {
      if (!measure()) return;
      if (!fitted) { fitStations(); fitted = true; }
      render();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(mapEl);
    window.addEventListener("resize", resize);
    onShowGaster.push(function () { requestAnimationFrame(resize); });

    var anim = null;
    function animateTo(target, ms) {
      if (anim) cancelAnimationFrame(anim);
      if (reduceMotion || !ms) { view.cx = target.cx; view.cy = target.cy; view.w = target.w; render(); return; }
      var start = performance.now(), from = { cx: view.cx, cy: view.cy, w: view.w };
      function step(t) {
        var k = Math.min(1, (t - start) / ms);
        var e = 1 - Math.pow(1 - k, 3);
        view.cx = from.cx + (target.cx - from.cx) * e;
        view.cy = from.cy + (target.cy - from.cy) * e;
        view.w = from.w + (target.w - from.w) * e;
        render();
        if (k < 1) anim = requestAnimationFrame(step);
      }
      anim = requestAnimationFrame(step);
    }
    function zoomAt(factor, px, py, smooth) {
      var h = viewH();
      var wx = view.cx - view.w / 2 + (px / W) * view.w;
      var wy = view.cy - h / 2 + (py / H) * h;
      var nw = Math.max(MIN_W, Math.min(MAX_W, view.w * factor));
      var nh = nw * H / W;
      var target = { w: nw, cx: wx - (px / W - 0.5) * nw, cy: wy - (py / H - 0.5) * nh };
      animateTo(target, smooth ? 220 : 0);
    }

    // --- Dra, nyp och zooma
    var pointers = {};
    var lastPinch = null;
    function pointerCount() { return Object.keys(pointers).length; }
    mapEl.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button, a")) return;
      mapEl.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      mapEl.classList.add("dragging");
      lastPinch = null;
    });
    mapEl.addEventListener("pointermove", function (e) {
      var p = pointers[e.pointerId];
      if (!p) return;
      var n = pointerCount();
      if (n === 1) {
        var dx = e.clientX - p.x, dy = e.clientY - p.y;
        view.cx -= dx * view.w / W;
        view.cy -= dy * view.w / W;
        render();
      }
      p.x = e.clientX; p.y = e.clientY;
      if (n === 2) {
        var ids = Object.keys(pointers), a = pointers[ids[0]], c = pointers[ids[1]];
        var dist = Math.hypot(a.x - c.x, a.y - c.y);
        var r = mapEl.getBoundingClientRect();
        var mx = (a.x + c.x) / 2 - r.left, my = (a.y + c.y) / 2 - r.top;
        if (lastPinch) zoomAt(lastPinch / dist, mx, my, false);
        lastPinch = dist;
      }
    });
    function endPointer(e) {
      delete pointers[e.pointerId];
      lastPinch = null;
      if (!pointerCount()) mapEl.classList.remove("dragging");
    }
    mapEl.addEventListener("pointerup", endPointer);
    mapEl.addEventListener("pointercancel", endPointer);
    mapEl.addEventListener("dblclick", function (e) {
      if (e.target.closest("button, a")) return;
      var r = mapEl.getBoundingClientRect();
      zoomAt(0.5, e.clientX - r.left, e.clientY - r.top, true);
    });
    var wheelHintAt = 0;
    mapEl.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        var r = mapEl.getBoundingClientRect();
        zoomAt(Math.exp(e.deltaY * 0.004), e.clientX - r.left, e.clientY - r.top, false);
      } else if (Date.now() - wheelHintAt > 4000) {
        wheelHintAt = Date.now();
        toast("Håll in Ctrl eller ⌘ och scrolla för att zooma");
      }
    }, { passive: false });

    $("#zoom-in").addEventListener("click", function () { zoomAt(0.6, W / 2, H / 2, true); });
    $("#zoom-out").addEventListener("click", function () { zoomAt(1 / 0.6, W / 2, H / 2, true); });

    var toastTimer = null;
    function toast(msg) {
      toastEl.textContent = msg;
      toastEl.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2800);
    }

    function centerOnMe() {
      var xy = project(me.lat, me.lon);
      animateTo({ cx: xy[0], cy: xy[1], w: Math.min(view.w, 1800) }, 350);
    }
    $("#locate").addEventListener("click", function () {
      if (!navigator.geolocation) {
        toast("Platstjänster saknas. Demon utgår från Brunnsparken.");
        return centerOnMe();
      }
      navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = pos.coords.latitude, lon = pos.coords.longitude;
        if (lat < b.latMin || lat > b.latMax || lon < b.lonMin || lon > b.lonMax) {
          toast("Du verkar inte vara i centrala Göteborg. Demon utgår från Brunnsparken.");
        } else {
          me.lat = lat; me.lon = lon; me.label = "Du";
          placeMe();
          refresh();
        }
        centerOnMe();
      }, function () {
        toast("Kunde inte hämta din plats. Demon utgår från Brunnsparken.");
        centerOnMe();
      }, { timeout: 6000, maximumAge: 60000 });
    });

    // --- Lista, filter och detaljkort
    var filters = { open: false, avail: false };
    var selected = null;

    function visibleStations() {
      return STATIONS.filter(function (st) {
        if (filters.open && !isOpen(st)) return false;
        if (filters.avail && !(isOpen(st) && st.available > 0)) return false;
        return true;
      }).sort(function (a, c) { return a.dist - c.dist; });
    }

    function refresh() {
      STATIONS.forEach(function (st) { st.dist = haversine(me, st); });
      var vis = visibleStations();
      var visIds = {};
      vis.forEach(function (st) { visIds[st.id] = true; });

      items.forEach(function (it) {
        if (!it.station) return;
        var st = it.station, s = stateOf(st), pin = it.node;
        it.hidden = !visIds[st.id];
        pin.dataset.state = s;
        pin.querySelector(".n").textContent = st.available;
        pin.setAttribute("aria-label", st.name + ", " + pillText(st, s) + ", " + openText(st).toLowerCase());
        pin.setAttribute("aria-pressed", String(st.id === selected));
      });

      countEl.textContent = vis.length + " av " + STATIONS.length + " stationer · närmast " + (me.label === "Du" ? "dig" : "Brunnsparken") + " först";
      listEl.innerHTML = "";
      if (!vis.length) {
        var empty = el("li", { "class": "list-empty" });
        empty.textContent = "Inga stationer matchar filtret. Ta bort ett filter för att se fler.";
        listEl.appendChild(empty);
      }
      vis.forEach(function (st) {
        var s = stateOf(st);
        var li = el("li");
        var btn = el("button", { type: "button", "aria-pressed": String(st.id === selected) });
        btn.innerHTML =
          '<span class="name"></span><span class="dist">' + distText(st.dist) + '</span>' +
          '<span class="sub"></span><span class="avail"><span class="pill" data-state="' + s + '">' + pillText(st, s) + '</span></span>';
        btn.querySelector(".name").textContent = st.name;
        btn.querySelector(".sub").textContent = st.area + " · " + openText(st);
        btn.addEventListener("click", function () { select(st.id, true); });
        li.appendChild(btn);
        listEl.appendChild(li);
      });

      renderDetail();
      if (W > 1) render();
    }

    function renderDetail() {
      var st = STATIONS.filter(function (x) { return x.id === selected; })[0];
      if (!st) { detailEl.hidden = true; detailEl.innerHTML = ""; return; }
      var s = stateOf(st);
      var free = st.slots - st.available;
      var slots = "";
      for (var i = 0; i < st.slots; i++) slots += '<span class="' + (i < st.available ? "full" : "") + '"></span>';
      var walk = Math.max(1, Math.round(st.dist / 80));
      var dirUrl = "https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" + st.lat + "," + st.lon;
      detailEl.innerHTML =
        '<div class="detail-head"><div><h3></h3><span class="id"></span></div>' +
        '<span class="pill" data-state="' + s + '">' + pillText(st, s) + '</span></div>' +
        '<div style="display:grid;gap:6px"><div class="field-top small"><span class="muted">Powerbanks i stationen</span>' +
        '<span class="mono">' + st.available + ' av ' + st.slots + '</span></div><div class="slots" aria-hidden="true">' + slots + '</div></div>' +
        '<dl class="detail-meta">' +
        '<dt>Öppettider</dt><dd>' + pad2(st.hours[0]) + ':00–' + pad2(st.hours[1]) + ':00 · ' + (isOpen(st) ? "öppet" : "stängt") + '</dd>' +
        '<dt>Avstånd</dt><dd>' + distText(st.dist) + ' · ca ' + walk + ' min promenad</dd>' +
        '<dt>Lämna här</dt><dd>' + free + (free === 1 ? " ledig plats" : " lediga platser") + '</dd>' +
        '</dl>' +
        '<div class="detail-actions"><a class="btn btn-primary btn-small" target="_blank" rel="noopener" href="' + dirUrl + '">Vägbeskrivning</a>' +
        '<button type="button" class="btn btn-ghost btn-small" data-close>Stäng</button></div>';
      detailEl.querySelector("h3").textContent = st.name;
      detailEl.querySelector(".id").textContent = st.id + " · " + st.street + ", " + st.area;
      detailEl.querySelector("[data-close]").addEventListener("click", function () { select(null); });
      detailEl.hidden = false;
    }

    function select(id, pan) {
      selected = id;
      refresh();
      var st = STATIONS.filter(function (x) { return x.id === id; })[0];
      if (st && pan) {
        var w = Math.min(view.w, 2600);
        animateTo({ cx: st.x, cy: st.y - viewH() * 0.05, w: w }, 380);
      }
    }

    function bindChip(id, key) {
      var chip = document.getElementById(id);
      chip.addEventListener("click", function () {
        filters[key] = !filters[key];
        chip.setAttribute("aria-pressed", String(filters[key]));
        refresh();
      });
    }
    bindChip("f-open", "open");
    bindChip("f-avail", "avail");

    $$("[data-clock]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        clockMode = btn.dataset.clock;
        $$("[data-clock]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === btn)); });
        refresh();
      });
    });

    refresh();
    resize();
  }

  /* =========================================================
     Kalkylator för barer
     ========================================================= */
  function initCalc() {
    var form = document.getElementById("calc");
    if (!form) return;
    var PRICE = 40, SHARE = 0.25;
    var inputs = {
      rentals: $("#c-rentals"), days: $("#c-days"), extra: $("#c-extra"), ticket: $("#c-ticket")
    };
    function update() {
      var r = +inputs.rentals.value, d = +inputs.days.value, e = +inputs.extra.value / 100, t = +inputs.ticket.value;
      var count = r * d;
      var gross = count * PRICE;
      var share = gross * SHARE;
      var extraBuys = count * e;
      var extra = extraBuys * t;
      var total = share + extra;
      $("#o-rentals").textContent = r + " st";
      $("#o-days").textContent = d + " dagar";
      $("#o-extra").textContent = Math.round(e * 100) + " %";
      $("#o-ticket").textContent = t + " kr";
      $("#r-count").textContent = fmt.format(count) + " st";
      $("#r-gross").textContent = kr(gross);
      $("#r-share").textContent = kr(share);
      $("#r-extra").textContent = kr(extra);
      $("#r-extra-sub").textContent = fmt.format(extraBuys) + " extra köp à " + t + " kr";
      $("#r-total").textContent = kr(total);
      $("#r-year").textContent = kr(total * 12);
    }
    Object.keys(inputs).forEach(function (k) { inputs[k].addEventListener("input", update); });
    update();
  }

  /* =========================================================
     Intresseformulär (demo, skickar inget)
     ========================================================= */
  function initLeadForm() {
    var form = document.getElementById("lead-form");
    if (!form) return;
    var ok = document.getElementById("lead-ok"), err = document.getElementById("lead-err");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bar = $("#l-bar").value.trim(), name = $("#l-name").value.trim(), contact = $("#l-contact").value.trim();
      ok.hidden = true;
      if (!bar || !contact) {
        err.textContent = "Fyll i barens namn och ett telefonnummer eller en e-postadress så att vi kan nå er.";
        err.hidden = false;
        (bar ? $("#l-contact") : $("#l-bar")).focus();
        return;
      }
      err.hidden = true;
      ok.textContent = "Tack" + (name ? ", " + name.split(" ")[0] : "") + "! Det här är en prototyp, så förfrågan för " + bar +
        " skickades inte. I den riktiga versionen hör vi av oss inom en arbetsdag.";
      ok.hidden = false;
    });
  }

  drawQr();
  drawSlots();
  animateHeroBattery();
  initMap();
  initCalc();
  initLeadForm();
  initialView();
})();
