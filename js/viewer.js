/*
  What's up? (Aakash ma K chha?) — small page helpers (AK_UI) and the full-screen viewer (AK_VIEWER)
  The viewer shows a large version at once, then swaps in the original file when the
  browser can show it, so zooming in reaches the real pixels.
*/
(function (root) {
  'use strict';
  var CORE = root.AK_CORE, SRC = root.AK_SOURCES;
  var doc = root.document;

  /* ---------------- helpers shared with app.js ---------------- */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) { return /^https?:\/\/[^\s"'<>]+$/i.test(u || '') ? u : null; }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    var ym = /^(\d{4})-(\d{2})$/.exec(iso || '');
    if (ym) { return MONTHS[+ym[2] - 1] + ' ' + ym[1]; }
    if (!m) { return iso || ''; }
    return (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1];
  }
  function fmtBytes(b) {
    if (!b) { return null; }
    if (b >= 1e9) { return (b / 1e9).toFixed(1) + ' GB'; }
    if (b >= 1e6) { return (b / 1e6).toFixed(b >= 1e8 ? 0 : 1) + ' MB'; }
    return Math.max(1, Math.round(b / 1e3)) + ' KB';
  }
  function fmtMP(rec) {
    var mp = CORE.megapixels(rec);
    if (mp == null) { return null; }
    return mp >= 10 ? Math.round(mp) + ' MP' : mp >= 1 ? mp.toFixed(1) + ' MP' : (mp * 1000).toFixed(0) + ' thousand pixels';
  }
  function fmtSize(rec) { return rec.width && rec.height ? rec.width.toLocaleString('en-US') + ' × ' + rec.height.toLocaleString('en-US') + ' pixels' : null; }
  var CENTERS = {
    JPL: 'Jet Propulsion Laboratory (JPL)', GSFC: 'Goddard Space Flight Center', MSFC: 'Marshall Space Flight Center',
    ARC: 'Ames Research Center', JSC: 'Johnson Space Center', KSC: 'Kennedy Space Center', HQ: 'NASA Headquarters',
    LARC: 'Langley Research Center', GRC: 'Glenn Research Center', AFRC: 'Armstrong Flight Research Center',
    SSC: 'Stennis Space Center', 'STScI (Webb)': 'Space Telescope Science Institute (Webb)', STScI: 'Space Telescope Science Institute', WSTF: 'White Sands Test Facility', MAF: 'Michoud Assembly Facility'
  };
  function centerName(c) { return CENTERS[c] ? CENTERS[c] + (CENTERS[c].indexOf(c) < 0 ? ' (' + c + ')' : '') : c; }
  var toastTimer = null;
  function toast(msg) {
    var t = doc.getElementById('toast');
    if (!t) { return; }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function copyText(text) {
    function fallback() {
      var ta = doc.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'offscreen';
      doc.body.appendChild(ta); ta.select();
      var ok = false; try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      doc.body.removeChild(ta);
      return ok;
    }
    if (root.navigator && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallback(); });
    }
    return Promise.resolve(fallback());
  }
  var NS = 'Not provided by source';

  root.AK_UI = { esc: esc, safeUrl: safeUrl, fmtDate: fmtDate, fmtBytes: fmtBytes, fmtMP: fmtMP, fmtSize: fmtSize, centerName: centerName, toast: toast, copyText: copyText, NOT_PROVIDED: NS };

  /* ---------------- viewer ---------------- */
  var box, stage, img, loadingEl, resEl, info, titleEl, pctEl, capEl;
  var V = { list: [], i: 0, s: 1, tx: 0, ty: 0, fitW: 0, fitH: 0, natW: 0, natH: 0, sw: 0, sh: 0, token: 0, infoOpen: false, lastFocus: null, onNav: null };

  function friendly(rec) {
    var f = rec.format || '';
    return /^(jpg|png|gif|webp)$/.test(f) && (!rec.bytes || rec.bytes <= 40e6);
  }

  function measure() {
    var r = stage.getBoundingClientRect();
    V.sw = r.width; V.sh = r.height;
  }
  function fitScale() { return Math.min(V.sw / V.natW, V.sh / V.natH, 1); }
  function layout(keepView) {
    if (!V.natW || !V.natH) { return; }
    var oldFitW = V.fitW, cx, cy, rel;
    if (keepView && oldFitW) { // keep the same point in the middle after a resize
      cx = (V.sw / 2 - V.tx) / (V.fitW * V.s); cy = (V.sh / 2 - V.ty) / (V.fitH * V.s); rel = V.s;
    }
    measure();
    var f = fitScale();
    V.fitW = V.natW * f; V.fitH = V.natH * f;
    img.style.width = V.fitW + 'px';
    img.style.height = V.fitH + 'px';
    if (keepView && oldFitW) {
      V.s = rel; V.tx = V.sw / 2 - cx * V.fitW * V.s; V.ty = V.sh / 2 - cy * V.fitH * V.s;
    } else { V.s = 1; V.tx = (V.sw - V.fitW) / 2; V.ty = (V.sh - V.fitH) / 2; }
    clamp(); apply();
  }
  function maxScale() { return Math.max(4, (V.natW / V.fitW) * 2); }
  function clamp() {
    var w = V.fitW * V.s, h = V.fitH * V.s;
    V.tx = w <= V.sw ? (V.sw - w) / 2 : Math.min(0, Math.max(V.sw - w, V.tx));
    V.ty = h <= V.sh ? (V.sh - h) / 2 : Math.min(0, Math.max(V.sh - h, V.ty));
  }
  function apply() {
    var t = 'translate(' + V.tx.toFixed(1) + 'px,' + V.ty.toFixed(1) + 'px) scale(' + V.s.toFixed(4) + ')';
    img.style.transform = t; img.style.webkitTransform = t;
    pctEl.textContent = V.natW ? Math.round(V.fitW * V.s / V.natW * 100) + '%' : '';
    box.classList.toggle('zoomed', V.s > 1.01);
  }
  function zoomAt(ns, px, py) {
    ns = Math.max(1, Math.min(maxScale(), ns));
    var k = ns / V.s;
    V.tx = px - (px - V.tx) * k; V.ty = py - (py - V.ty) * k; V.s = ns;
    clamp(); apply();
  }
  function zoomCenter(f) { zoomAt(V.s * f, V.sw / 2, V.sh / 2); }
  function fit() { V.s = 1; clamp(); apply(); }
  function oneToOne() { zoomAt(V.natW / V.fitW, V.sw / 2, V.sh / 2); }

  function setRes(text) { resEl.textContent = text || ''; resEl.hidden = !text; }

  function load() {
    var rec = V.list[V.i];
    if (!rec) { return; }
    var tok = ++V.token;
    titleEl.textContent = rec.title;
    if (V.present) { renderCaption(); }
    doc.getElementById('vPrev').disabled = V.i <= 0;
    doc.getElementById('vNext').disabled = V.i >= V.list.length - 1;
    V.natW = rec.width || 0; V.natH = rec.height || 0; V.fitW = 0;
    img.alt = rec.title;
    img.classList.add('v-hide');
    loadingEl.hidden = false;
    setRes('');
    if (V.infoOpen) { renderInfo(rec); }
    var first = safeUrl(rec.previewUrl) || safeUrl(rec.mediumUrl) || safeUrl(rec.thumbUrl);
    img.onload = function () {
      if (tok !== V.token) { return; }
      if (!V.natW || !V.natH || Math.abs(V.natW / V.natH - img.naturalWidth / img.naturalHeight) > 0.02) {
        V.natW = img.naturalWidth; V.natH = img.naturalHeight; // source gave no size, or a different shape
      }
      if (!V.fitW) { layout(false); }
      img.classList.remove('v-hide');
      loadingEl.hidden = true;
      img.onload = null;
      upgrade(rec, tok);
    };
    img.onerror = function () {
      if (tok !== V.token) { return; }
      loadingEl.hidden = false;
      loadingEl.textContent = 'The image could not be loaded from the source. Use "Open original" in Details to try the file directly.';
    };
    loadingEl.textContent = 'Loading the image…';
    img.src = first || '';
    preloadNeighbours();
  }

  function upgrade(rec, tok) {
    var orig = safeUrl(rec.originalUrl);
    var shown = img.currentSrc || img.src;
    if (!orig || orig === shown) { setRes(describeShown(rec, true)); return; }
    if (!friendly(rec)) { setRes(describeShown(rec, false)); return; }
    setRes('Loading the original file' + (rec.bytes ? ' (' + fmtBytes(rec.bytes) + ')' : '') + '…');
    var pre = new Image();
    pre.onload = function () {
      if (tok !== V.token) { return; }
      img.src = orig;
      if (!rec.width) { // APOD gives no size: take it from the file
        var keep = V.s > 1.01;
        V.natW = pre.naturalWidth; V.natH = pre.naturalHeight; layout(keep);
      }
      setRes(describeShown(rec, true, pre.naturalWidth, pre.naturalHeight));
    };
    pre.onerror = function () { if (tok === V.token) { setRes('The original file did not load. You are seeing a smaller version from the same source.'); } };
    pre.src = orig;
  }
  function describeShown(rec, isOriginal, w, h) {
    var size = fmtSize(rec) || (w && h ? w.toLocaleString('en-US') + ' × ' + h.toLocaleString('en-US') + ' pixels' : null);
    if (isOriginal) { return 'Showing the original file' + (size ? ', ' + size : '') + '.'; }
    return 'Showing the largest version a browser can display. The original' + (rec.format ? ' (' + rec.format.toUpperCase() + (rec.bytes ? ', ' + fmtBytes(rec.bytes) : '') + ')' : '') + ' opens from Details.';
  }
  function preloadNeighbours() {
    [V.i + 1, V.i - 1].forEach(function (j) {
      var r = V.list[j];
      if (r && safeUrl(r.previewUrl)) { var p = new Image(); p.src = r.previewUrl; }
    });
  }

  function go(d) {
    var j = V.i + d;
    if (j < 0 || j >= V.list.length) { return; }
    V.i = j; load();
    if (V.onNav) { V.onNav(V.i); }
  }

  /* ---------------- details panel ---------------- */
  function row(label, value, raw) {
    var v = value == null || value === '' || (Array.isArray(value) && !value.length) ? '<span class="ns">' + NS + '</span>' : (raw ? value : esc(value));
    return '<dt>' + esc(label) + '</dt><dd>' + v + '</dd>';
  }
  function link(url, text) {
    var u = safeUrl(url);
    return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>' : esc(text);
  }
  function renderInfo(rec) {
    var src = SRC.byId[rec.sourceId] || {};
    var h = '<h2 class="vi-title">' + esc(rec.title) + '</h2>';
    h += '<div class="vi-actions">';
    h += link(rec.sourceUrl, rec.sourceUrlIsFile ? 'Open image at source' : 'Open source page').replace('<a ', '<a class="btn" ');
    if (safeUrl(rec.originalUrl) && rec.originalUrl !== rec.sourceUrl) { h += link(rec.originalUrl, 'Open original').replace('<a ', '<a class="btn" '); }
    h += '<button type="button" class="btn" data-act="download">Download</button>';
    h += '<button type="button" class="btn" data-act="credit">Copy credit</button>';
    h += '<button type="button" class="btn" data-act="copy">Copy link</button>';
    h += '</div>';
    var seeing = seeingNote(rec, V.entry);
    if (seeing.length) {
      h += '<section class="vi-seeing"><h3>What you are seeing</h3>' + seeing.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</section>';
    }

    h += '<section><h3>Source</h3><dl>';
    h += row('Source', link(src.homepage, rec.sourceName), true);
    h += row(rec.sourceUrlIsFile ? 'Image file' : 'Source page', safeUrl(rec.sourceUrl) ? link(rec.sourceUrl, rec.sourceUrl.replace(/^https?:\/\//, '')) : null, true);
    (rec.otherPages || []).forEach(function (p) { h += row('Also see', link(p.url, p.name), true); });
    h += row('Credit', rec.credit);
    if (rec.sourceId === 'nasa-ivl') {
      h += row('NASA centre', rec.center ? centerName(rec.center) : null);
      if (rec.photographer && rec.photographer !== rec.credit) { h += row('Photographer', rec.photographer); }
      if (rec.album) { h += row('Album', rec.album); }
    }
    if (rec.alsoAt && rec.alsoAt.length) {
      h += row('Also available from', rec.alsoAt.map(function (a) { return link(a.url, a.name); }).join(', '), true);
    }
    h += '</dl></section>';

    h += '<section><h3>Dates</h3><dl>';
    var note;
    if (rec.dateRows && rec.dateRows.length) {
      rec.dateRows.forEach(function (d) { h += row(d.label, d.value ? fmtDate(d.value) : (d.text || null)); });
      note = rec.dateNote || '';
    } else if (rec.sourceId === 'apod') {
      h += row('Published on APOD', rec.dates.published ? fmtDate(rec.dates.published) : null);
      note = 'APOD gives the day the picture was featured. The photo may have been taken earlier.';
    } else {
      h += row('Date created (NASA library)', rec.dates.created ? fmtDate(rec.dates.created) : null);
      note = 'The library calls this "date created". For telescope images it is usually the release date, but the library does not say, so it is shown under its own name.';
    }
    h += row('Date the observation was made', null);
    if (rec.sortDateLabel) { note += (note ? ' ' : '') + 'Sorted by: ' + rec.sortDateLabel + '.'; }
    h += '</dl><p class="small muted">' + esc(note) + '</p></section>';

    h += '<section><h3>Image</h3><dl>';
    h += row('Image type', '<strong>' + esc(CORE.CLASS_LABEL[rec.cls]) + '</strong>. ' + esc(CORE.CLASS_HELP[rec.cls]) + (rec.cls !== 'unstated' ? ' <span class="muted">(' + esc(rec.clsBasis) + ')</span>' : ''), true);
    h += row('Light', rec.bands.length ? rec.bands.map(CORE.bandName).join(', ') : null);
    h += row('Mission or telescope', rec.missions.length ? rec.missions.map(CORE.missionName).join(', ') : null);
    h += row('Size', fmtSize(rec) ? fmtSize(rec) + ' (' + fmtMP(rec) + ')' : null);
    h += row('Original file', rec.format ? rec.format.toUpperCase() + (rec.bytes ? ', ' + fmtBytes(rec.bytes) : '') : null);
    h += '</dl></section>';

    if (rec.description) {
      h += '<section><h3>Description</h3><div class="vi-desc">' +
        esc(rec.description).split(/\n{2,}|\r\n\r\n/).map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div></section>';
    }

    h += '<section><h3>Using it</h3><p>' + esc(rec.rights.text) + '</p>' +
      (safeUrl(rec.rights.url) ? '<p>' + link(rec.rights.url, rec.rights.linkName || (rec.sourceId === 'apod' ? 'APOD home page' : 'NASA image use guidelines')) + '</p>' : '') + '</section>';
    info.innerHTML = h;
  }

  // A short, plain note for a class: what the object is, how the picture was made, and the light it shows.
  function firstSentences(t, n) {
    var parts = String(t || '').match(/[^.!?]+[.!?]+(\s|$)/g) || [String(t || '')];
    return parts.slice(0, n).join('').trim();
  }
  function seeingNote(rec, entry) {
    var out = [];
    if (entry && entry.d) { out.push(entry.n + ': ' + firstSentences(entry.d, 2)); }
    var bands = (rec.bands || []).filter(function (b) { return b !== 'visible'; });
    if (bands.length) {
      out.push('This picture records ' + bands.map(CORE.bandName).join(' and ') + ' light, which human eyes cannot see. The colours stand for different wavelengths: they are a code, not what you would see by eye.');
    } else if (rec.cls === 'enhanced') {
      out.push('The colours were changed or assigned to bring out detail, so they are not what you would see by eye.');
    } else if (rec.cls && rec.cls !== 'unstated' && CORE.CLASS_HELP[rec.cls]) {
      out.push(CORE.CLASS_HELP[rec.cls]);
    }
    if (entry && entry.l) { out.push('Look for ' + entry.l.replace(/^[A-Z]/, function (c) { return c.toLowerCase(); }).replace(/\.?$/, '.')); }
    return out;
  }
  function creditLine(rec) {
    var day = rec.sortDate ? ' (' + String(rec.sortDate).slice(0, 4) + ')' : '';
    return rec.title + '. Credit: ' + (rec.credit || rec.sourceName) + '. Source: ' + rec.sourceName + day + ', ' + (safeUrl(rec.sourceUrl) || safeUrl(rec.originalUrl) || '') + '.';
  }

  /* Present: the picture alone, full screen, for a class. Controls come back when the pointer moves. */
  var presentTimer = null;
  function fsElement() { return doc.fullscreenElement || doc.webkitFullscreenElement || null; }
  function setPresent(on) {
    V.present = on;
    box.classList.toggle('presenting', on);
    doc.getElementById('vPresent').setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) {
      if (V.infoOpen) { toggleInfo(false); }
      var req = box.requestFullscreen || box.webkitRequestFullscreen;
      if (req && !fsElement()) { try { var pr = req.call(box); if (pr && pr.catch) { pr.catch(function () { /* stays in page-wide view */ }); } } catch (e) { /* ignore */ } }
      renderCaption();
      wake();
    } else {
      var ex = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (fsElement() && ex) { try { ex.call(doc); } catch (e) { /* ignore */ } }
      box.classList.remove('calm');
      capEl.hidden = true;
    }
    setTimeout(function () { layout(true); }, 60);
  }
  function wake() {
    if (!V.present) { return; }
    box.classList.remove('calm');
    clearTimeout(presentTimer);
    presentTimer = setTimeout(function () { if (V.present) { box.classList.add('calm'); } }, 2500);
  }
  function renderCaption() {
    var rec = V.list[V.i];
    if (!V.present || !rec) { capEl.hidden = true; return; }
    capEl.textContent = (V.entry ? V.entry.n + ' · ' : '') + (rec.credit || rec.sourceName);
    capEl.hidden = false;
  }

  function download(rec) {
    var url = safeUrl(rec.originalUrl);
    if (!url) { return; }
    var base = rec.sourceId === 'nasa-science' ? 'nasa-science-' + rec.sourceRecordId : String(rec.sourceRecordId || 'image').replace(/^File:/, '').replace(/\.(jpe?g|png|gif|webp|tiff?)$/i, '');
    var name = base.replace(/[^\w.-]+/g, '_').slice(0, 80) + '.' + (rec.format || 'jpg');
    function openTab() {
      var w = root.open(url, '_blank', 'noopener');
      toast(w === null ? 'Your browser blocked the new tab. Use "Open original" instead.' : 'The file opened in a new tab. Save it from there.');
    }
    if (!friendly(rec) || typeof fetch === 'undefined' || !root.URL || !URL.createObjectURL) { openTab(); return; }
    toast('Preparing the download…');
    fetch(url, { mode: 'cors' }).then(function (r) {
      if (!r.ok) { throw new Error('http'); }
      return r.blob();
    }).then(function (blob) {
      var a = doc.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      toast('Downloaded ' + name);
    }).catch(openTab);
  }

  function toggleInfo(force) {
    V.infoOpen = typeof force === 'boolean' ? force : !V.infoOpen;
    info.hidden = !V.infoOpen;
    box.classList.toggle('info-open', V.infoOpen);
    doc.getElementById('vInfoBtn').setAttribute('aria-pressed', V.infoOpen ? 'true' : 'false');
    if (V.infoOpen) { renderInfo(V.list[V.i]); info.scrollTop = 0; }
    setTimeout(function () { layout(true); }, 0);
  }

  /* ---------------- pointer, touch, wheel, keys ---------------- */
  var pts = {}, pinch = null, drag = null, lastTap = 0, lastToggle = 0;
  function local(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function ptsList() { return Object.keys(pts).map(function (k) { return pts[k]; }); }

  function onDown(e) {
    if (e.button !== undefined && e.button > 0) { return; }
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pts[e.pointerId] = local(e);
    var l = ptsList();
    if (l.length === 2) {
      drag = null;
      pinch = { d: dist(l[0], l[1]), s: V.s, m: mid(l[0], l[1]) };
    } else if (l.length === 1) {
      drag = { x: l[0].x, y: l[0].y, tx: V.tx, ty: V.ty, t: Date.now(), moved: false };
    }
  }
  function onMove(e) {
    if (!pts[e.pointerId]) { return; }
    pts[e.pointerId] = local(e);
    var l = ptsList();
    if (pinch && l.length >= 2) {
      var m = mid(l[0], l[1]);
      var ns = Math.max(1, Math.min(maxScale(), pinch.s * dist(l[0], l[1]) / pinch.d));
      var k = ns / V.s;
      V.tx = m.x - (pinch.m.x - V.tx) * k + 0; V.ty = m.y - (pinch.m.y - V.ty) * k;
      V.s = ns; pinch.m = m; clamp(); apply();
    } else if (drag) {
      var dx = l[0].x - drag.x, dy = l[0].y - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; }
      if (V.s > 1.01) { V.tx = drag.tx + dx; V.ty = drag.ty + dy; clamp(); apply(); }
    }
  }
  function onUp(e) {
    var p = pts[e.pointerId];
    delete pts[e.pointerId];
    if (pinch) { if (ptsList().length < 2) { pinch = null; var r = ptsList()[0]; drag = r ? { x: r.x, y: r.y, tx: V.tx, ty: V.ty, t: Date.now(), moved: true } : null; } return; }
    if (!drag || !p) { return; }
    var dx = p.x - drag.x, dt = Date.now() - drag.t;
    if (V.s <= 1.01 && Math.abs(dx) > 60 && dt < 600 && e.pointerType !== 'mouse') { go(dx < 0 ? 1 : -1); drag = null; return; }
    if (!drag.moved && e.pointerType !== 'mouse') { // double tap
      if (Date.now() - lastTap < 320) { toggleZoom(p); lastTap = 0; } else { lastTap = Date.now(); }
    }
    drag = null;
  }
  function toggleZoom(p) { lastToggle = Date.now(); if (V.s > 1.05) { fit(); } else { zoomAt(Math.min(maxScale(), Math.max(2.5, V.natW / V.fitW)), p.x, p.y); } }
  function dist(a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) || 1; }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function onWheel(e) {
    e.preventDefault();
    var dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    var p = local(e);
    zoomAt(V.s * Math.exp(-dy * 0.0018), p.x, p.y);
  }
  function onKey(e) {
    if (box.hidden) { return; }
    var k = e.key;
    if (k === 'Escape') { if (V.present) { setPresent(false); } else if (V.infoOpen && root.innerWidth < 900) { toggleInfo(false); } else { close(); } e.preventDefault(); return; }
    wake();
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { return; }
    var zoomed = V.s > 1.01;
    if (k === 'ArrowRight') { if (zoomed) { V.tx -= 80; clamp(); apply(); } else { go(1); } }
    else if (k === 'ArrowLeft') { if (zoomed) { V.tx += 80; clamp(); apply(); } else { go(-1); } }
    else if (k === 'ArrowUp' && zoomed) { V.ty += 80; clamp(); apply(); }
    else if (k === 'ArrowDown' && zoomed) { V.ty -= 80; clamp(); apply(); }
    else if (k === '+' || k === '=') { zoomCenter(1.5); }
    else if (k === '-' || k === '_') { zoomCenter(1 / 1.5); }
    else if (k === '0') { fit(); }
    else if (k === '1') { oneToOne(); }
    else if (k === 'i' || k === 'I') { toggleInfo(); }
    else if (k === 'p' || k === 'P') { setPresent(!V.present); }
    else if (k === 'Tab') { trapTab(e); return; }
    else { return; }
    e.preventDefault();
  }
  function trapTab(e) {
    var f = box.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]');
    var vis = Array.prototype.filter.call(f, function (n) { return n.offsetParent !== null; });
    if (!vis.length) { return; }
    var first = vis[0], last = vis[vis.length - 1];
    if (e.shiftKey && doc.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && doc.activeElement === last) { first.focus(); e.preventDefault(); }
  }

  function open(list, index, opts) {
    opts = opts || {};
    V.list = list; V.i = index; V.onNav = opts.onNav || null; V.onClose = opts.onClose || null;
    V.objectName = opts.objectName || null; V.entry = opts.entry || null;
    V.lastFocus = doc.activeElement;
    box.hidden = false;
    doc.documentElement.classList.add('v-open');
    toggleInfo(root.innerWidth >= 1100 && V.infoOpen);
    measure();
    load();
    doc.getElementById('vClose').focus();
  }
  function close() {
    if (V.present) { setPresent(false); }
    box.hidden = true;
    doc.documentElement.classList.remove('v-open');
    V.token++;
    img.removeAttribute('src');
    if (V.onClose) { V.onClose(V.i); }
    if (V.lastFocus && V.lastFocus.focus) { try { V.lastFocus.focus(); } catch (e) { /* ignore */ } }
  }

  function init() {
    box = doc.getElementById('viewer'); stage = doc.getElementById('vStage'); img = doc.getElementById('vImg');
    loadingEl = doc.getElementById('vLoading'); resEl = doc.getElementById('vRes'); info = doc.getElementById('vInfo');
    titleEl = doc.getElementById('vTitle'); pctEl = doc.getElementById('vPct'); capEl = doc.getElementById('vCap');
    if (!box) { return; }
    doc.getElementById('vClose').addEventListener('click', close);
    doc.getElementById('vPrev').addEventListener('click', function () { go(-1); });
    doc.getElementById('vNext').addEventListener('click', function () { go(1); });
    doc.getElementById('vIn').addEventListener('click', function () { zoomCenter(1.5); });
    doc.getElementById('vOut').addEventListener('click', function () { zoomCenter(1 / 1.5); });
    doc.getElementById('vFit').addEventListener('click', fit);
    doc.getElementById('v1to1').addEventListener('click', oneToOne);
    doc.getElementById('vInfoBtn').addEventListener('click', function () { toggleInfo(); });
    doc.getElementById('vPresent').addEventListener('click', function () { setPresent(!V.present); });
    box.addEventListener('pointermove', wake);
    box.addEventListener('pointerdown', wake);
    var onFs = function () { if (V.present && !fsElement() && V.wasFs) { setPresent(false); } V.wasFs = !!fsElement(); };
    doc.addEventListener('fullscreenchange', onFs);
    doc.addEventListener('webkitfullscreenchange', onFs);
    info.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) { return; }
      var rec = V.list[V.i];
      if (b.getAttribute('data-act') === 'download') { download(rec); }
      if (b.getAttribute('data-act') === 'credit') {
        copyText(creditLine(rec)).then(function (ok) { toast(ok ? 'Credit line copied. Paste it under the picture in your slides.' : 'Could not copy. The credit is in Details.'); });
      }
      if (b.getAttribute('data-act') === 'copy') {
        copyText(rec.sourceUrl).then(function (ok) { toast(ok ? 'Link to the source copied.' : 'Could not copy. The link is in Details.'); });
      }
    });
    if (root.PointerEvent) {
      stage.addEventListener('pointerdown', onDown);
      stage.addEventListener('pointermove', onMove);
      stage.addEventListener('pointerup', onUp);
      stage.addEventListener('pointercancel', onUp);
    }
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('dblclick', function (e) { if (Date.now() - lastToggle < 600) { return; } toggleZoom(local(e)); }); // phones also send dblclick after a double tap
    doc.addEventListener('keydown', onKey);
    root.addEventListener('resize', function () { if (!box.hidden) { layout(true); } });
  }

  root.AK_VIEWER = { open: open, close: close, init: init, creditLine: creditLine, seeingNote: seeingNote, isOpen: function () { return box && !box.hidden; }, _state: V };
})(window);
