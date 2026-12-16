/*
  What's up? (Aakash ma K chha?) — the page: routing, search, gallery, filters, browse and index.
  Addresses use the query string so every search, filter and sort can be shared:
    ?o=m31            an object from the index
    ?q=words          what someone typed (resolved to an object when possible)
    ?q=words&text=1   a plain text search, labelled as lower confidence
    ?browse=galaxies  a category      ?index   A to Z      ?about   about the site
  Filters: src, typ, mis, band, ctr, fmt (comma lists), mp (minimum megapixels),
           y1, y2 (years), ill=1, evt=1, weak=1 (show hidden kinds), sort.
*/
(function () {
  'use strict';
  var LEARN = window.AK_LEARN || { FACTS: {}, PROMPTS: {} };
  var CAT = window.AK_CATALOG, CORE = window.AK_CORE, SRC = window.AK_SOURCES, UI = window.AK_UI, VIEW = window.AK_VIEWER;
  var esc = UI.esc;
  var NOW_Y = new Date().getFullYear();
  var NASA = SRC.byId['nasa-ivl'], APOD = SRC.byId.apod, SCIENCE = SRC.byId['nasa-science'];
  var PAGE = 48;           // cards added per step
  var THRESHOLD = 0.5;     // relevance needed to be shown without "weaker matches"
  var STRONG = 0.9;        // named in the title or keywords
  var ENOUGH_STRONG = 12;  // with this many strong matches, description-only mentions wait under "weaker matches"
  function $(id) { return document.getElementById(id); }
  function catName(id) { for (var i = 0; i < CAT.CATEGORIES.length; i++) { if (CAT.CATEGORIES[i].id === id) { return CAT.CATEGORIES[i].name; } } return ''; }
  function objHref(e) { return '?o=' + encodeURIComponent(e.id); }

  /* ---------------- query string ---------------- */
  function parseQS(s) {
    var o = {};
    String(s || '').replace(/^\?/, '').split('&').forEach(function (p) {
      if (!p) { return; }
      var i = p.indexOf('=');
      var k = i < 0 ? p : p.slice(0, i), v = i < 0 ? '' : p.slice(i + 1);
      try { o[decodeURIComponent(k.replace(/\+/g, ' '))] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) { /* bad escape: skip */ }
    });
    return o;
  }
  function buildQS(o) {
    var parts = [];
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (v === undefined || v === null || v === false || v === '') { return; }
      parts.push(encodeURIComponent(k) + (v === true ? '' : '=' + encodeURIComponent(v).replace(/%2C/g, ',').replace(/%20/g, '+').replace(/%2A/g, '*')));
    });
    return parts.length ? '?' + parts.join('&') : location.pathname;
  }
  function go(href, replace) {
    try { history[replace ? 'replaceState' : 'pushState'](null, '', href); } catch (e) { location.href = href; return; }
    route();
  }

  /* ---------------- state ---------------- */
  var S = {
    key: null, entry: null, token: 0, all: [], view: [], windows: [], loading: false, failed: null,
    limit: PAGE, rendered: [], sort: 'latest', f: {}, src: {}, facetOpen: {}
  };
  var FACETS = [
    { id: 'src', name: 'Source', get: function (r) { return [r.sourceId]; }, label: function (v) { return (SRC.byId[v] || {}).name || v; } },
    { id: 'typ', name: 'Image type', get: function (r) { return [r.cls]; }, label: function (v) { return CORE.CLASS_LABEL[v] || v; } },
    { id: 'mis', name: 'Mission or telescope', get: function (r) { return r.missions.length ? r.missions : ['none']; }, label: function (v) { return v === 'none' ? 'Not stated by source' : CORE.missionName(v); } },
    { id: 'band', name: 'Light', get: function (r) { return r.bands.length ? r.bands : ['none']; }, label: function (v) { return v === 'none' ? 'Not stated by source' : CORE.bandName(v); } },
    { id: 'ctr', name: 'NASA centre', get: function (r) { return [r.center || 'none']; }, label: function (v) { return v === 'none' ? 'Not stated by source' : UI.centerName(v); } },
    { id: 'fmt', name: 'Original file format', get: function (r) { return [r.format || 'none']; }, label: function (v) { return v === 'none' ? 'Not stated by source' : v.toUpperCase(); } }
  ];
  function readFilters(p) {
    S.f = {};
    FACETS.forEach(function (F) { S.f[F.id] = p[F.id] ? p[F.id].split(',').filter(Boolean) : []; });
    S.f.mp = +p.mp || 0;
    S.f.y1 = +p.y1 || 0; S.f.y2 = +p.y2 || 0;
    S.f.ill = p.ill === '1'; S.f.evt = p.evt === '1'; S.f.weak = p.weak === '1'; S.f.inside = p.inside === '1';
    S.sort = /^(latest|oldest|resolution|relevance|source)$/.test(p.sort || '') ? p.sort : 'latest';
  }
  function filterParams() {
    var o = {};
    FACETS.forEach(function (F) { if (S.f[F.id].length) { o[F.id] = S.f[F.id].join(','); } });
    if (S.f.mp) { o.mp = S.f.mp; }
    if (S.f.y1) { o.y1 = S.f.y1; }
    if (S.f.y2) { o.y2 = S.f.y2; }
    if (S.f.ill) { o.ill = 1; }
    if (S.f.evt) { o.evt = 1; }
    if (S.f.weak) { o.weak = 1; }
    if (S.f.inside) { o.inside = 1; }
    if (S.sort !== 'latest') { o.sort = S.sort; }
    return o;
  }
  function baseParams() {
    var p = parseQS(location.search), o = {};
    if (p.o) { o.o = p.o; } else if (p.q) { o.q = p.q; if (p.text) { o.text = 1; } }
    return o;
  }
  function pushFilters() {
    var o = baseParams(), f = filterParams();
    Object.keys(f).forEach(function (k) { o[k] = f[k]; });
    try { history.replaceState(null, '', buildQS(o)); } catch (e) { /* file:// in some browsers */ }
  }

  /* ---------------- views ---------------- */
  var VIEWS = ['home', 'results', 'browse', 'index', 'about'];
  function show(v) {
    VIEWS.forEach(function (x) { $('v-' + x).hidden = x !== v; });
    var navMap = { browse: 'browse', index: 'index', about: 'about' };
    Array.prototype.forEach.call(document.querySelectorAll('.nav a'), function (a) {
      if (a.getAttribute('data-nav') === navMap[v]) { a.setAttribute('aria-current', 'page'); } else { a.removeAttribute('aria-current'); }
    });
    document.body.setAttribute('data-view', v);
  }
  function setTitle(t) { document.title = t ? t + ' · What\'s up?' : 'What\'s up? · Aakash ma K chha?'; }

  function route() {
    var p = parseQS(location.search);
    if (VIEW.isOpen()) { VIEW.close(); }
    closeFilters();
    if (p.o || p.q) { showResults(p); return; }
    S.key = null; S.token++;
    if ('browse' in p) { showBrowse(p.browse); }
    else if ('index' in p) { showIndex(); }
    else if ('about' in p) { showAbout(); }
    else { showHome(); }
    if (location.hash && location.hash.length > 1) {
      var t = document.getElementById(location.hash.slice(1));
      if (t) { setTimeout(function () { t.scrollIntoView(); }, 0); return; }
    }
    window.scrollTo(0, 0);
  }

  /* =========================== HOME =========================== */
  var ICONS = {
    planets: '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="3.2" transform="rotate(-18 12 12)"/>',
    dwarf: '<circle cx="12" cy="12" r="4"/><circle cx="19" cy="6" r="1.4"/>',
    moons: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 15 7 7 0 0 1-5-15z"/>',
    stars: '<path d="M12 3l2.2 6.1H21l-5.4 3.9 2 6.3L12 15.4 6.4 19.3l2-6.3L3 9.1h6.8z"/>',
    small: '<path d="M7 6l6-2 5 4 1 6-4 5-6 1-4-4-1-5z"/><circle cx="10" cy="10" r="1"/><circle cx="14" cy="14" r="1.4"/>',
    comets: '<circle cx="17" cy="7" r="3"/><path d="M14.8 9.2L4 20M15.5 10.5L7 20M13.5 8.5L4 17"/>',
    galaxies: '<path d="M12 12c3-4 9-3 9 1s-6 7-11 5-6-9-1-12 9 0 8 4"/><circle cx="12" cy="12" r="1.2"/>',
    nebulae: '<path d="M5 14c-2-4 2-8 6-7 1-3 7-3 8 1 3 1 3 6-1 7 0 3-5 4-7 2-3 2-7 0-6-3z"/>',
    clusters: '<circle cx="8" cy="9" r="1.3"/><circle cx="13" cy="7" r="1.3"/><circle cx="16" cy="12" r="1.3"/><circle cx="11" cy="13" r="1.3"/><circle cx="8" cy="16" r="1.3"/><circle cx="14" cy="17" r="1.3"/>',
    blackholes: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4"/>',
    exoplanets: '<circle cx="9" cy="12" r="5"/><circle cx="19" cy="9" r="2"/>',
    constellations: '<circle cx="5" cy="17" r="1.3"/><circle cx="10" cy="9" r="1.3"/><circle cx="15" cy="13" r="1.3"/><circle cx="19" cy="5" r="1.3"/><path d="M5 17l5-8 5 4 4-8"/>'
  };
  function icon(id) { return '<svg viewBox="0 0 24 24" aria-hidden="true" class="ico">' + (ICONS[id] || '') + '</svg>'; }

  var homeDone = false;
  function showHome() {
    show('home'); setTitle('');
    $('bigQ').value = ''; $('miniQ').value = '';
    if (homeDone) { return; }
    homeDone = true;
    var tryIds = ['jupiter', 'pillars', 'm31', 'm87bh', 'europa', 'carina'];
    $('tryLine').innerHTML = tryIds.map(function (id) { var e = CAT.BY_ID[id]; return e ? '<a class="chip-link" href="' + objHref(e) + '">' + esc(e.n) + '</a>' : ''; }).filter(Boolean).join('');
    $('catGrid').innerHTML = CAT.CATEGORIES.map(function (c) {
      return '<a class="cat" href="?browse=' + c.id + '">' + icon(c.id) + '<span class="cat-name">' + esc(c.name) + '</span></a>';
    }).join('');
    renderPicks();
  }

  function dayNumber() { var d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); }
  function pickHtml(e) {
    return '<article class="pick" id="pa-' + e.id + '"><a class="pick-img" href="' + objHref(e) + '" tabindex="-1" aria-hidden="true"><span class="pick-ph" id="pk-' + e.id + '"></span></a>' +
      '<div class="pick-body"><h3><a href="' + objHref(e) + '">' + esc(e.n) + '</a></h3>' +
      '<p class="look"><span>Look for</span> ' + esc(e.l) + '</p></div></article>';
  }
  function renderPicks() {
    var pool = CAT.ENTRIES.filter(function (e) { return e.l && e.c !== 'constellations' && e.c !== 'exoplanets'; });
    var n = dayNumber(), picks = [], used = {}, shown = {}, spares = [];
    for (var i = 0; i < pool.length; i++) {
      var e = pool[(n * 7 + i * 53) % pool.length];
      if (shown[e.id]) { continue; }
      if (picks.length < 3 && !used[e.c]) { used[e.c] = 1; shown[e.id] = 1; picks.push(e); } else if (spares.length < 12) { spares.push(e); }
    }
    $('picks').innerHTML = picks.map(pickHtml).join('');
    // Each pick shows the first picture that actually loads: the agencies' own photos first, then
    // Commons, then a sky-survey cut-out. If none loads, another object takes its place.
    function fill(e) {
      pickPicture(e).then(function (found) {
        var ph = $('pk-' + e.id);
        if (!ph) { return; }
        if (found) {
          ph.appendChild(found.img); ph.classList.add('has-img');
          ph.setAttribute('title', found.rec.title + ' · ' + found.rec.sourceName);
          return;
        }
        var art = $('pa-' + e.id), next = spares.shift();
        if (!art) { return; }
        if (!next) { ph.classList.add('no-img'); return; }
        art.outerHTML = pickHtml(next);
        fill(next);
      });
    }
    picks.forEach(fill);
  }
  function pickPicture(e) {
    var okCls = { unstated: 1, composite: 1, enhanced: 1, raw: 1, survey: 1 };
    var term = (e.q || [e.n])[0];
    function safe(p) { return Promise.resolve(p).then(function (r) { return r || {}; }, function () { return {}; }); }
    // All lookups start at once; their pictures are tried in this order.
    var lookups = [
      safe(NASA.page(term, { from: NOW_Y - 15, to: NOW_Y }, 1)),
      safe(SRC.byId['nasa-science'] && SRC.byId['nasa-science'].search(e)),
      safe(SRC.byId.commons && SRC.byId.commons.search(e)),
      safe(SRC.byId.survey && SRC.byId.survey.applies(e) ? SRC.byId.survey.search(e) : null)
    ];
    function candidates(r) {
      var list = (r.records || []).filter(function (x) {
        if (!x.mediumUrl && !x.thumbUrl) { return false; }
        if (x.sourceId === 'survey') { return true; }
        var rel = CORE.relevance(x, e);
        return !rel.notSky && !rel.inside && rel.score >= 0.9 && okCls[x.cls];
      });
      // Sky-survey cut-outs keep their own order (sharpest map first); photos go newest first.
      return (list.length && list[0].sourceId === 'survey' ? list : CORE.sortRecords(list, 'latest', NOW_Y)).slice(0, 4);
    }
    function tryImage(rec) {
      return new Promise(function (res) {
        var img = new Image(), done = false;
        img.alt = ''; img.decoding = 'async';
        if (rec.checkBlank) { img.crossOrigin = 'anonymous'; }
        var t = setTimeout(function () { finish(false); }, 12000);
        function finish(ok) { if (done) { return; } done = true; clearTimeout(t); res(ok ? { img: img, rec: rec } : null); }
        img.onload = function () { finish(img.naturalWidth > 0 && !(rec.checkBlank && blankPicture(img))); };
        img.onerror = function () { finish(false); };
        img.src = UI.safeUrl(rec.mediumUrl || rec.thumbUrl) || '';
      });
    }
    var li = 0;
    function nextLookup() {
      if (li >= lookups.length) { return Promise.resolve(null); }
      return lookups[li++].then(function (r) {
        var c = candidates(r), ci = 0;
        function nextCand() {
          if (ci >= c.length) { return nextLookup(); }
          return tryImage(c[ci++]).then(function (hit) { return hit || nextCand(); });
        }
        return nextCand();
      });
    }
    return nextLookup();
  }

  /* =========================== SEARCH =========================== */
  function showResults(p) {
    show('results');
    readFilters(p);
    $('sort').value = S.sort;
    var key = p.o ? 'o:' + p.o : 'q:' + p.q + (p.text ? ':text' : '');
    if (S.key === key) { S.limit = PAGE; applyAndRender(false); return; }
    S.key = key; S.token++;
    S.all = []; S.bad = {}; S.view = []; S.rendered = []; S.limit = PAGE; S.windows = []; S.loading = false; S.failed = null; S.entry = null; S.src = {};
    $('grid').innerHTML = ''; $('chooser').hidden = true; $('chooser').innerHTML = ''; $('empty').hidden = true;
    $('sourceStatus').innerHTML = ''; $('further').innerHTML = ''; $('hiddenNote').hidden = true; $('activeFilters').innerHTML = '';
    $('count').textContent = ''; $('loadState').textContent = ''; $('loadMore').hidden = true;
    var entry = null;
    if (p.o) {
      entry = CAT.BY_ID[p.o] || null;
      if (!entry) { var g = CORE.resolve(p.o.replace(/_x$/, '')); if (g.kind === 'designation' || g.kind === 'exact') { entry = g.entries[0]; } }
      if (!entry) { notFound(p.o, CORE.suggest(p.o, 6)); return; }
    } else if (p.text) {
      entry = CORE.freeTextObject(p.q);
    } else {
      var r = CORE.resolve(p.q);
      if (r.kind === 'exact') {
        entry = r.entries[0];
        var o = { o: entry.id }, f = filterParams();
        Object.keys(f).forEach(function (k) { o[k] = f[k]; });
        try { history.replaceState(null, '', buildQS(o)); } catch (e) { /* ignore */ }
        S.key = 'o:' + entry.id;
      } else if (r.kind === 'designation') {
        entry = r.entries[0];
      } else if (r.kind === 'choose') {
        chooser(p.q, r.entries); return;
      } else if (r.kind === 'category') {
        location.replace(buildQS({ browse: r.cat })); return;
      } else {
        notFound(p.q, r.entries); return;
      }
    }
    $('miniQ').value = entry.freeText ? entry.n : entry.n;
    startSearch(entry);
  }

  function hideResultsChrome(hide) {
    $('toolbar').hidden = hide; $('filters').classList.toggle('gone', hide);
  }

  function chooser(q, list) {
    setTitle(q);
    hideResultsChrome(true);
    $('objHead').innerHTML = '<h1 class="page-title">"' + esc(q) + '" can mean more than one thing</h1><p class="muted">Pick the one you mean.</p>';
    $('chooser').hidden = false;
    $('chooser').innerHTML = list.map(function (e) {
      return '<a class="choice" href="' + objHref(e) + '"><span class="kicker">' + esc(catName(e.c)) + '</span><span class="choice-name">' + esc(e.n) + '</span><span class="choice-d">' + esc(e.d) + '</span></a>';
    }).join('');
  }

  function notFound(q, sugg) {
    setTitle(q);
    hideResultsChrome(true);
    var h = '<h1 class="page-title">"' + esc(q) + '" is not in the index</h1>';
    if (sugg && sugg.length) {
      h += '<p>Did you mean one of these?</p>';
      $('chooser').hidden = false;
      $('chooser').innerHTML = sugg.map(function (e) {
        return '<a class="choice" href="' + objHref(e) + '"><span class="kicker">' + esc(catName(e.c)) + '</span><span class="choice-name">' + esc(e.n) + '</span><span class="choice-d">' + esc(e.d) + '</span></a>';
      }).join('');
    } else {
      h += '<p class="muted">Check the spelling, or look in the <a href="?index">A–Z list</a>.</p>';
    }
    h += '<p class="textsearch"><a class="btn" href="' + buildQS({ q: q, text: 1 }) + '">Search the archives for "' + esc(q) + '" anyway</a></p>';
    $('objHead').innerHTML = h;
  }

  function relatedLinks(e) {
    var ids = [];
    (e.see || []).forEach(function (id) { ids.push(id); });
    if (e.k && CAT.BY_ID['c_' + e.k]) { ids.push('c_' + e.k); }
    var out = ids.filter(function (id, i) { return CAT.BY_ID[id] && ids.indexOf(id) === i; }).map(function (id) { var x = CAT.BY_ID[id]; return '<a href="' + objHref(x) + '">' + esc(x.n) + '</a>'; });
    return out.join(' · ');
  }
  function renderObjHead(e) {
    var h = '', extra = [];
    if (e.freeText) {
      h += '<p class="kicker">Text search</p><h1 class="obj-name">' + esc(e.n) + '</h1>' +
        '<p class="obj-d muted">Images whose text contains these words.</p>';
    } else {
      h += '<p class="kicker">' + (e.c ? '<a href="?browse=' + e.c + '">' + esc(catName(e.c)) + '</a>' : 'Catalogue designation') + '</p>';
      var aka = (e.a || []).filter(function (a) { return a !== e.n && a.toLowerCase().indexOf(e.n.toLowerCase()) < 0; });
      var npName = (e.np || []).filter(function (x) { return /[\u0900-\u097F]/.test(x); })[0];
      var akaHtml = aka.slice(0, 3).map(esc).concat(npName ? ['<span lang="ne">' + esc(npName) + '</span>'] : []);
      h += '<h1 class="obj-name">' + esc(e.n) + (akaHtml.length ? ' <span class="aka">' + akaHtml.join(' · ') + '</span>' : '') + '</h1>';
      h += '<p class="obj-d">' + esc(e.d) + (e.l ? ' <span class="look"><span>Look for</span> ' + esc(e.l) + '</span>' : '') + '</p>';
      if (e.o && e.o.length) {
        extra.push('<span>In it</span> ' + e.o.map(function (id) { var x = CAT.BY_ID[id]; return x ? '<a href="' + objHref(x) + '">' + esc(x.n) + '</a>' : ''; }).filter(Boolean).join(' · '));
      }
      var rel = relatedLinks(e);
      if (rel) { extra.push('<span>See also</span> ' + rel); }
    }
    // "Read more" links join the In it / See also line, so they add no height of their own.
    h += '<p class="rel" id="objRel"' + (extra.length ? '' : ' hidden') + '>' + extra.join(' <i class="sep"></i> ') + '<i class="refs" id="objRefs" hidden></i></p>';
    if (!e.freeText) { h += learnHtml(e); }
    $('objHead').innerHTML = h;
    var r = REFS[e.id];
    if (r && !e.generated) { showRefs(r.n ? NASA_SITE + r.n : '', r.w || ''); } else { liveRefs(e); }
  }
  // "Read more" links to the object's own NASA Science page and Wikipedia article.
  // Indexed objects use links stored in js/refs.js, each checked against both sites' APIs (tests/refcheck.html).
  // Anything else is looked up live, and a link shows only when the site confirms the page exists.
  var REFS = window.AK_REFS || {}, NASA_SITE = 'https://science.nasa.gov';
  function wikiUrl(t) { return 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_')).replace(/%2F/g, '/').replace(/%3A/g, ':').replace(/%2C/g, ','); }
  function showRefs(nasa, wiki) {
    var el = $('objRefs'), line = $('objRel'); if (!el || !line) { return; }
    var a = [];
    if (nasa) { a.push('<a href="' + esc(nasa) + '" target="_blank" rel="noopener noreferrer">NASA</a>'); }
    if (wiki) { a.push('<a href="' + esc(wikiUrl(wiki)) + '" target="_blank" rel="noopener noreferrer">Wikipedia</a>'); }
    if (!a.length) { el.hidden = true; return; }
    el.innerHTML = (line.hidden ? '' : ' <i class="sep"></i> ') + '<span>Read more</span> ' + a.join(' · ');
    el.hidden = false; line.hidden = false;
  }
  function getJson(u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function slugOf(x) { return x.toLowerCase().replace(/['\u2019*]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  var NASA_JUNK = /^\/(3d-resources|apod|photojournal|astrophysics\/programs|eclips|citizen-science|about-us|learn\/basics|researchers|kids)\//;
  function liveRefs(e) {
    var name = e.n.trim(); if (!name || name.length > 80) { return; }
    var wiki = getJson('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=pageprops&ppprop=disambiguation&titles=' + encodeURIComponent(name)).then(function (d) {
      var p = d && d.query && d.query.pages && d.query.pages[0];
      if (!p || p.missing || p.invalid || (p.pageprops && p.pageprops.disambiguation !== undefined)) { return ''; }
      return p.title;
    });
    // NASA pages only on an exact address match among object pages (planets, moons, exoplanets, stars, Hubble's Messier pages).
    var slug = slugOf(name), m = /^messier (\d+)$/i.exec(name);
    var asks = [['topic', slug], ['exoplanet', slug], ['star', slug]];
    if (m) { asks.push(['mission', 'messier-' + m[1]]); }
    var nasa = slug ? Promise.all(asks.map(function (x) {
      return getJson(NASA_SITE + '/wp-json/wp/v2/' + x[0] + '?slug=' + encodeURIComponent(x[1]) + '&_fields=link').then(function (r) {
        return (r || []).map(function (y) { return String(y.link || ''); }).filter(function (u) {
          if (u.indexOf(NASA_SITE + '/') !== 0) { return false; }
          var path = u.slice(NASA_SITE.length);
          return !NASA_JUNK.test(path) && (x[0] !== 'mission' || path.indexOf('/explore-the-night-sky/') > 0);
        });
      });
    })).then(function (ls) {
      var all = [].concat.apply([], ls); all.sort(function (a, b) { return a.length - b.length; });
      return all[0] || '';
    }) : Promise.resolve('');
    Promise.all([nasa, wiki]).then(function (r) { if (S.entry === e) { showRefs(r[0], r[1]); } });
  }
  // Quick facts and a "Think about it" activity, for objects that have them.
  function learnHtml(e) {
    var h = '', f = LEARN.FACTS[e.id], pr = e.c && LEARN.PROMPTS[e.c];
    if (f || (pr && pr.length)) { h += '<div class="learn">'; }
    if (f) {
      h += '<dl class="facts" aria-label="Quick facts about ' + esc(e.n) + '">' + f.slice(0, 4).map(function (x) {
        return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>';
      }).join('') + '</dl>';
    }
    if (pr && pr.length) {
      h += '<details class="think"><summary>Think about it</summary><p class="muted small">Questions you can answer by looking closely at the pictures below.</p><ol>' +
        pr.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ol></details>';
    }
    if (f || (pr && pr.length)) { h += '</div>'; }
    return h;
  }
  function renderFurther(e) {
    var name = e.freeText ? e.n : e.n;
    $('further').innerHTML = '<p class="further-links"><span>Search "' + esc(name) + '" on</span>' +
      SRC.LINK_OUTS.filter(function (L) { return !L.applies || L.applies(e); }).map(function (L) { return '<a href="' + esc(L.url(name)) + '" target="_blank" rel="noopener noreferrer">' + esc(L.name) + '</a>'; }).join('') + '</p>';
  }

  function termsFor(e) { return (e.q && e.q.length ? e.q : [e.n]).slice(0, 3); }
  function makeWindows() {
    var Y = NOW_Y;
    return [{ from: Y - 2, to: Y }, { from: Y - 6, to: Y - 3 }, { from: Y - 12, to: Y - 7 }, { from: Y - 22, to: Y - 13 }, { from: 1920, to: Y - 23 }];
  }

  function startSearch(entry) {
    S.entry = entry;
    setTitle(entry.n);
    hideResultsChrome(false);
    renderObjHead(entry);
    renderFurther(entry);
    S.windows = makeWindows();
    S.src = { 'nasa-ivl': { state: 'loading', count: 0, ms: 0, error: null } };
    oneShots().forEach(function (src) { S.src[src.id] = { state: 'loading', count: 0, ms: 0, error: null }; });
    renderSources();
    $('grid').innerHTML = skeletons(8);
    // Every other source is asked once, all at the same time; results merge into one list as they arrive.
    oneShots().forEach(function (src) { runOneShot(src); });
    loadNext();
  }
  // The APOD service is asked only with the visitor's own key: its pictures already come through NASA Science.
  function oneShots() {
    return SRC.oneShot.filter(function (x) {
      if (x.id === 'apod' && !SRC.hasOwnApodKey()) { return false; }
      return !x.applies || !S.entry || x.applies(S.entry);
    });
  }
  function runOneShot(src) {
    var tok = S.token, entry = S.entry;
    src.search(entry).then(function (r) {
      if (tok !== S.token) { return; }
      var s = S.src[src.id];
      s.ms = r.ms || 0;
      if (r.error) { s.state = 'error'; s.error = r.error; }
      else { s.state = 'done'; s.error = r.partialError || null; addRecords(r.records); }
      // A designation the index does not hold: say what the name resolver found it to be.
      if (r.objectType && entry.generated && !entry.freeText && !entry.typeKnown) {
        entry.typeKnown = true;
        entry.d = entry.n + (/^[aeiou]/i.test(r.objectType) ? ' is an ' : ' is a ') + r.objectType + '. It is not in this site\'s index yet, so the pictures come from a designation search and from sky surveys at its position.';
        renderObjHead(entry);
      }
      renderSources();
      renderEmpty();
    }, function () {
      if (tok !== S.token) { return; }
      S.src[src.id].state = 'error'; S.src[src.id].error = src.short + ' did not answer.';
      renderSources(); renderEmpty();
    });
  }
  function retrySource(id) {
    if (id === 'nasa-ivl') { retry(); return; }
    var src = SRC.byId[id];
    if (!src || !S.entry) { return; }
    S.src[id].state = 'loading'; S.src[id].error = null;
    renderSources();
    runOneShot(src);
  }

  function loadNext() {
    if (S.loading || !S.entry) { return; }
    if (!S.windows.length) { renderLoadState(); return; }
    S.loading = true;
    renderLoadState();
    var w = S.windows.shift(), tok = S.token, terms = termsFor(S.entry);
    Promise.all(terms.map(function (t) { return NASA.page(t, w, 1); })).then(function (first) {
      if (tok !== S.token) { return null; }
      var ok = first.filter(function (r) { return !r.error; });
      if (!ok.length) { return { failed: true, results: first }; }
      var maxTotal = Math.max.apply(null, ok.map(function (r) { return r.total; }));
      if (maxTotal > 250 && w.to > w.from) { // too many in this span: split it so results stay newest first
        var mid = Math.floor((w.from + w.to) / 2);
        S.windows.unshift({ from: w.from, to: mid });
        S.windows.unshift({ from: mid + 1, to: w.to });
        return { split: true };
      }
      var more = [];
      first.forEach(function (r, i) {
        if (r.error) { return; }
        var pages = Math.min(Math.ceil(Math.min(r.total, 10000) / 100), 6);
        for (var pg = 2; pg <= pages; pg++) { more.push(NASA.page(terms[i], w, pg)); }
      });
      return Promise.all(more).then(function (rest) { return { results: first.concat(rest), capped: maxTotal > 600 }; });
    }).then(function (out) {
      if (!out || tok !== S.token) { return; }
      S.loading = false;
      if (out.split) { loadNext(); return; }
      var s = S.src['nasa-ivl'];
      var recs = [], err = null, ms = 0;
      out.results.forEach(function (r) { if (r.error) { err = r.error; } else { recs = recs.concat(r.records); } ms = Math.max(ms, r.ms || 0); });
      s.ms = ms;
      if (out.failed) {
        s.state = 'error'; s.error = err; S.failed = w;
        renderSources(); renderLoadState();
        if (!S.all.length) { applyAndRender(false); }
        return;
      }
      s.state = S.windows.length ? 'partial' : 'done'; s.error = err; S.failed = null;
      s.span = (s.span ? Math.min(s.span, w.from) : w.from);
      if (out.capped) { s.capped = (s.capped || []).concat([w.from === w.to ? String(w.from) : w.from + ' to ' + w.to]); }
      addRecords(recs);
      renderSources();
      autoContinue();
    });
  }
  function autoContinue() {
    // Keep loading older years while fewer than a screenful is showing, and, for "Newest first",
    // while the next NASA Library years could still hold pictures newer than the ones on screen.
    if (!S.loading && S.windows.length && (S.view.length < Math.min(S.limit, 24) || newerMayWait())) { loadNext(); }
    else { renderLoadState(); renderEmpty(); }
  }
  function newerMayWait() {
    if (S.sort !== 'latest' || !S.windows.length) { return false; }
    var n = Math.min(S.limit, 24);
    var shown = S.view.filter(function (r) { return r.sortDate && CORE.sortTier(r) === 0; });
    if (shown.length < n) { return true; }
    return S.windows[0].to >= +String(shown[n - 1].sortDate).slice(0, 4);
  }
  function retry() {
    if (S.failed) { S.windows.unshift(S.failed); S.failed = null; S.src['nasa-ivl'].state = 'loading'; S.src['nasa-ivl'].error = null; renderSources(); loadNext(); }
  }

  function addRecords(recs) {
    var e = S.entry;
    // Works of art, myth and products that only share the name are never shown or counted.
    recs = recs.filter(function (r) { var rel = CORE.relevance(r, e); r.relevance = rel.score; r.matchBasis = rel.basis; r.inside = !!rel.inside; return !rel.notSky; });
    S.all = CORE.dedupe(S.all.concat(recs));
    var counts = {};
    recount();
    applyAndRender(true);
  }
  function recount() {
    var counts = {};
    S.all.forEach(function (r) { if (!S.bad[r.id]) { counts[r.sourceId] = (counts[r.sourceId] || 0) + 1; } });
    Object.keys(S.src).forEach(function (k) { S.src[k].count = counts[k] || 0; });
  }
  // A picture whose preview fails to load, or comes back as an empty patch of a sky map, is taken
  // out of the results rather than left as a grey box.
  var dropTimer = null;
  function dropRecord(id) {
    if (!id || S.bad[id]) { return; }
    S.bad[id] = true;
    if (dropTimer) { clearTimeout(dropTimer); }
    dropTimer = setTimeout(function () { dropTimer = null; recount(); renderSources(); applyAndRender(true); }, 250);
  }
  function blankPicture(img) {
    var w = 24, h = 18, c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    if (!ctx || !img.naturalWidth) { return false; }
    var d;
    try { ctx.drawImage(img, 0, 0, w, h); d = ctx.getImageData(0, 0, w, h).data; } catch (x) { return false; }
    var n = w * h, sum = 0, sq = 0, white = 0;
    for (var i = 0; i < d.length; i += 4) {
      var l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += l; sq += l * l; if (l > 250) { white++; }
    }
    var mean = sum / n, sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
    // The sky-map service fills the parts of the sky a survey never covered with plain white.
    return sd < 1.5 || mean > 245 || white / n > 0.15;
  }

  /* ---------------- filtering ---------------- */
  function hiddenReason(r) {
    if (r.relevance < THRESHOLD && !S.f.weak) { return 'weak'; }
    // With plenty of images that name the object in their title or keywords, the ones that only
    // mention it in the description are moved to "weaker matches".
    if (r.relevance < STRONG && S.strongCount >= ENOUGH_STRONG && !S.f.weak && S.entry && !S.entry.con) { return 'weak'; }
    if (r.inside && !S.f.inside) { return 'inside'; }
    if (r.cls === 'illustration' && !S.f.ill) { return 'ill'; }
    if (r.cls === 'event' && !S.f.evt) { return 'evt'; }
    return null;
  }
  function passRange(r) {
    if (S.f.mp) { var mp = CORE.megapixels(r); if (mp == null || mp < S.f.mp) { return false; } }
    if (S.f.y1 || S.f.y2) {
      var y = r.sortDate ? +r.sortDate.slice(0, 4) : null;
      if (y == null) { return false; }
      if (S.f.y1 && y < S.f.y1) { return false; }
      if (S.f.y2 && y > S.f.y2) { return false; }
    }
    return true;
  }
  function passFacet(r, F) {
    var sel = S.f[F.id];
    if (!sel.length) { return true; }
    var vals = F.get(r);
    for (var i = 0; i < vals.length; i++) { if (sel.indexOf(vals[i]) >= 0) { return true; } }
    return false;
  }
  function passAll(r, except) {
    if (!passRange(r)) { return false; }
    for (var i = 0; i < FACETS.length; i++) { if (FACETS[i] !== except && !passFacet(r, FACETS[i])) { return false; } }
    return true;
  }

  function applyAndRender(appendOnly) {
    var hidden = { weak: 0, ill: 0, evt: 0, inside: 0, dia: 0 }, base = [];
    var all = S.all.filter(function (r) { return !S.bad[r.id]; });
    S.strongCount = all.filter(function (r) { return r.relevance >= STRONG && !r.inside && r.cls !== 'illustration' && r.cls !== 'event'; }).length;
    all.forEach(function (r) { var h = hiddenReason(r); if (h) { hidden[h]++; } else { base.push(r); } });
    S.base = base;
    S.hidden = hidden;
    var list = base.filter(function (r) { return passAll(r, null); });
    S.view = CORE.sortRecords(list, S.sort, NOW_Y);
    if (!appendOnly) { S.limit = PAGE; }
    renderGrid();
    renderCount();
    renderFacets();
    renderActive();
    renderHidden();
    renderLoadState();
    renderEmpty();
  }

  /* ---------------- rendering ---------------- */
  function skeletons(n) { var s = ''; for (var i = 0; i < n; i++) { s += '<div class="card skel" aria-hidden="true"><span class="thumb"></span><span class="card-meta"><span class="sk-line"></span><span class="sk-line short"></span></span></div>'; } return s; }

  function badgeFor(r) {
    var b = '';
    if (r.cls !== 'unstated') { b += '<span class="badge b-' + r.cls + '">' + esc(CORE.CLASS_LABEL[r.cls]) + '</span>'; }
    if (r.relevance != null && r.relevance < THRESHOLD) { b += '<span class="badge b-weak">Weaker match</span>'; }
    return b;
  }
  // A credit line can be long ("Image: NASA, ESA, CSA, STScI, …; Image Processing: …"); the card shows its start and the viewer shows it whole.
  function creditShort(c) { c = String(c).replace(/^\s*(Image|Credit|Credits|Photo)\s*:\s*/i, ''); return c.length > 90 ? c.slice(0, 88).replace(/[\s,;]+\S*$/, '') + '…' : c; }
  function card(r, i, withObject) {
    var date = r.cardDate || (r.sortDate ? UI.fmtDate(r.sortDate) : 'No date');
    return '<button type="button" class="card" data-i="' + i + '" data-id="' + esc(r.id) + '">' +
      '<span class="thumb"><img' + (r.checkBlank ? ' crossorigin="anonymous" data-blank="1"' : '') + ' src="' + esc(UI.safeUrl(r.thumbUrl) || '') + '" alt="" ' + (i < 4 ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async"></span>' +
      '<span class="card-meta"><span class="card-title">' + esc(r.title) + '</span>' +
      '<span class="card-sub"><span title="' + esc(r.sortDateLabel) + '">' + esc(date) + '</span> · ' + esc(r.sourceShort) + '</span>' +
      (r.credit ? '<span class="card-credit" title="' + esc(r.credit) + '">' + esc(creditShort(r.credit)) + '</span>' : '') +
      (badgeFor(r) ? '<span class="badges">' + badgeFor(r) + '</span>' : '') + '</span></button>';
  }

  function renderGrid() {
    var grid = $('grid');
    var show = S.view.slice(0, S.limit);
    var same = 0;
    while (same < S.rendered.length && same < show.length && S.rendered[same] === show[same].id) { same++; }
    if (same === S.rendered.length && same > 0 && grid.querySelector('.card:not(.skel)')) {
      var html = '';
      for (var i = same; i < show.length; i++) { html += card(show[i], i, true); }
      if (html) { grid.insertAdjacentHTML('beforeend', html); }
    } else {
      if (!show.length && (S.loading || anyLoading())) { grid.innerHTML = skeletons(8); S.rendered = []; return; }
      grid.innerHTML = show.map(function (r, j) { return card(r, j, true); }).join('');
    }
    S.rendered = show.map(function (r) { return r.id; });
  }
  function anyLoading() { return Object.keys(S.src).some(function (k) { return S.src[k].state === 'loading'; }); }

  function renderCount() {
    var n = S.view.length;
    var more = S.windows.length ? ' so far' : '';
    $('count').textContent = S.entry ? (n ? n.toLocaleString('en-US') + ' image' + (n === 1 ? '' : 's') + more : (S.loading || anyLoading() ? 'Searching…' : '')) : '';
  }

  function renderSources() {
    var parts = [], down = [];
    SRC.list.forEach(function (src) {
      var s = S.src[src.id];
      if (!s) { return; }
      if (s.state === 'error') {
        down.push('<span class="src st-error" title="' + esc(s.error || '') + '">' + esc(src.short) + ' did not answer <button type="button" class="linkbtn" data-retry="' + esc(src.id) + '">Try again</button></span>');
      } else {
        parts.push('<span class="src st-' + s.state + '">' + esc(src.short) + (s.state === 'loading' ? ' searching…' : ' ' + s.count) + '</span>');
      }
    });
    $('sourceStatus').innerHTML = (parts.length ? '<span class="src-lead">Sources</span>' + parts.join('') : '') + down.join('');
    Array.prototype.forEach.call($('sourceStatus').querySelectorAll('[data-retry]'), function (b) {
      b.addEventListener('click', function () { retrySource(b.getAttribute('data-retry')); });
    });
  }

  function renderLoadState() {
    var more = S.windows.length > 0;
    $('loadMore').hidden = !more || S.loading || !!S.failed || !S.entry;
    var w = S.windows[0];
    $('loadMore').textContent = w ? 'Load images from ' + (w.from === 1920 ? 'before ' + (w.to + 1) : w.from === w.to ? w.from : w.from + ' to ' + w.to) : 'Load older images';
    var t = '';
    if (S.loading) { t = 'Loading…'; }
    else if (S.entry && !more && S.view.length > 12) { t = 'End of results'; }
    $('loadState').textContent = t;
  }

  function renderHidden() {
    var h = S.hidden, parts = [];
    if (h.inside && S.entry) { parts.push('<button type="button" class="linkbtn" data-show="inside">' + h.inside + ' image' + (h.inside === 1 ? '' : 's') + ' of objects inside ' + esc(S.entry.n) + '</button>'); }
    if (h.ill) { parts.push('<button type="button" class="linkbtn" data-show="ill">' + h.ill + ' illustration' + (h.ill === 1 ? '' : 's') + '</button>'); }
    if (h.evt) { parts.push('<button type="button" class="linkbtn" data-show="evt">' + h.evt + ' event photo' + (h.evt === 1 ? '' : 's') + '</button>'); }
    if (h.weak) { parts.push('<button type="button" class="linkbtn" data-show="weak">' + h.weak + ' weaker match' + (h.weak === 1 ? '' : 'es') + '</button>'); }
    var el = $('hiddenNote');
    if (!parts.length || !S.entry) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = 'Not shown: ' + parts.join(', ');
  }

  function renderEmpty() {
    var el = $('empty');
    if (!S.entry || S.view.length || S.loading || anyLoading() || S.windows.length && !S.failed) { el.hidden = true; return; }
    var h;
    var hd = S.hidden || { ill: 0, evt: 0, weak: 0, inside: 0, dia: 0 }, nHidden = hd.ill + hd.evt + hd.weak + (hd.inside || 0) + (hd.dia || 0);
    var nFiltered = S.base ? S.base.length : 0;
    var down = Object.keys(S.src).filter(function (k) { return S.src[k].state === 'error'; });
    if (!S.all.length && down.length === Object.keys(S.src).length) {
      h = '<h2>None of the sources answered</h2><p>' + down.map(function (k) { return esc(S.src[k].error || ''); }).join(' ') + '</p><p><button type="button" class="btn" data-act="retry">Try again</button></p>';
    } else if (nFiltered) {
      h = '<h2>No images match these filters</h2><p>' + nFiltered + ' image' + (nFiltered === 1 ? ' is' : 's are') + ' hidden by the filters you chose.</p><p><button type="button" class="btn" data-act="clear">Clear filters</button></p>';
    } else if (nHidden) {
      h = '<h2>Only hidden kinds of image were found</h2><p>Use the buttons above to show them. They are labelled on each card.</p>';
    } else {
      var asked = SRC.list.filter(function (x) { return S.src[x.id] && S.src[x.id].state !== 'error'; }).map(function (x) { return x.short; });
      h = '<h2>No images found</h2><p>' + esc(asked.join(', ')) + (asked.length === 1 ? ' has' : ' have') + ' nothing for "' + esc(S.entry.n) + '"' + (down.length ? '. ' + esc(down.map(function (k) { return SRC.byId[k].short; }).join(', ')) + ' did not answer' : '') + '.</p>' +
        '<p>Try another name, or look in the <a href="?index">A–Z list</a>.</p>';
    }
    el.innerHTML = h;
    el.hidden = false;
  }

  /* ---------------- facets ---------------- */
  function renderFacets() {
    var box = $('facetBox');
    if (!S.entry) { box.innerHTML = ''; return; }
    var h = '';
    // toggles for hidden kinds
    h += '<fieldset class="facet"><legend>Also show</legend>' +
      (S.entry.con ? toggle('inside', 'Objects inside ' + S.entry.n, S.f.inside, S.hidden.inside) : '') +
      toggle('ill', 'Artist illustrations', S.f.ill, S.hidden.ill) +
      toggle('evt', 'Event and facility photos', S.f.evt, S.hidden.evt) +
      toggle('weak', 'Weaker matches', S.f.weak, S.hidden.weak) + '</fieldset>';
    FACETS.forEach(function (F) {
      var counts = {};
      S.base.forEach(function (r) {
        if (!passAll(r, F)) { return; }
        F.get(r).forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
      });
      S.f[F.id].forEach(function (v) { if (!counts[v]) { counts[v] = 0; } });
      var vals = Object.keys(counts).sort(function (a, b) { return (a === 'none') - (b === 'none') || counts[b] - counts[a] || F.label(a).localeCompare(F.label(b)); });
      if (vals.length <= 1 && !S.f[F.id].length) { return; }
      var open = S.facetOpen[F.id], limit = 7;
      h += '<fieldset class="facet" data-facet="' + F.id + '"><legend>' + esc(F.name) + '</legend>';
      vals.forEach(function (v, i) {
        var on = S.f[F.id].indexOf(v) >= 0;
        if (i >= limit && !open && !on) { return; }
        h += '<label class="opt' + (counts[v] ? '' : ' zero') + '"><input type="checkbox" data-f="' + F.id + '" value="' + esc(v) + '"' + (on ? ' checked' : '') + '><span>' + esc(F.label(v)) + '</span><span class="n">' + counts[v] + '</span></label>';
      });
      if (vals.length > limit) { h += '<button type="button" class="linkbtn more-opts" data-more="' + F.id + '">' + (open ? 'Show fewer' : 'Show all ' + vals.length) + '</button>'; }
      h += '</fieldset>';
    });
    // resolution and years
    h += '<fieldset class="facet"><legend>Minimum size</legend><select id="fMp" aria-label="Minimum image size">' +
      [[0, 'Any size'], [1, '1 megapixel or more'], [4, '4 megapixels or more'], [10, '10 megapixels or more'], [25, '25 megapixels or more']].map(function (o) {
        return '<option value="' + o[0] + '"' + (S.f.mp === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></fieldset>';
    h += '<fieldset class="facet"><legend>Year</legend><div class="years"><label><span>From</span><input id="fY1" type="number" inputmode="numeric" min="1920" max="' + NOW_Y + '" placeholder="1920" value="' + (S.f.y1 || '') + '"></label>' +
      '<label><span>To</span><input id="fY2" type="number" inputmode="numeric" min="1920" max="' + NOW_Y + '" placeholder="' + NOW_Y + '" value="' + (S.f.y2 || '') + '"></label></div>' +
      '</fieldset>';
    box.innerHTML = h;
    var n = activeCount();
    $('filterCount').hidden = !n; $('filterCount').textContent = n;
  }
  function toggle(id, label, on, n, help) {
    return '<label class="opt tgl"><input type="checkbox" data-t="' + id + '"' + (on ? ' checked' : '') + '><span>' + esc(label) + '</span>' + (n ? '<span class="n">' + n + '</span>' : '') + '</label>';
  }
  function activeCount() {
    var n = 0;
    FACETS.forEach(function (F) { n += S.f[F.id].length; });
    if (S.f.mp) { n++; } if (S.f.y1 || S.f.y2) { n++; }
    if (S.f.ill) { n++; } if (S.f.evt) { n++; } if (S.f.weak) { n++; } if (S.f.inside) { n++; }
    return n;
  }
  function renderActive() {
    var chips = [];
    FACETS.forEach(function (F) {
      S.f[F.id].forEach(function (v) { chips.push({ k: F.id, v: v, t: F.name + ': ' + F.label(v) }); });
    });
    if (S.f.mp) { chips.push({ k: 'mp', t: 'At least ' + S.f.mp + ' MP' }); }
    if (S.f.y1 || S.f.y2) { chips.push({ k: 'y', t: 'Years ' + (S.f.y1 || 'any') + ' to ' + (S.f.y2 || 'now') }); }
    if (S.f.ill) { chips.push({ k: 'ill', t: 'Showing illustrations' }); }
    if (S.f.evt) { chips.push({ k: 'evt', t: 'Showing event photos' }); }
    if (S.f.weak) { chips.push({ k: 'weak', t: 'Showing weaker matches' }); }
    if (S.f.inside) { chips.push({ k: 'inside', t: 'Showing objects inside' }); }
    $('activeFilters').innerHTML = chips.map(function (c) {
      return '<button type="button" class="chip" data-k="' + c.k + '" data-v="' + esc(c.v || '') + '" aria-label="Remove filter ' + esc(c.t) + '">' + esc(c.t) + ' <span aria-hidden="true">×</span></button>';
    }).join('') + (chips.length > 1 ? '<button type="button" class="linkbtn" data-k="all">Clear all</button>' : '');
  }
  function changed() { pushFilters(); applyAndRender(false); }
  function clearFilters() {
    FACETS.forEach(function (F) { S.f[F.id] = []; });
    S.f.mp = 0; S.f.y1 = 0; S.f.y2 = 0; S.f.ill = false; S.f.evt = false; S.f.weak = false; S.f.inside = false;
    changed();
  }
  function openFilters() { document.body.classList.add('filters-open'); $('openFilters').setAttribute('aria-expanded', 'true'); var c = $('closeFilters'); if (c) { c.focus(); } }
  function closeFilters() { document.body.classList.remove('filters-open'); $('openFilters').setAttribute('aria-expanded', 'false'); }

  /* ---------------- browse and index ---------------- */
  function entryCard(e) {
    var aka = (e.a || []).filter(function (a) { return a !== e.n; }).slice(0, 3);
    var h = '<article class="entry"><h3><a href="' + objHref(e) + '">' + esc(e.n) + '</a></h3>';
    if (aka.length) { h += '<p class="aka">' + aka.map(esc).join(' · ') + '</p>'; }
    h += '<p>' + esc(e.d) + '</p>';
    if (e.l) { h += '<p class="look"><span>Look for</span> ' + esc(e.l) + '</p>'; }
    if (e.o && e.o.length) {
      h += '<p class="objs"><span>Find here</span> ' + e.o.map(function (id) { var x = CAT.BY_ID[id]; return x ? '<a href="' + objHref(x) + '">' + esc(x.n) + '</a>' : ''; }).filter(Boolean).join(' · ') + '</p>';
    }
    h += '<p><a class="btn small" href="' + objHref(e) + '">See images</a></p></article>';
    return h;
  }
  function showBrowse(id) {
    var cat = null;
    CAT.CATEGORIES.forEach(function (c) { if (c.id === id) { cat = c; } });
    if (!cat) { cat = CAT.CATEGORIES[0]; }
    show('browse'); setTitle(cat.name);
    $('browseTabs').innerHTML = CAT.CATEGORIES.map(function (c) {
      return '<a href="?browse=' + c.id + '" role="tab" aria-selected="' + (c.id === cat.id) + '"' + (c.id === cat.id ? ' class="on"' : '') + '>' + esc(c.name) + '</a>';
    }).join('');
    var list = CAT.ENTRIES.filter(function (e) { return e.c === cat.id; });
    $('browseHead').innerHTML = '<h1 class="page-title">' + esc(cat.name) + '</h1><p class="muted">' + esc(cat.blurb) + ' ' + list.length + ' in the index.</p>';
    $('browseList').innerHTML = list.map(entryCard).join('');
    var on = $('browseTabs').querySelector('.on');
    if (on && on.scrollIntoView && window.innerWidth < 800) { try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) { /* old */ } }
  }
  var indexBuilt = false;
  function showIndex() {
    show('index'); setTitle('Index');
    if (!indexBuilt) { buildIndex(''); indexBuilt = true; }
  }
  function buildIndex(filter) {
    var k = CORE.normKey(filter);
    var list = CAT.ENTRIES.filter(function (e) {
      if (!k) { return true; }
      return [e.n].concat(e.a).some(function (n) { return CORE.normKey(n).indexOf(k) >= 0; });
    }).sort(function (a, b) { return a.n.localeCompare(b.n); });
    var groups = {}, order = [];
    list.forEach(function (e) {
      var L = e.n.charAt(0).toUpperCase();
      if (!/[A-Z]/.test(L)) { L = '#'; }
      if (!groups[L]) { groups[L] = []; order.push(L); }
      groups[L].push(e);
    });
    $('indexList').innerHTML = order.length ? order.map(function (L) {
      return '<section class="az-group"><h2>' + L + '</h2><ul>' + groups[L].map(function (e) {
        var aka = (e.a || []).filter(function (a) { return a !== e.n; }).slice(0, 4);
        return '<li><a href="' + objHref(e) + '">' + esc(e.n) + '</a> <span class="muted">' + esc(catName(e.c)) + (aka.length ? ' · ' + aka.map(esc).join(', ') : '') + '</span></li>';
      }).join('') + '</ul></section>';
    }).join('') : '<p class="muted">Nothing in the index matches. Try the search box instead: catalogue numbers like M100 or NGC 2264 work there too.</p>';
  }

  /* ---------------- about ---------------- */
  var aboutDone = false;
  function showAbout() {
    show('about'); setTitle('About');
    if (aboutDone) { return; }
    aboutDone = true;
    $('sourceList').innerHTML = '<dl class="srcs">' +
      '<dt><a href="https://science.nasa.gov/" target="_blank" rel="noopener">NASA Science</a></dt><dd>New Webb, Hubble and other NASA releases, and Astronomy Picture of the Day.</dd>' +
      '<dt><a href="https://images.nasa.gov/" target="_blank" rel="noopener">NASA Image and Video Library</a></dt><dd>NASA\'s archive back to the 1920s.</dd>' +
      '<dt><a href="https://commons.wikimedia.org/" target="_blank" rel="noopener">Wikimedia Commons</a></dt><dd>Open-licence releases from ESA, ESA/Hubble, ESA/Webb, ESO, NOIRLab and other observatories. Personal uploads are left out.</dd>' +
      '<dt><a href="https://esawebb.org/images/" target="_blank" rel="noopener">ESA/Webb</a>, <a href="https://www.eso.org/public/images/" target="_blank" rel="noopener">ESO</a>, <a href="https://noirlab.edu/public/images/" target="_blank" rel="noopener">NOIRLab</a></dt><dd>Their newest releases from their own feeds, plus their own archive search sorted newest first. Pictures the archive lists without a date are placed by their position in that newest-first list.</dd>' +
      '<dt><a href="https://aladin.cds.unistra.fr/AladinLite/" target="_blank" rel="noopener">Sky surveys (CDS Strasbourg)</a></dt><dd>For stars, nebulae, galaxies, clusters and constellations: the object\'s patch of sky from the Digitized Sky Survey, Pan-STARRS, the Legacy Surveys, 2MASS (near-infrared), GALEX (ultraviolet), WISE (mid-infrared), XMM-Newton (X-rays) and Mellinger\'s Milky Way panorama.</dd>' +
      '<dt><a href="https://www.swpc.noaa.gov/products/goes-solar-ultraviolet-imager-suvi" target="_blank" rel="noopener">GOES SUVI</a>, <a href="https://soho.nascom.nasa.gov/data/realtime-images.html" target="_blank" rel="noopener">SOHO</a></dt><dd>The Sun as it looked minutes ago, from NOAA\'s weather satellite and from SOHO and SDO.</dd>' +
      '<dt><a href="https://www.star.nesdis.noaa.gov/GOES/index.php" target="_blank" rel="noopener">GOES</a>, <a href="https://epic.gsfc.nasa.gov/" target="_blank" rel="noopener">EPIC</a></dt><dd>The whole Earth within the last hour from NOAA\'s GOES-19 and GOES-18, and today from a million miles out.</dd>' +
      '<dt><a href="https://science.nasa.gov/mission/mars-2020-perseverance/raw-images/" target="_blank" rel="noopener">Perseverance</a>, <a href="https://mars.nasa.gov/msl/multimedia/raw-images/" target="_blank" rel="noopener">Curiosity</a></dt><dd>Both rovers\' newest pictures from Mars, usually from the last day or two.</dd>' +
      '<dt>ESA/Hubble</dt><dd>Its site cannot be read from here, so each results page links to its search. Its releases still come through Commons.</dd></dl>';
    showKeyState();
  }

  /* ---------------- autocomplete ---------------- */
  function setupSearch(formId, inputId, listId) {
    var form = $(formId), input = $(inputId), list = $(listId), items = [], active = -1;
    function close() { list.hidden = true; list.innerHTML = ''; items = []; active = -1; input.setAttribute('aria-expanded', 'false'); }
    function render() {
      var q = input.value.trim();
      if (q.length < 1) { close(); return; }
      items = CORE.suggest(q, 7);
      if (!items.length) { close(); return; }
      list.innerHTML = items.map(function (e, i) {
        return '<li role="option" id="' + listId + '-' + i + '" data-i="' + i + '"' + (i === active ? ' aria-selected="true" class="on"' : '') + '><span>' + esc(e.n) + '</span><span class="muted">' + esc(catName(e.c)) + '</span></li>';
      }).join('');
      list.hidden = false; input.setAttribute('aria-expanded', 'true');
    }
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-controls', listId);
    input.addEventListener('input', function () { active = -1; render(); });
    input.addEventListener('keydown', function (e) {
      if (list.hidden) { return; }
      if (e.key === 'ArrowDown') { active = Math.min(items.length - 1, active + 1); render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { active = Math.max(-1, active - 1); render(); e.preventDefault(); }
      else if (e.key === 'Escape') { close(); }
      if (active >= 0) { input.setAttribute('aria-activedescendant', listId + '-' + active); } else { input.removeAttribute('aria-activedescendant'); }
    });
    input.addEventListener('blur', function () { setTimeout(close, 180); });
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('li') : null;
      if (!li) { return; }
      var en = items[+li.getAttribute('data-i')];
      close(); input.blur();
      go(objHref(en));
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (active >= 0 && items[active]) { var en = items[active]; close(); input.blur(); go(objHref(en)); return; }
      var q = input.value.trim();
      close();
      if (!q) { input.focus(); return; }
      input.blur();
      go(buildQS({ q: q }));
    });
  }

  /* ---------------- NASA key (About page) ---------------- */
  function showKeyState() {
    var stored = null; try { stored = localStorage.getItem('ak:apodKey'); } catch (e) { /* ignore */ }
    $('keyInput').value = stored || '';
    $('keyState').textContent = stored ? 'Your key is saved in this browser.' : '';
  }

  /* ---------------- events ---------------- */
  function bind() {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) { return; }
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!a || a.target === '_blank') { return; }
      var href = a.getAttribute('href') || '';
      if (href.charAt(0) === '?' || href === './') {
        e.preventDefault();
        go(href === './' ? location.pathname : href);
        if (href === './') { $('bigQ').focus(); }
      }
    });
    window.addEventListener('popstate', route);
    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('filters-open')) { return; }
      if (e.target === document.body || (e.target.id === 'scrim')) { closeFilters(); }
    });

    // opening cards in the results grid
    $('grid').addEventListener('click', function (e) {
      var c = e.target.closest ? e.target.closest('.card[data-id]') : null;
      if (!c) { return; }
      var id = c.getAttribute('data-id'), idx = -1;
      for (var i = 0; i < S.view.length; i++) { if (S.view[i].id === id) { idx = i; break; } }
      if (idx < 0) { return; }
      VIEW.open(S.view, idx, {
        objectName: S.entry && !S.entry.freeText ? S.entry.n : (S.entry ? '"' + S.entry.n + '"' : null),
        entry: S.entry && !S.entry.freeText ? S.entry : null,
        onClose: function (i) {
          if (i >= S.limit) { S.limit = Math.ceil((i + 1) / PAGE) * PAGE; renderGrid(); }
          var el = document.querySelector('#grid .card[data-i="' + i + '"]');
          if (el) { el.focus(); if (el.scrollIntoView) { try { el.scrollIntoView({ block: 'nearest' }); } catch (x) { el.scrollIntoView(); } } }
        }
      });
    });
    // broken thumbnails
    document.addEventListener('error', function (e) {
      var t = e.target;
      if (t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('thumb')) {
        t.parentNode.classList.add('broken');
        t.parentNode.setAttribute('data-msg', 'Preview did not load');
        t.removeAttribute('src');
        var c = t.closest ? t.closest('#grid .card[data-id]') : null;
        if (c) { dropRecord(c.getAttribute('data-id')); }
      }
    }, true);
    document.addEventListener('load', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'IMG' || !t.getAttribute('data-blank')) { return; }
      if (blankPicture(t)) {
        var c = t.closest ? t.closest('#grid .card[data-id]') : null;
        if (c) { c.classList.add('gone'); dropRecord(c.getAttribute('data-id')); }
      }
    }, true);

    $('sort').addEventListener('change', function () { S.sort = this.value; changed(); });
    $('openFilters').addEventListener('click', openFilters);
    $('closeFilters').addEventListener('click', closeFilters);
    $('clearFilters').addEventListener('click', clearFilters);
    $('facetBox').addEventListener('change', function (e) {
      var t = e.target;
      if (t.getAttribute('data-t')) { S.f[t.getAttribute('data-t')] = t.checked; changed(); return; }
      var f = t.getAttribute('data-f');
      if (f) {
        var arr = S.f[f], v = t.value, i = arr.indexOf(v);
        if (t.checked && i < 0) { arr.push(v); } else if (!t.checked && i >= 0) { arr.splice(i, 1); }
        changed(); return;
      }
      if (t.id === 'fMp') { S.f.mp = +t.value || 0; changed(); return; }
      if (t.id === 'fY1' || t.id === 'fY2') {
        var y1 = +$('fY1').value || 0, y2 = +$('fY2').value || 0;
        if (y1 && y2 && y1 > y2) { var s = y1; y1 = y2; y2 = s; }
        S.f.y1 = y1; S.f.y2 = y2; changed();
      }
    });
    $('facetBox').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-more]') : null;
      if (b) { var id = b.getAttribute('data-more'); S.facetOpen[id] = !S.facetOpen[id]; renderFacets(); }
    });
    $('activeFilters').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-k]') : null;
      if (!b) { return; }
      var k = b.getAttribute('data-k'), v = b.getAttribute('data-v');
      if (k === 'all') { clearFilters(); return; }
      if (k === 'mp') { S.f.mp = 0; } else if (k === 'y') { S.f.y1 = 0; S.f.y2 = 0; }
      else if (k === 'ill' || k === 'evt' || k === 'weak' || k === 'inside') { S.f[k] = false; }
      else { var arr = S.f[k], i = arr.indexOf(v); if (i >= 0) { arr.splice(i, 1); } }
      changed();
    });
    $('hiddenNote').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-show]') : null;
      if (b) { S.f[b.getAttribute('data-show')] = true; changed(); }
    });
    $('empty').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) { return; }
      if (b.getAttribute('data-act') === 'clear') { clearFilters(); }
      if (b.getAttribute('data-act') === 'retry') { Object.keys(S.src).forEach(function (k) { if (S.src[k].state === 'error') { retrySource(k); } }); }
    });
    $('loadMore').addEventListener('click', function () { more(); });
    $('indexFilter').addEventListener('input', function () { buildIndex(this.value); });

    // NASA key on the About page
    $('keySave').addEventListener('click', function () {
      var v = $('keyInput').value.trim();
      if (v && !/^[A-Za-z0-9_-]{8,64}$/.test(v)) { $('keyState').textContent = 'That does not look like a NASA key. Keys are letters and numbers, about 40 characters long.'; return; }
      SRC.setApodKey(v || null);
      $('keyState').textContent = v ? 'Saved in this browser.' : 'Removed.';
      homeDone = false; S.key = null;
    });
    $('keyClear').addEventListener('click', function () { SRC.setApodKey(null); $('keyInput').value = ''; $('keyState').textContent = 'Removed.'; homeDone = false; S.key = null; });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (document.body.classList.contains('filters-open')) { closeFilters(); $('openFilters').focus(); }
      }
      if (e.key === '/' && !VIEW.isOpen() && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) {
        e.preventDefault();
        var inp = $('v-home').hidden ? $('miniQ') : $('bigQ');
        inp.focus();
      }
    });

    // back to top, after a long scroll on a results page
    var topBtn = $('toTop'), topTick = false;
    window.addEventListener('scroll', function () {
      if (topTick) { return; }
      topTick = true;
      window.requestAnimationFrame(function () { topTick = false; topBtn.hidden = !(window.scrollY > 1400 && !$('v-results').hidden); });
    }, { passive: true });
    topBtn.addEventListener('click', function () {
      var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      $('main').focus({ preventScroll: true });
    });

    // infinite scroll
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) { if (en.isIntersecting && !$('v-results').hidden) { more(true); } });
      }, { rootMargin: '900px 0px' });
      io.observe($('loadState'));
    }
  }
  function more(auto) {
    if (!S.entry) { return; }
    if (S.limit < S.view.length) { S.limit += PAGE; renderGrid(); renderLoadState(); return; }
    if (S.windows.length && !S.loading && !S.failed) { S.limit += PAGE; loadNext(); }
    else if (!auto) { renderLoadState(); }
  }

  function init() {
    VIEW.init();
    setupSearch('bigSearch', 'bigQ', 'bigSug');
    setupSearch('miniSearch', 'miniQ', 'miniSug');
    bind();
    route();
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
