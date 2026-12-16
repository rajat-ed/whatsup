/*
  What's up? (Aakash ma K chha?) — image sources
  ---------------------------------
  Each source is one object with the same shape (an "adapter"):
    id, name, tier (1 = original archive, 2 = curated selection), homepage
    search(entry, plan)  -> Promise<{ records, total, hasMore, error }>
    recent(n)            -> Promise<{ records, error }>        (optional)
  Adapters never throw. A failed source returns { error } and the other sources carry on.

  Only sources that a web browser may call directly are used here, because the site
  has no server (it runs on GitHub Pages). See docs/SOURCES.md for what was checked.
*/
(function (root) {
  'use strict';
  var CORE = root.AK_CORE;
  var CONFIG = root.AK_CONFIG || {};

  /* ---------------- fetch with queue, timeout, retry and cache ---------------- */
  var MAX_PARALLEL = 4, running = 0, waiting = [];
  var memCache = {};

  function cacheGet(url, store, maxAgeMs) {
    if (memCache[url] && Date.now() - memCache[url].t < maxAgeMs) { return memCache[url].v; }
    try {
      var raw = store && store.getItem('ak:' + url);
      if (raw) {
        var o = JSON.parse(raw);
        if (Date.now() - o.t < maxAgeMs) { memCache[url] = o; return o.v; }
        store.removeItem('ak:' + url);
      }
    } catch (e) { /* storage blocked or full: fine */ }
    return null;
  }
  function cachePut(url, value, store) {
    var o = { t: Date.now(), v: value };
    memCache[url] = o;
    try {
      var s = JSON.stringify(o);
      if (store && s.length < 1500000) { store.setItem('ak:' + url, s); }
    } catch (e) {
      try { // storage full: drop our old entries and give up quietly
        for (var i = store.length - 1; i >= 0; i--) { var k = store.key(i); if (k && k.indexOf('ak:http') === 0) { store.removeItem(k); } }
      } catch (e2) { /* ignore */ }
    }
  }
  function storage(kind) { try { var s = root[kind]; s.setItem('ak:t', '1'); s.removeItem('ak:t'); return s; } catch (e) { return null; } }
  var SESSION = storage('sessionStorage');
  var LOCAL = storage('localStorage');
  // How long an answer is reused. Anything that can hold a picture released today (the newest page of a
  // search, a feed, a live camera) is asked again after 5 minutes; older pages, which do not change, are kept longer.
  var FRESH = 5 * 60000, SETTLED = 6 * 3600000;

  function schedule(fn) {
    return new Promise(function (resolve) {
      function go() {
        running++;
        fn().then(function (v) { running--; next(); resolve(v); });
      }
      function next() { if (waiting.length && running < MAX_PARALLEL) { waiting.shift()(); } }
      if (running < MAX_PARALLEL) { go(); } else { waiting.push(go); }
    });
  }

  // Returns { ok, data, status, kind } and never throws.
  function getJSON(url, opts) {
    opts = opts || {};
    var cached = cacheGet(url, opts.store, opts.maxAge || 3600000);
    if (cached) { return Promise.resolve({ ok: true, data: cached, cached: true }); }
    function attempt(n) {
      return schedule(function () {
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = setTimeout(function () { if (ctrl) { ctrl.abort(); } }, opts.timeout || 12000);
        var p = fetch(url, ctrl ? { signal: ctrl.signal } : undefined).then(function (res) {
          clearTimeout(timer);
          if (!res.ok) { return { ok: false, status: res.status, kind: res.status === 429 ? 'rate' : res.status >= 500 ? 'server' : 'http' }; }
          return (opts.text ? res.text() : res.json()).then(function (data) { return { ok: true, data: data }; }, function () { return { ok: false, kind: 'parse' }; });
        }, function (err) {
          clearTimeout(timer);
          return { ok: false, kind: err && err.name === 'AbortError' ? 'timeout' : 'network' };
        });
        return p;
      }).then(function (r) {
        if (!r.ok && n === 0 && !opts.noRetry && (r.kind === 'timeout' || r.kind === 'network' || r.kind === 'server' || r.kind === 'rate')) {
          return new Promise(function (res) { setTimeout(res, r.kind === 'rate' ? 4000 : 1500); }).then(function () { return attempt(1); });
        }
        if (r.ok) { cachePut(url, r.data, opts.store); }
        return r;
      });
    }
    if (typeof fetch === 'undefined') { return Promise.resolve({ ok: false, kind: 'old-browser' }); }
    return attempt(0);
  }

  function errorText(r, sourceName) {
    var map = {
      timeout: sourceName + ' did not answer in time.',
      network: sourceName + ' could not be reached. Check the internet connection, or the source may be down.',
      server: sourceName + ' had a server error.',
      rate: sourceName + ' says too many requests were made. Wait a while, or add your own NASA API key on the About page.',
      http: sourceName + ' refused the request (error ' + (r.status || '') + ').',
      parse: sourceName + ' sent a reply this site could not read.',
      'old-browser': 'This browser is too old to fetch images. Please update it.'
    };
    return map[r.kind] || (sourceName + ' failed.');
  }

  /* ---------------- shared helpers ---------------- */
  function ext(url) { var m = /\.([a-z0-9]{2,5})(?:\?|$)/i.exec(url || ''); return m ? m[1].toLowerCase().replace('jpeg', 'jpg').replace('tiff', 'tif') : null; }
  function isoDay(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function enrich(rec) {
    var c = CORE.classify(rec);
    rec.cls = c.cls; rec.clsBasis = c.basis;
    if (rec.fixedCls) { rec.cls = rec.fixedCls; rec.clsBasis = 'Known from the instrument or survey that made it'; }
    rec.bands = CORE.bands(rec);
    rec.missions = CORE.missions(rec);
    rec.instruments = CORE.instruments(rec);
    rec.format = ext(rec.originalUrl);
    titleYear(rec);
    return rec;
  }
  // A release year written in the title, as "(2006)" or "| 2005 |", beats a later copy or site-move date.
  function titleYear(rec) {
    var m = /\((19[9]\d|20\d\d)\)|\|\s*(19[9]\d|20\d\d)\s*\|/.exec(rec.title || '');
    if (!m || !rec.sortDate) { return; }
    var y = +(m[1] || m[2]);
    if (y > new Date().getFullYear() || y >= +String(rec.sortDate).slice(0, 4) - 1) { return; }
    rec.sortDate = String(y);
    rec.sortDateLabel = 'Year written in the title';
    rec.dateRows = [{ label: 'Year written in the title', value: String(y) }].concat(rec.dateRows || []);
  }

  /* =====================================================================
     NASA Image and Video Library  (images-api.nasa.gov, no key needed)
     ===================================================================== */
  var NASA_IVL = {
    id: 'nasa-ivl',
    name: 'NASA Image and Video Library',
    short: 'NASA Library',
    tier: 1,
    homepage: 'https://images.nasa.gov/',
    terms: 'http://www.nasa.gov/audience/formedia/features/MP_Photo_Guidelines.html',
    api: 'https://images-api.nasa.gov/search',

    normalize: function (item) {
      var d = (item.data && item.data[0]) || {};
      if (d.media_type && d.media_type !== 'image') { return null; }
      var links = item.links || [];
      var by = {};
      links.forEach(function (l) {
        if (!l.href || l.render !== 'image') { return; }
        var m = /~(orig|large|medium|small|thumb)\.[a-z]+$/i.exec(l.href);
        var key = m ? m[1].toLowerCase() : (l.rel === 'canonical' ? 'orig' : l.rel === 'preview' ? 'thumb' : 'other');
        by[key] = { url: l.href.replace(/^http:/, 'https:'), w: l.width || null, h: l.height || null, size: l.size || null };
      });
      var orig = by.orig || by.large || by.medium || by.small || by.thumb;
      if (!orig) { return null; }
      var desc = d.description || '';
      var pj = /https?:\/\/photojournal\.jpl\.nasa\.gov\/catalog\/(PIA\d+)/.exec(desc);
      var rec = {
        id: 'nasa-ivl:' + d.nasa_id,
        sourceId: this.id, sourceName: this.name, sourceShort: this.short, sourceTier: this.tier,
        sourceRecordId: d.nasa_id,
        sourceUrl: 'https://images.nasa.gov/details/' + encodeURIComponent(d.nasa_id),
        title: d.title || d.nasa_id,
        description: desc.replace(/\s*https?:\/\/photojournal\.jpl\.nasa\.gov\/catalog\/PIA\d+\s*$/, '').trim(),
        description508: d.description_508 || '',
        keywords: d.keywords || [],
        center: d.center || null,
        photographer: d.photographer || null,
        credit: d.secondary_creator || d.photographer || null,
        album: d.album ? [].concat(d.album).join(', ') : null,
        location: d.location || null,
        // The library gives one date, "date_created". It is shown under that name and never relabelled
        // as an observation or release date.
        dates: { created: d.date_created ? d.date_created.slice(0, 10) : null },
        sortDate: d.date_created ? d.date_created.slice(0, 10) : null,
        sortDateLabel: 'Date created',
        thumbUrl: (by.thumb || by.small || by.medium || orig).url,
        previewUrl: (by.large || by.medium || by.small || orig).url,
        mediumUrl: (by.medium || by.small || by.large || orig).url,
        originalUrl: orig.url,
        width: orig.w, height: orig.h, bytes: orig.size,
        variants: Object.keys(by).map(function (k) { return { name: k, url: by[k].url, w: by[k].w, h: by[k].h, size: by[k].size }; }),
        otherPages: pj && pj[1] === d.nasa_id ? [{ name: 'JPL Photojournal', url: pj[0].replace(/^http:/, 'https:') }] : [],
        rights: {
          text: 'NASA material is generally not copyrighted in the United States. Keep the credit line. Some images include material owned by others; the credit line says who.',
          url: this.terms,
          download: true
        },
        fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },

    // One page of results for one search term inside one year window.
    page: function (term, win, pageNo) {
      var self = this;
      var url = this.api + '?q=' + encodeURIComponent(term) + '&media_type=image' +
        (win.from ? '&year_start=' + win.from : '') + (win.to ? '&year_end=' + win.to : '') +
        '&page=' + pageNo + '&page_size=100';
      var t0 = Date.now();
      // Year windows that include this year can gain pictures any day; older windows are settled.
      var live = !win.to || win.to >= new Date().getFullYear();
      return getJSON(url, { store: SESSION, maxAge: live ? (pageNo === 1 ? FRESH : 30 * 60000) : SETTLED }).then(function (r) {
        if (!r.ok) { return { error: errorText(r, self.name), errorKind: r.kind, records: [], total: 0, ms: Date.now() - t0 }; }
        var col = r.data && r.data.collection;
        if (!col) { return { error: errorText({ kind: 'parse' }, self.name), records: [], total: 0 }; }
        var recs = (col.items || []).map(function (it) { return self.normalize(it); }).filter(Boolean);
        var total = (col.metadata && col.metadata.total_hits) || recs.length;
        return { records: recs, total: total, hasMore: pageNo * 100 < Math.min(total, 10000), ms: Date.now() - t0, cached: !!r.cached };
      });
    },

    recent: function () {
      // Newest astronomy images: a few broad sky terms over the last two years, newest first.
      var self = this, y = new Date().getFullYear();
      var terms = ['nebula', 'galaxy', 'Webb', 'Hubble', 'planet'];
      return Promise.all(terms.map(function (t) { return self.page(t, { from: y - 1, to: y }, 1); })).then(function (all) {
        var recs = [], errs = [];
        all.forEach(function (a) { if (a.error) { errs.push(a.error); } recs = recs.concat(a.records); });
        return { records: CORE.dedupe(recs), error: recs.length ? null : (errs[0] || null) };
      });
    }
  };

  /* =====================================================================
     NASA Astronomy Picture of the Day  (api.nasa.gov, key needed)
     One image a day, chosen by two astronomers. Used for the "recent" strip
     and, for search, matched against the last 365 days of pictures.
     ===================================================================== */
  function apodKey() {
    try { var k = LOCAL && LOCAL.getItem('ak:apodKey'); if (k) { return k; } } catch (e) { /* ignore */ }
    return CONFIG.nasaApiKey || 'DEMO_KEY';
  }
  // APOD dates follow US Eastern time; asking for a day that has not started there is an error.
  function apodToday() {
    var now = new Date();
    try {
      var parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
      if (/^\d{4}-\d{2}-\d{2}$/.test(parts)) { return parts; }
    } catch (e) { /* old browser */ }
    return isoDay(new Date(now.getTime() - 5 * 3600000 - now.getTimezoneOffset() * 60000));
  }
  function minusDays(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); }

  var APOD = {
    id: 'apod',
    name: 'Astronomy Picture of the Day',
    short: 'APOD',
    tier: 2,
    homepage: 'https://science.nasa.gov/apod/',
    api: 'https://api.nasa.gov/planetary/apod',
    status: null,

    normalize: function (o) {
      if (!o || !o.date || o.media_type !== 'image' || !o.url) { return null; }
      var credit = o.copyright ? String(o.copyright).replace(/\s+/g, ' ').trim() : null;
      var rec = {
        id: 'apod:' + o.date,
        sourceId: this.id, sourceName: this.name, sourceShort: this.short, sourceTier: this.tier,
        sourceRecordId: o.date,
        // APOD moved to science.nasa.gov in 2026 and its new day pages use title-based addresses that
        // cannot be built reliably, so the traceable link is the image file itself plus the archive.
        sourceUrl: (o.hdurl || o.url).replace(/^http:/, 'https:'),
        sourceUrlIsFile: true,
        otherPages: [{ name: 'APOD archive (find ' + o.date + ')', url: 'https://science.nasa.gov/apod/archive/' }],
        title: o.title || ('APOD ' + o.date),
        description: o.explanation || '',
        description508: '',
        keywords: [],
        center: null, photographer: null,
        credit: credit,
        dates: { published: o.date },
        sortDate: o.date,
        sortDateLabel: 'Published on APOD',
        thumbUrl: o.url.replace(/^http:/, 'https:'),
        previewUrl: o.url.replace(/^http:/, 'https:'),
        mediumUrl: o.url.replace(/^http:/, 'https:'),
        originalUrl: (o.hdurl || o.url).replace(/^http:/, 'https:'),
        width: null, height: null, bytes: null,
        variants: [{ name: 'page size', url: o.url }, o.hdurl ? { name: 'high resolution', url: o.hdurl } : null].filter(Boolean),
        rights: credit ? {
          text: 'Copyright: ' + credit + '. Ask the owner before reusing this image.',
          url: 'https://science.nasa.gov/apod/', download: false
        } : {
          text: 'The APOD data gives no copyright owner for this picture. Check the credit line on the APOD page before reuse.',
          url: 'https://science.nasa.gov/apod/', download: true
        },
        fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },

    range: function (start, end, store, maxAge) {
      var self = this;
      var url = this.api + '?api_key=' + encodeURIComponent(apodKey()) + '&start_date=' + start + '&end_date=' + end + '&thumbs=true';
      var t0 = Date.now();
      return getJSON(url, { store: store, maxAge: maxAge, timeout: 15000 }).then(function (r) {
        if (!r.ok) {
          self.status = { error: errorText(r, self.name), kind: r.kind };
          return { error: self.status.error, errorKind: r.kind, records: [], ms: Date.now() - t0 };
        }
        self.status = { ok: true };
        var arr = Array.isArray(r.data) ? r.data : [r.data];
        return { records: arr.map(function (o) { return self.normalize(o); }).filter(Boolean), ms: Date.now() - t0, cached: !!r.cached };
      });
    },

    recent: function (days) {
      var end = apodToday();
      return this.range(minusDays(end, (days || 9) - 1), end, SESSION, FRESH);
    },

    // APOD has no search. We fetch the last 365 days and match the object's names against those titles
    // and texts. Past days never change, so they are kept for a day; the last week is asked again every
    // 5 minutes, so today's picture shows the day it is published.
    _year: null,
    yearIndex: function () {
      if (this._year && Date.now() - this._yearAt < FRESH) { return this._year; }
      var end = apodToday(), split = minusDays(end, 7);
      var self = this;
      this._yearAt = Date.now();
      this._year = Promise.all([this.range(minusDays(end, 364), minusDays(split, 1), LOCAL, 24 * 3600000), this.range(split, end, SESSION, FRESH)]).then(function (two) {
        var bad = two[0].error ? two[0] : two[1].error ? two[1] : null;
        if (bad && !(two[0].records.length + two[1].records.length)) { self._year = null; return bad; }
        return { records: two[1].records.concat(two[0].records), ms: Math.max(two[0].ms || 0, two[1].ms || 0), cached: two[0].cached && two[1].cached };
      });
      return this._year;
    },

    search: function (entry) {
      return this.yearIndex().then(function (r) {
        if (r.error) { return { error: r.error, errorKind: r.errorKind, records: [], total: 0, hasMore: false, ms: r.ms }; }
        var hits = r.records.filter(function (rec) { return CORE.relevance(rec, entry).score >= 0.6; });
        return { records: hits, total: hits.length, hasMore: false, ms: r.ms, cached: r.cached };
      });
    }
  };


  /* ---------------- text helpers for HTML fields ---------------- */
  var ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…', deg: '°', prime: '′', Prime: '″' };
  function decodeEntities(t) {
    return String(t || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) {
      if (e.charAt(0) === '#') { var n = e.charAt(1).toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return String.fromCodePoint(n); } catch (er) { return ''; } }
      return ENT.hasOwnProperty(e) ? ENT[e] : m;
    });
  }
  // Plain text from a source's HTML. The text is only ever shown escaped, never as HTML.
  // Some uploads keep their file name as the title ("STScI-H-M16wide_1x-1920x1080-00001_print.jpg").
  function looksLikeFileName(t) {
    t = String(t || '').trim();
    return /\.(jpe?g|png|tiff?|gif|webp)$/i.test(t) || (!/\s/.test(t) && t.length > 14 && /[_-]/.test(t) && /\d/.test(t));
  }
  // A short title from the first sentence of a caption or alt text, or null if it would be too long to read as one.
  function titleFromText(txt) {
    txt = String(txt || '').replace(/^(Image|Photo)\s*(credit|copyright)[^.]*\.\s*/i, '').trim();
    if (!txt) { return null; }
    // A heading glued to the text that follows it ("Webb NIRCam ImageThe Pillars of Creation are…").
    var glued = /^([^\n.!?]{6,70}?[a-z]{3})(?=[A-Z])/.exec(txt);
    if (glued && /\s/.test(glued[1])) { return glued[1].trim(); }
    var m1 = /^[\s\S]*?[.!?](?=\s|$)/.exec(txt); var first = (m1 ? m1[0] : txt).replace(/[.!?]+$/, '').trim();
    if (first.length >= 8 && first.length <= 80) { return first; }
    // The first clause only when it reads as a name, not as an opening phrase ("During the eclipse,").
    var clause = first.split(/[,;:–—]\s/)[0].trim();
    var opener = /^(?:during|from|while|when|whilst|located|in|on|at|after|before|these|this|those|as|although|because|since|here|now|with|for|over|using|seen|taken|for the|like|unlike|today|tonight|if)\b/i;
    if (clause.length >= 8 && clause.length <= 80 && clause.split(/\s+/).length >= 3 && !opener.test(clause)) { return clause; }
    if (first.length < 8) { return null; }
    var cut = first.slice(0, 72); var sp = cut.lastIndexOf(' ');
    return (sp > 30 ? cut.slice(0, sp) : cut).replace(/[\s,;:–—-]+$/, '') + '…';
  }
  function creditFromText(txt) {
    var m = /\b(?:Image\s+)?Credits?(?:\s*(?:&|and)\s*Copyright)?\s*:\s*([^\n]{3,200}?)(?:\s*$|\s{2,}|\.\s)/i.exec(String(txt || ''));
    return m ? m[1].trim() : null;
  }

  function stripHtml(h) {
    return decodeEntities(String(h || '')
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<div[^>]*display:\s*none[\s\S]*?<\/div>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
      .replace(/<[^>]+>/g, ' '))
      .replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  var MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  var MONTH_LIST = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // The year (and month) kept in a NASA file's folder. Returns { day: 'YYYY-MM' or 'YYYY', text, apod } or null.
  function filedDate(url) {
    var u = String(url || ''), m, now = new Date().getFullYear();
    m = /\/apod\/apod\/((?:19|20)\d\d)\/([a-z]+)\//i.exec(u);
    if (m && MONTHS[m[2].toLowerCase()] && +m[1] >= 1995 && +m[1] <= now) {
      return { day: m[1] + '-' + pad2(MONTHS[m[2].toLowerCase()]), text: MONTH_LIST[MONTHS[m[2].toLowerCase()] - 1] + ' ' + m[1], apod: true };
    }
    m = /\/((?:19|20)\d\d)\/(0[1-9]|1[0-2])\//.exec(u);
    if (m && +m[1] >= 1990 && +m[1] <= now) { return { day: m[1] + '-' + m[2], text: MONTH_LIST[+m[2] - 1] + ' ' + m[1] }; }
    m = /\/((?:19|20)\d\d)\//.exec(u);
    if (m && +m[1] >= 1990 && +m[1] <= now) { return { day: m[1], text: m[1] }; }
    return null;
  }
  function monthsBetween(a, b) {
    var ya = +String(a).slice(0, 4), ma = +String(a).slice(5, 7) || 1, yb = +String(b).slice(0, 4), mb = +String(b).slice(5, 7) || 1;
    return (yb - ya) * 12 + (mb - ma);
  }
  // How a release date reads: "2023", "April 2023" or the day as given.
  function dateText(d) {
    d = String(d || '');
    if (/^\d{4}-\d\d$/.test(d)) { return MONTH_LIST[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4); }
    return d;
  }
  function pad2(n) { return ('0' + n).slice(-2); }
  // A day (YYYY-MM-DD), month (YYYY-MM) or year from free text, or null. Never guesses beyond what is written.
  function parseLooseDate(t) {
    t = stripHtml(t);
    var m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(t);
    if (m) { return m[1] + '-' + m[2] + '-' + m[3]; }
    m = /\b(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})\b/i.exec(t);
    if (m) { return m[3] + '-' + pad2(MONTHS[m[2].toLowerCase()]) + '-' + pad2(+m[1]); }
    m = /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2}),?\s+(\d{4})\b/i.exec(t);
    if (m) { return m[3] + '-' + pad2(MONTHS[m[1].toLowerCase()]) + '-' + pad2(+m[2]); }
    m = /^\s*(\d{4})-(\d{2})\s*$/.exec(t);
    if (m) { return m[1] + '-' + m[2]; }
    m = /^\s*(\d{4})\s*$/.exec(t);
    if (m) { return m[1]; }
    return null;
  }
  function termsOf(entry, n) { return ((entry.q && entry.q.length ? entry.q : [entry.n]) || []).slice(0, n || 2); }

  /* =====================================================================
     NASA Science  (science.nasa.gov, WordPress media library, no key)
     NASA's main science site. Its media library holds the images published
     with each news release, including the newest Webb and Hubble releases
     and every Astronomy Picture of the Day since APOD moved there.
     ===================================================================== */
  var NASA_SCIENCE = {
    id: 'nasa-science',
    name: 'NASA Science (science.nasa.gov)',
    short: 'NASA Science',
    tier: 1,
    homepage: 'https://science.nasa.gov/',
    terms: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    api: 'https://science.nasa.gov/wp-json/wp/v2/media',
    fields: 'id,date_gmt,link,title,caption,alt_text,credits,media_details,source_url,mime_type,original_date',

    normalize: function (o) {
      if (!o || !o.source_url || !/^image\/(jpeg|png|gif|webp)$/.test(o.mime_type || '')) { return null; }
      var md = o.media_details || {};
      var w = md.width || null, h = md.height || null;
      if (w && h && Math.max(w, h) < 500) { return null; } // icons, logos and head shots, not sky images
      var base = String(o.source_url).replace(/^http:/, 'https:').split('?')[0];
      if (!/^https:\/\/[a-z0-9.-]*nasa\.gov\//i.test(base)) { return null; }
      var title = stripHtml(o.title && o.title.rendered) || ('NASA Science image ' + o.id);
      var published = o.date_gmt ? o.date_gmt.slice(0, 10) : null;
      var apod = /^APOD:\s*(\d{4})\s+([A-Za-z]+)\s+(\d{1,2})\s*[–—-]\s*(.+)$/.exec(title);
      var apodDate = null;
      if (apod && MONTHS[apod[2].toLowerCase()]) { apodDate = apod[1] + '-' + pad2(MONTHS[apod[2].toLowerCase()]) + '-' + pad2(+apod[3]); title = apod[4]; }
      var orig = o.original_date && o.original_date.stamp ? new Date(o.original_date.stamp * 1000).toISOString().slice(0, 10) : null;
      var caption = stripHtml(o.caption && o.caption.rendered).replace(/\s*\[…\]\s*$/, '').replace(/^(?:https?:\/\/\S+\s*)+/, '');
      // "Labeled version", "GIF version", "Image 2": a version label, not a title.
      var versionLabel = /^(?:(?:un)?label(?:l)?ed|annotated|gif|jpe?g|png|tiff?|full[- ]resolution|high[- ]resolution|print|cropped|original|alternate|alternative)?\s*(?:version|image|view|still|figure)?\s*\d*$/i.test(title.trim()) && title.trim().split(/\s+/).length <= 3;
      if (versionLabel) {
        var capT = titleFromText(caption) || titleFromText(stripHtml(o.alt_text));
        if (capT) { title = capT + ' (' + title.trim().toLowerCase() + ')'; }
      }
      if (looksLikeFileName(title)) {
        // Thumbnail and web-preview copies of a file that is already in the results.
        if (/[_-](thm|thumb|searchweb|small)\.(jpe?g|png|webp)$/i.test(title)) { return null; }
        title = titleFromText(caption) || titleFromText(stripHtml(o.alt_text)) || 'NASA Science image';
      }
      var credit = stripHtml(o.credits || (md && md.credits) || '') || creditFromText(caption) || null;
      var dateRows = [];
      if (apodDate) { dateRows.push({ label: 'Featured on APOD', value: apodDate }); }
      else if (filedDate(base) && filedDate(base).apod) { dateRows.push({ label: 'Featured on APOD', text: filedDate(base).text }); }
      dateRows.push({ label: 'Published on NASA Science', value: published });
      if (orig) { dateRows.push({ label: 'Original date (NASA Science)', value: orig }); }
      // science.nasa.gov moved its whole media library in 2026, so many old pictures carry a 2026 "published" day.
      // The file's own folder often keeps the real year (and month): /apod/apod/1999/october/, /images/2023/04/, /chandra/2026/.
      var filed = filedDate(base);
      var filedNote = null;
      if (!apodDate && filed && filed.apod) {
        apodDate = filed.day; filedNote = 'Featured on APOD';
      }
      var sortDate = apodDate || orig || published;
      var sortLabel = apodDate ? 'Featured on APOD' : orig ? 'Original date (NASA Science)' : 'Published on NASA Science';
      if (!orig && filed && !filed.apod && published && (filed.day.length === 4 ? +filed.day < +published.slice(0, 4) : monthsBetween(filed.day, published) > 2)) {
        sortDate = filed.day; sortLabel = 'Filed on NASA\'s site'; filedNote = 'Filed on NASA\'s site';
        dateRows.push({ label: 'Filed on NASA\'s site', text: filed.text });
      }
      var pia = /\bPIA(\d{5})\b/i.exec(base);
      var rec = {
        id: 'nasa-science:' + o.id,
        sourceId: this.id, sourceName: apodDate ? 'Astronomy Picture of the Day, on NASA Science' : this.name,
        sourceShort: apodDate ? 'APOD' : this.short, sourceTier: apodDate ? 2 : this.tier,
        sourceRecordId: String(o.id),
        // The media item's own "link" (an image-detail page) answers 404 on science.nasa.gov, so it is never used.
        // The article page is added by attachPages() when one is found; until then the link is the image file.
        sourceUrl: base,
        sourceUrlIsFile: true,
        title: title,
        description: stripHtml(o.caption && o.caption.rendered).replace(/\s*\[…\]\s*$/, '…'),
        description508: stripHtml(o.alt_text),
        keywords: [],
        center: null, photographer: null,
        credit: credit,
        apodDate: apodDate,
        dates: { published: published, original: orig, apod: apodDate },
        dateRows: dateRows,
        dateNote: apodDate
          ? 'APOD gives the day the picture was featured. The photo may have been taken earlier.'
          : 'NASA Science gives the day the image was added to its site, which is normally the release day. It does not give the date of the observation.',
        sortDate: sortDate,
        sortDateLabel: sortLabel,
        piaId: pia ? 'PIA' + pia[1] : null,
        thumbUrl: base + '?w=480&h=480&fit=clip',
        previewUrl: base + '?w=1600&h=1600&fit=clip',
        mediumUrl: base + '?w=900&h=900&fit=clip',
        originalUrl: base,
        width: w, height: h, bytes: md.filesize || null,
        variants: [],
        otherPages: apodDate ? [{ name: 'APOD archive', url: 'https://science.nasa.gov/apod/archive/' }] : [],
        rights: {
          text: apodDate
            ? 'APOD pictures often belong to the photographer named in the credit line. Ask the owner before reusing one that is not credited to NASA.'
            : 'NASA material is generally not copyrighted in the United States, but many of these images include work by ESA, CSA, STScI or others. Keep the credit line exactly as given.',
          url: this.terms, linkName: 'NASA guidelines for using its images', download: true
        },
        fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },

    // Image articles (the pages that show one picture with its text, such as every APOD) name their
    // picture in "featured_media". Returns { mediaId: articleUrl }. A failure here only costs the links.
    articles: function (term) {
      var url = 'https://science.nasa.gov/wp-json/wp/v2/image-article?search=' + encodeURIComponent(term) + '&orderby=date&order=desc&per_page=100&_fields=link,featured_media';
      return getJSON(url, { store: SESSION, maxAge: FRESH, timeout: 15000 }).then(function (r) {
        var map = {};
        if (r.ok && Array.isArray(r.data)) {
          r.data.forEach(function (a) {
            if (a && a.featured_media && typeof a.link === 'string' && /^https:\/\/science\.nasa\.gov\/image-article\/[a-z0-9\/-]+\/?$/i.test(a.link)) { map[a.featured_media] = a.link; }
          });
        }
        return map;
      }, function () { return {}; });
    },

    attachPages: function (records, map) {
      records.forEach(function (rec) {
        var link = map[rec.sourceRecordId];
        if (link) { rec.sourceUrl = link; rec.sourceUrlIsFile = false; }
      });
      return records;
    },

    page: function (term, pageNo) {
      var self = this;
      var url = this.api + '?search=' + encodeURIComponent(term) + '&media_type=image&orderby=date&order=desc&per_page=50&page=' + (pageNo || 1) + '&_fields=' + this.fields;
      var t0 = Date.now();
      return Promise.all([getJSON(url, { store: SESSION, maxAge: (pageNo || 1) > 1 ? 15 * 60000 : FRESH, timeout: 15000 }), this.articles(term)]).then(function (both) {
        var r = both[0], pages = both[1];
        if (!r.ok) {
          // WordPress answers 400 when asked for a page past the end: that is "no more", not a failure.
          if (r.status === 400 && pageNo > 1) { return { records: [], total: 0, ms: Date.now() - t0 }; }
          return { error: errorText(r, self.name), errorKind: r.kind, records: [], ms: Date.now() - t0 };
        }
        if (!Array.isArray(r.data)) { return { error: errorText({ kind: 'parse' }, self.name), records: [], ms: Date.now() - t0 }; }
        return { records: self.attachPages(r.data.map(function (o) { return self.normalize(o); }).filter(Boolean), pages), raw: r.data.length, ms: Date.now() - t0, cached: !!r.cached };
      });
    },

    // Newest 100 images for each of the object's first two names (two pages of 50, newest first).
    search: function (entry) {
      var self = this, terms = termsOf(entry, 2), reqs = [];
      terms.forEach(function (t) { reqs.push(self.page(t, 1).then(function (a) { return a.raw === 50 ? self.page(t, 2).then(function (b) { return [a, b]; }) : [a]; })); });
      return Promise.all(reqs).then(function (groups) {
        var recs = [], err = null, kind = null, ms = 0, ok = 0;
        groups.forEach(function (g) { g.forEach(function (r) { ms = Math.max(ms, r.ms || 0); if (r.error) { err = r.error; kind = r.errorKind; } else { ok++; recs = recs.concat(r.records); } }); });
        if (!ok) { return { error: err, errorKind: kind, records: [], total: 0, ms: ms }; }
        recs = recs.filter(function (rec) { return CORE.relevance(rec, entry).score >= 0.35; });
        recs = self.dropSizeCopies(recs);
        return self.piaDates(recs).then(function () {
          return { records: recs, total: recs.length, hasMore: false, ms: ms, partialError: err };
        });
      });
    },
    // A photojournal picture (PIA number) that only has the NASA Science "published" day may be years older.
    // NASA's image library keeps its real release day: ask for the newest-looking ones (up to 16, at once).
    piaDates: function (recs) {
      var cutoff = (new Date().getFullYear() - 1) + '-01-01';
      var todo = recs.filter(function (r) { return r.piaId && r.sortDateLabel === 'Published on NASA Science' && r.sortDate >= cutoff; }).slice(0, 16);
      return Promise.all(todo.map(function (r) {
        return getJSON('https://images-api.nasa.gov/search?nasa_id=' + r.piaId + '&media_type=image', { store: SESSION, maxAge: 86400000, timeout: 8000, noRetry: true }).then(function (x) {
          var it = x.ok && x.data && x.data.collection && x.data.collection.items;
          var d = it && it[0] && it[0].data && it[0].data[0] && it[0].data[0].date_created;
          if (d && /^\d{4}-\d\d-\d\d/.test(d) && d.slice(0, 10) < r.sortDate) {
            r.sortDate = d.slice(0, 10);
            r.sortDateLabel = 'Released (NASA image library, ' + r.piaId + ')';
            r.dates.released = r.sortDate;
            r.dateRows.unshift({ label: 'Released (NASA image library, ' + r.piaId + ')', value: r.sortDate });
            r.dateNote = 'NASA Science lists this picture with the day it was added to its new site. The release day comes from NASA\'s image library.';
          }
        }, function () {});
      }));
    },
    // The same picture is often uploaded several times in different sizes, with the same caption on the same day.
    // Keep the largest copy of each.
    dropSizeCopies: function (recs) {
      var best = {}, order = [];
      recs.forEach(function (r) {
        var k = (r.title || '').toLowerCase() + '|' + (r.dates && r.dates.published);
        if (!best[k]) { best[k] = r; order.push(k); } else if ((r.width || 0) * (r.height || 0) > (best[k].width || 0) * (best[k].height || 0)) { best[k] = r; }
      });
      return order.map(function (k) { return best[k]; });
    },

    // The newest Astronomy Pictures of the Day, as published on science.nasa.gov.
    recent: function (n) {
      var self = this;
      var url = this.api + '?search=' + encodeURIComponent('APOD:') + '&media_type=image&orderby=date&order=desc&per_page=' + (n || 12) + '&_fields=' + this.fields;
      return Promise.all([getJSON(url, { store: SESSION, maxAge: FRESH, timeout: 15000 }), this.articles('APOD:')]).then(function (both) {
        var r = both[0];
        if (!r.ok || !Array.isArray(r.data)) { return { error: errorText(r.ok ? { kind: 'parse' } : r, self.name), records: [] }; }
        return { records: self.attachPages(r.data.map(function (o) { return self.normalize(o); }).filter(function (x) { return x && x.apodDate; }), both[1]) };
      });
    }
  };

  /* =====================================================================
     Wikimedia Commons  (commons.wikimedia.org, no key, open to browsers)
     ESA, ESA/Hubble, ESA/Webb, ESO, NOIRLab and other observatories release
     their images under open licences, and copies are kept on Commons with the
     original credit, licence and release page. Only files credited to a
     space agency, observatory or mission are kept; personal uploads are left out.
     ===================================================================== */
  // Who made the file decides whether Commons copies count. Agency and observatory names are
  // trusted anywhere in the record (written as the agency writes them, so "Esa" or "aura" do not count).
  var AGENCY = /\b(?:NASA|ESA|ESO|JAXA|ISRO|CNSA|Roscosmos|NOIRLab|NOAO|AURA|NSF|STScI|JPL|IPAC|CXC|MSSS|SwRI|JHUAPL|DLR|CNES|NAOJ|KASI|IAU|NRAO|ALMA|SARAO|IXPE|NuSTAR|GALEX|NEOWISE|SPHEREx|SDSS|2MASS|DKIST|GONG|SOHO|SDO|TESS|JWST|EHT|LOFAR|MeerKAT|VLA|VLBA|ASKAP|MWA|CTIO|LSST|HST|CHIME|FAST)\b|European Space Agency|European Southern Observatory|Space Telescope Science Institute|Jet Propulsion Laboratory|Goddard Space Flight Center|National Optical-Infrared|Gemini Observatory|Rubin Observatory|Keck Observatory|Subaru Telescope|Las Cumbres Observatory|Kitt Peak|Cerro Tololo|Event Horizon Telescope|Pan-STARRS|Sloan Digital Sky Survey|Digitized Sky Survey|Hubble Space Telescope|James Webb Space Telescope|Chandra X-ray|Spitzer Space Telescope|Solar Dynamics Observatory|Parker Solar Probe|Solar Orbiter|Inouye Solar Telescope|XMM-Newton|Mars Reconnaissance Orbiter|Lunar Reconnaissance Orbiter|ESA\/Hubble|ESA\/Webb|NASA\/|Caltech/;
  // Mission names are also names of gods, people and words ("Juno", "Psyche", "Galileo", "Dawn", "Lucy").
  // They count only as the maker in the Artist or Credit line, or in a category such as "Photos by Juno".
  var MISSION = 'Hubble|Webb|Chandra|Spitzer|Herschel|Planck|Gaia|Euclid|Kepler|Juno|Cassini|Voyager|New Horizons|Galileo|Rosetta|Dawn|MESSENGER|BepiColombo|JUICE|Juice|Perseverance|Curiosity|Ingenuity|Lucy|OSIRIS-REx|Psyche|Europa Clipper|Hayabusa2?|Chandrayaan|Mangalyaan|Chang.?e|Swift|Fermi|INTEGRAL|WISE|Mars Express|Venus Express|Akatsuki|Magellan|Pioneer|Viking|Mariner|Apollo|Clementine|LRO|MRO|Mars Global Surveyor|Mars Odyssey|MAVEN|Ulysses|Stardust|Deep Impact|NEAR Shoemaker|DART|Proba|Galaxy Evolution Explorer';
  var MAKER_MISSION = new RegExp('^\\s*(?:' + MISSION + ')\\b|\\b(?:' + MISSION + ')\\s*(?:/|team|mission|spacecraft|orbiter|probe|telescope|space telescope|imaging team)\\b');
  var SPACE_CAT = new RegExp('\\b(?:Photos|Images|Photographs|Pictures|Files|Mosaics|Observations) (?:by|from|taken by) (?:the )?(?:' + MISSION + ')\\b|\\bAstronomical (?:images|photographs|objects)\\b|\\b(?:PD NASA|PD ESA|PD ESO)\\b|\\bContent created by the European Space Agency\\b|\\bNASA Photojournal\\b', '');
  // What made a file a work of art or a person's picture, from the Artist line's own hover text.
  var ARTIST_JOB = /title="[^"]*\b(?:painter|sculptor|engraver|printmaker|etcher|illustrator|draughtsman|lithographer|goldsmith|medallist|architect)\b/i;
  var COMMONS = {
    id: 'commons',
    name: 'Wikimedia Commons (agency and observatory images)',
    short: 'Commons',
    tier: 2,
    homepage: 'https://commons.wikimedia.org/wiki/Category:Astronomy',
    api: 'https://commons.wikimedia.org/w/api.php',

    // raw: a ready search string (used for constellations); otherwise the term is searched as one phrase.
    url: function (term, sort, raw) {
      return this.api + '?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=50' +
        '&gsrsearch=' + encodeURIComponent(raw || ('"' + term.replace(/"/g, '') + '" filetype:bitmap')) +
        (sort ? '&gsrsort=' + sort : '') +
        '&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Ctimestamp%7Cextmetadata&iiurlwidth=640' +
        '&iiextmetadatafilter=' + encodeURIComponent('Artist|Credit|LicenseShortName|UsageTerms|LicenseUrl|DateTimeOriginal|ImageDescription|ObjectName|Categories');
    },

    normalize: function (p) {
      var ii = p && p.imageinfo && p.imageinfo[0];
      if (!ii) { return null; }
      // SVG is kept only for the IAU constellation charts; Commons serves them as PNG previews.
      var iauChart = ii.mime === 'image/svg+xml' && / IAU\.svg$/i.test(String(p.title || ''));
      if (!iauChart && !/^image\/(jpeg|png|gif|webp|tiff)$/.test(ii.mime || '')) { return null; }
      if (!iauChart && Math.max(ii.width || 0, ii.height || 0) < 500) { return null; }
      var em = ii.extmetadata || {};
      function v(k) { return em[k] && em[k].value != null ? String(em[k].value) : ''; }
      var artist = stripHtml(v('Artist'));
      var creditHtml = v('Credit');
      var creditText = stripHtml(creditHtml);
      var desc = stripHtml(v('ImageDescription'));
      var cats = stripHtml(v('Categories'));
      if (ARTIST_JOB.test(v('Artist'))) { return null; }
      var maker = artist + ' | ' + creditText;
      var head = maker + ' ' + creditHtml + ' ' + desc.slice(0, 600) + ' ' + (p.title || '') + ' ' + cats;
      if (!AGENCY.test(head) && !MAKER_MISSION.test(maker) && !SPACE_CAT.test(cats)) { return null; }
      // The page the file was copied from, as Commons records it (only plain https links).
      var from = /href="(https:\/\/[^"\s<>]+)"/i.exec(creditHtml);
      var fromUrl = from ? decodeEntities(from[1]) : null;
      var title = stripHtml(v('ObjectName')) || String(p.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]{3,4}$/i, '');
      if (iauChart) { title = String(p.title || '').replace(/^File:/, '').replace(/ IAU\.svg$/i, '') + ' star chart (IAU and Sky & Telescope)'; }
      var rawDate = stripHtml(v('DateTimeOriginal'));
      var given = parseLooseDate(v('DateTimeOriginal'));
      // A camera clock left unset gives years like 1410: no date is better than a wrong one.
      if (given && (+given.slice(0, 4) < 1500 || +given.slice(0, 4) > new Date().getFullYear() + 1)) { given = null; }
      var uploaded = ii.timestamp ? ii.timestamp.slice(0, 10) : null;
      function clean(u) { return u ? String(u).replace(/[?&]utm_[^&]*/g, '').replace(/\?$/, '') : null; }
      var thumb = clean(ii.thumburl) || clean(ii.url);
      var big = ii.responsiveUrls && ii.responsiveUrls['2'] ? clean(ii.responsiveUrls['2']) : thumb;
      var lic = stripHtml(v('LicenseShortName'));
      var rec = {
        id: 'commons:' + p.pageid,
        sourceId: this.id, sourceName: this.name, sourceShort: this.short, sourceTier: this.tier,
        sourceRecordId: String(p.title || p.pageid),
        sourceUrl: clean(ii.descriptionurl) || ('https://commons.wikimedia.org/?curid=' + p.pageid),
        title: title,
        description: desc,
        description508: '',
        keywords: [],
        categories: cats,
        center: null, photographer: null,
        credit: artist || creditText || null,
        dates: { given: given, givenText: rawDate || null, uploaded: uploaded },
        dateRows: [
          { label: 'Date, as written on Commons', value: given, text: rawDate && !given ? rawDate : null },
          { label: 'Copied to Commons', value: uploaded }
        ],
        dateNote: 'Commons copies the date from the original release page. "(upload date)" means the day the agency put the image online. The site sorts by this date, or by the copy date when no date is written.',
        sortDate: given && given.length === 10 ? given : (given || uploaded),
        sortDateLabel: given ? 'Date, as written on Commons' : 'Copied to Commons',
        thumbUrl: thumb,
        previewUrl: big,
        mediumUrl: thumb,
        originalUrl: clean(ii.url),
        width: ii.width || null, height: ii.height || null, bytes: ii.size || null,
        variants: [],
        otherPages: fromUrl && /^https:\/\//.test(fromUrl) ? [{ name: 'Original release page (as Commons gives it)', url: fromUrl }] : [],
        rights: {
          text: (lic ? 'Licence: ' + lic + '. ' : 'Commons gives no licence name for this file. ') + 'Keep the credit line as given when you reuse it.',
          url: clean(v('LicenseUrl')) && /^https?:\/\//.test(v('LicenseUrl')) ? clean(v('LicenseUrl')).replace(/^http:/, 'https:') : clean(ii.descriptionurl),
          linkName: lic ? 'Licence terms (' + lic + ')' : 'File page on Commons',
          download: true
        },
        fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },

    // Commons often holds the same picture twice (JPEG and TIFF, or two uploads). Keep the biggest.
    sameTitleOnce: function (recs) {
      var best = {}, order = [];
      recs.forEach(function (r) {
        var k = String(r.title || '').toLowerCase().replace(/\s+/g, ' ').trim() + '|' + (r.dates && r.dates.given || '');
        var px = (r.width || 0) * (r.height || 0);
        if (!best[k]) { best[k] = r; order.push(k); } else if (px > (best[k].width || 0) * (best[k].height || 0)) { best[k] = r; }
      });
      return order.map(function (k) { return best[k]; });
    },

    query: function (term, sort, raw) {
      var self = this, t0 = Date.now();
      return getJSON(this.url(term, sort, raw), { store: SESSION, maxAge: FRESH, timeout: 15000 }).then(function (r) {
        if (!r.ok) { return { error: errorText(r, 'Wikimedia Commons'), errorKind: r.kind, records: [], ms: Date.now() - t0 }; }
        if (r.data && r.data.error) { return { error: 'Wikimedia Commons refused the search.', errorKind: 'http', records: [], ms: Date.now() - t0 }; }
        var pages = (r.data && r.data.query && r.data.query.pages) || {};
        var recs = Object.keys(pages).map(function (k) { return self.normalize(pages[k]); }).filter(Boolean);
        return { records: recs, ms: Date.now() - t0, cached: !!r.cached };
      });
    },

    // For the object's main name: the 50 newest files and the 50 best matches; for a second name, the 50 best matches.
    search: function (entry) {
      var self = this, terms = termsOf(entry, 2), reqs;
      if (entry.con) {
        // A constellation: wide-field photos of the pattern, its asterism, and the IAU star chart.
        var nm = entry.n.replace(/"/g, '');
        var q1 = '"' + nm + '" constellation filetype:bitmap';
        reqs = [this.query(nm, 'create_timestamp_desc', q1), this.query(nm, null, q1),
          this.query(nm, null, 'intitle:"' + nm + '" intitle:IAU filetype:drawing')];
        if (entry.pat) { reqs.push(this.query(entry.pat, null, '"' + entry.pat.replace(/"/g, '') + '" filetype:bitmap')); }
      } else {
        reqs = [this.query(terms[0], 'create_timestamp_desc'), this.query(terms[0], null)];
        if (terms[1]) { reqs.push(this.query(terms[1], null)); }
      }
      return Promise.all(reqs).then(function (all) {
        var recs = [], err = null, kind = null, ms = 0, ok = 0;
        all.forEach(function (r) { ms = Math.max(ms, r.ms || 0); if (r.error) { err = r.error; kind = r.errorKind; } else { ok++; recs = recs.concat(r.records); } });
        if (!ok) { return { error: err, errorKind: kind, records: [], total: 0, ms: ms }; }
        recs = recs.filter(function (rec) { return CORE.relevance(rec, entry).score >= 0.35; });
        recs = self.sameTitleOnce(CORE.dedupe(recs));
        return { records: recs, total: recs.length, hasMore: false, ms: ms, partialError: err };
      });
    }
  };

  /* =====================================================================
     Sky surveys  (alasky.cds.unistra.fr hips2fits, cds.unistra.fr Sesame; no key, open to browsers)
     For objects outside the solar system: the object's patch of sky cut from all-sky surveys made of
     real telescope photographs. The position comes from the CDS name resolver (Sesame).
     ===================================================================== */
  var HIPS = {
    dss2: { hips: 'CDS/P/DSS2/color', label: 'the Digitized Sky Survey', light: 'visible light', res: 1.0, epoch: 'about 1983 to 1999', year: '1999',
      credit: 'Digitized Sky Survey 2 (STScI, Caltech/Palomar Observatory, UK Schmidt Telescope); colour map by CDS, Strasbourg',
      rights: 'Free to use for education and research with the credit line. The survey photographs belong to the Palomar and UK Schmidt surveys, which ask for permission before commercial use.' },
    ps1: { hips: 'CDS/P/PanSTARRS/DR1/color-z-zg-g', label: 'the Pan-STARRS1 survey', light: 'visible and near-infrared light', res: 0.5, epoch: '2010 to 2014', year: '2014',
      credit: 'Pan-STARRS1 Surveys (Institute for Astronomy, University of Hawaii); colour map by CDS, Strasbourg',
      rights: 'Free to use for education and research with the credit line.' },
    twomass: { hips: 'CDS/P/2MASS/color', label: 'the Two Micron All Sky Survey (2MASS)', light: 'near-infrared light', res: 1.0, epoch: '1997 to 2001', year: '2001',
      credit: 'Two Micron All Sky Survey (University of Massachusetts and IPAC/Caltech, for NASA and NSF); colour map by CDS, Strasbourg',
      rights: 'Free to use with the credit line (2MASS acknowledgement).' },
    legacy: { hips: 'CDS/P/DESI-Legacy-Surveys/DR10/color', label: 'the DESI Legacy Imaging Surveys', light: 'visible and near-infrared light', res: 0.262, epoch: '2014 to 2021', year: '2021',
      credit: 'DESI Legacy Imaging Surveys DR10 (NOIRLab, Berkeley Lab and partners); colour map by CDS, Strasbourg',
      rights: 'Free to use with the credit line (Legacy Surveys acknowledgement).' },
    hst: { hips: 'CDS/P/HST/EPO', label: 'the Hubble picture map (HST/EPO)', light: 'visible light', res: 0.1, epoch: 'over many years of Hubble observations', year: '',
      credit: 'NASA, ESA and STScI (Hubble outreach images); sky map by CDS, Strasbourg',
      rights: 'Hubble pictures are free to use with the credit line (NASA and ESA image use rules).' },
    galex: { hips: 'CDS/P/GALEXGR6/AIS/color', label: 'the GALEX ultraviolet survey', light: 'ultraviolet light', res: 1.5, epoch: '2003 to 2013', year: '2013',
      credit: 'GALEX (NASA, Caltech/JPL), GR6 all-sky survey; colour map by CDS, Strasbourg',
      rights: 'GALEX data are NASA material, free to use with the credit line.' },
    wise: { hips: 'CDS/P/allWISE/color', label: 'the WISE infrared survey (AllWISE)', light: 'mid-infrared light', res: 1.4, epoch: '2010 to 2011', year: '2011',
      credit: 'WISE (NASA, JPL/Caltech and UCLA), AllWISE data release; colour map by CDS, Strasbourg',
      rights: 'WISE data are NASA material, free to use with the credit line.' },
    xmm: { hips: 'ESDC/P/XMM/EPIC-RGB', label: 'the XMM-Newton X-ray map', light: 'X-rays', res: 4, epoch: 'XMM-Newton observations since 2000', year: '',
      credit: 'ESA XMM-Newton (EPIC camera), sky map by the ESAC Science Data Centre',
      rights: 'ESA data, free to use with the credit line (ESA/XMM-Newton).' },
    mellinger: { hips: 'CDS/P/Mellinger/color', label: 'Axel Mellinger\'s Milky Way panorama', light: 'visible light', res: 36, epoch: '2007 to 2009', year: '2009',
      credit: 'Axel Mellinger, Milky Way Panorama 2.0; served by CDS, Strasbourg',
      rights: 'Free for education and research with the credit line. Ask the author before commercial use.' }
  };
  var OTYPE = [
    [/^(?:GlC|GlCl)$/, 'globular star cluster'], [/^(?:OpC|OpCl|Cl\*|As\*)$/, 'open star cluster'], [/^PN$/, 'planetary nebula (gas shed by a dying star)'],
    [/^HII$/, 'glowing cloud of gas where stars form'], [/^SNR$/, 'supernova remnant'], [/^RNe$/, 'reflection nebula'], [/^DNe$/, 'dark cloud of dust'],
    [/^(?:ISM|Cld|GNe|MoC)$/, 'cloud of gas and dust'], [/^(?:Sy1|Sy2|SyG|AGN|QSO|LIN|BLL|Bla)$/, 'galaxy with an active centre'],
    [/^(?:G|GiG|GiP|SBG|SBb|BiC|LSB|EmG|IG|PaG|H2G|bCG|rG|GiC)$/, 'galaxy'], [/^(?:ClG|GrG|CGG|SCG|PCG)$/, 'group or cluster of galaxies'],
    [/^(?:\*|\*\*|SB\*|EB\*|V\*|Ce\*|RR\*|Mi\*|C\*|WR\*|s\*r|s\*b|s\*y|RG\*|HB\*|WD\*|Be\*|Pe\*|AB\*|LP\*|PM\*|HS\*|Em\*|Y\*O|TT\*)$/, 'star']
  ];
  function otypeText(t) { for (var i = 0; i < OTYPE.length; i++) { if (OTYPE[i][0].test(t || '')) { return OTYPE[i][1]; } } return null; }
  function sesame(name) {
    // The name resolver runs on two servers (Strasbourg and its Harvard mirror). Ask both at once and take the first answer,
    // so one slow server does not leave the sky maps waiting.
    var q = encodeURIComponent(name), o = { store: LOCAL, maxAge: 30 * 864e5, timeout: 10000, text: true, noRetry: true };
    var urls = ['https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/SNV?' + q, 'https://vizier.cfa.harvard.edu/viz-bin/nph-sesame/-oxp/SNV?' + q];
    function usable(r) { return r.ok && /<jradeg>/.test(String(r.data || '')); }
    return new Promise(function (done) {
      var left = urls.length, last = null, settled = false;
      urls.forEach(function (u) {
        getJSON(u, o).then(function (r) {
          left--; last = (r.ok || !last) ? r : last;
          if (!settled && (usable(r) || left === 0)) { settled = true; done(r); }
        });
      });
    }).then(function (r) {
      if (!r.ok) { return { error: r }; }
      var x = String(r.data || '');
      var ra = /<jradeg>([-\d.]+)<\/jradeg>/.exec(x), de = /<jdedeg>([-\d.]+)<\/jdedeg>/.exec(x);
      if (!ra || !de) { return { none: true }; }
      var ot = /<otype>([^<]+)<\/otype>/.exec(x), on = /<oname>([^<]+)<\/oname>/.exec(x), mt = /<MType>([^<]+)<\/MType>/.exec(x);
      return { ra: +ra[1], dec: +de[1], otype: ot ? ot[1].trim() : null, oname: on ? on[1].trim() : name, mtype: mt ? mt[1].trim() : null };
    });
  }
  function round(n, d) { var k = Math.pow(10, d); return Math.round(n * k) / k; }
  var SURVEY = {
    id: 'survey', name: 'Sky maps (Hubble, Legacy Surveys, DSS, Pan-STARRS, 2MASS, GALEX, WISE, XMM-Newton, Mellinger) via CDS Strasbourg', short: 'Sky surveys', tier: 1,
    homepage: 'https://aladin.cds.unistra.fr/AladinLite/',
    skyOf: function (entry) {
      if (entry.sky) { return entry.sky; }
      // A designation (or a typed catalogue name with a number, like "HD 209458") is looked up by position.
      if (entry.generated && (!entry.freeText || /\d/.test(entry.n))) { return { t: entry.n, f: 0.3 }; }
      return null;
    },
    applies: function (entry) { return !!this.skyOf(entry); },
    url: function (sv, ra, dec, f, w) {
      return 'https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=' + encodeURIComponent(sv.hips) + '&width=' + w + '&height=' + Math.round(w * 0.75) +
        '&fov=' + round(f, 4) + '&projection=TAN&coordsys=icrs&ra=' + round(ra, 5) + '&dec=' + round(dec, 5) + '&format=jpg';
    },
    record: function (entry, key, pos, f) {
      var sv = HIPS[key];
      var w = Math.max(600, Math.min(2000, Math.round(f * 3600 / sv.res)));
      var h = Math.round(w * 0.75);
      var con = !!entry.con;
      var fovText = f >= 1 ? round(f, 1) + '°' : Math.round(f * 60) + ' arcminutes';
      var where = 'RA ' + round(pos.ra, 3) + '°, Dec ' + round(pos.dec, 3) + '°';
      var title = con ? entry.n + ': the constellation\'s patch of sky (' + sv.label.replace(/^the /, '') + ')' : entry.n + ' in ' + sv.label + ' (' + sv.light + ')';
      var desc = (con
        ? 'A ' + fovText + ' wide view of the sky around ' + entry.n + ', centred at ' + where + ', from ' + sv.label + ', a picture of the whole sky stitched together from photographs taken ' + sv.epoch + '.'
        : 'A ' + fovText + ' wide patch of sky centred on ' + (pos.oname || entry.n) + ' (' + where + '), cut from ' + sv.label + ', a map of the whole sky made from telescope photographs taken ' + sv.epoch + '.') +
        ' It shows the sky as it looks in ' + sv.light + '. North is up and east is to the left.' +
        (f < 0.15 && sv.res >= 0.5 ? ' Small objects look soft here: this survey is much less sharp than Hubble or Webb.' : '');
      var aladin = 'https://aladin.cds.unistra.fr/AladinLite/?target=' + encodeURIComponent(round(pos.ra, 5) + ' ' + round(pos.dec, 5)) + '&fov=' + round(f, 4) + '&survey=' + encodeURIComponent(sv.hips);
      var other = [];
      if (!con && pos.oname) { other.push({ name: 'SIMBAD data for ' + pos.oname, url: 'https://simbad.cds.unistra.fr/simbad/sim-id?Ident=' + encodeURIComponent(pos.oname) }); }
      var rec = {
        id: 'survey:' + entry.id + ':' + key, sourceId: 'survey', sourceName: 'Sky survey: ' + sv.label.replace(/^the /, ''), sourceShort: 'Sky surveys', sourceTier: 1,
        sourceRecordId: entry.id + '-' + key, sourceUrl: aladin, sourceUrlIsFile: false,
        title: title, description: desc, keywords: [], credit: sv.credit,
        dates: {}, dateRows: [{ label: key === 'hst' ? 'Hubble pictures taken' : key === 'xmm' ? 'Observations' : 'Survey photographs taken', text: sv.epoch }],
        dateNote: 'A sky-map picture is put together from photographs taken over several years, so it has no single date.',
        sortDate: sv.year, sortDateLabel: sv.year ? 'Survey completed' : 'No single date',
        checkBlank: true,
        thumbUrl: this.url(sv, pos.ra, pos.dec, f, 480), mediumUrl: this.url(sv, pos.ra, pos.dec, f, 900),
        previewUrl: this.url(sv, pos.ra, pos.dec, f, Math.min(w, 1600)), originalUrl: this.url(sv, pos.ra, pos.dec, f, w),
        width: w, height: h, bytes: null, variants: [], otherPages: other,
        rights: { text: sv.rights + ' Keep the credit line exactly as given.', url: 'https://aladin.cds.unistra.fr/hips/list', linkName: 'Survey list and credits (CDS)', download: true },
        forEntry: entry.id, forBasis: 'Cut from an all-sky survey at this object\'s position', fixedCls: 'survey',
        fetchedAt: new Date().toISOString()
      };
      rec = enrich(rec);
      rec.format = 'jpg';
      return rec;
    },
    keys: function (sk, dec, cat) {
      var f = sk.f, out = [];
      if (sk.wide) { return ['mellinger']; }
      // The sharper surveys cover only part of the sky; a cut-out from outside them comes back blank
      // and the page drops it (see checkBlank).
      if (f <= 0.25) { out.push('hst'); }
      // The Legacy Surveys avoid the Milky Way's band, so they are tried for galaxies only.
      if (f <= 1 && cat === 'galaxies') { out.push('legacy'); }
      if (f <= 10) { out.push('dss2'); }
      if (f <= 1.5 && dec > -29) { out.push('ps1'); }
      if (f <= 3) { out.push('twomass'); }
      // Other kinds of light: ultraviolet shows young hot stars, mid-infrared shows warm dust, X-rays show
      // gas at millions of degrees. GALEX avoids the Milky Way's band and XMM only covers the fields it
      // pointed at; cut-outs from outside them come back blank and are dropped.
      if (f <= 3 && /^(?:galaxies|nebulae|clusters)$/.test(cat || '')) { out.push('galex', 'wise'); }
      if (f <= 1 && /^(?:galaxies|nebulae|blackholes)$/.test(cat || '')) { out.push('xmm'); }
      if (f >= 6) { out.push('mellinger'); }
      return out;
    },
    search: function (entry) {
      var self = this, sk = this.skyOf(entry), t0 = Date.now();
      if (!sk) { return Promise.resolve({ records: [], total: 0, ms: 0 }); }
      var pos = sk.ra != null ? Promise.resolve({ ra: sk.ra, dec: sk.dec, oname: sk.t || null }) : sesame(sk.t);
      return pos.then(function (p) {
        if (p.error) { return { error: errorText(p.error, 'The CDS name resolver'), errorKind: p.error.kind, records: [], ms: Date.now() - t0 }; }
        if (p.none) { return { records: [], total: 0, ms: Date.now() - t0 }; }
        var recs = self.keys(sk, p.dec, entry.c).map(function (k) { return self.record(entry, k, p, sk.f); });
        return { records: recs, total: recs.length, ms: Date.now() - t0, objectType: otypeText(p.otype), position: p };
      });
    }
  };

  /* =====================================================================
     The Sun now  (services.swpc.noaa.gov, NOAA's GOES-19 SUVI camera; no key, open to browsers)
     NOAA lists the last day of SUVI frames, one every four minutes; the last one is minutes old.
     ===================================================================== */
  var SUVI = {
    id: 'goes-suvi', name: 'GOES-19 Solar Ultraviolet Imager (NOAA)', short: 'GOES Sun now', tier: 1,
    homepage: 'https://www.swpc.noaa.gov/products/goes-solar-ultraviolet-imager-suvi',
    applies: function (entry) { return entry.id === 'sun'; },
    BANDS: [
      ['304', 'helium at about 50,000 °C, in the Sun\'s lower atmosphere (the chromosphere). Prominences and filaments show here'],
      ['171', 'iron gas near 600,000 °C in the corona. Bright loops trace the magnetic field above sunspot groups'],
      ['195', 'iron gas near 1.2 million °C in the corona. Dark patches are coronal holes, where fast solar wind escapes']
    ],
    normalize: function (path, band) {
      var m = /^\/images\/animations\/suvi\/primary\/(\d{2,3})\/or_suvi-l2-ci\d{2,3}_g(\d{2})_s(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})\d{2}Z_e\d{8}T\d{6}Z_v[\d-]+\.png$/.exec(path || '');
      if (!m || m[1] !== band[0]) { return null; }
      var day = m[3] + '-' + m[4] + '-' + m[5], time = m[6] + ':' + m[7];
      var url = 'https://services.swpc.noaa.gov' + path;
      var rec = {
        id: 'goes-suvi:' + band[0] + ':' + m[3] + m[4] + m[5] + m[6] + m[7], sourceId: 'goes-suvi', sourceName: 'GOES-19 Solar Ultraviolet Imager (NOAA)', sourceShort: 'GOES Sun now', sourceTier: 1,
        sourceRecordId: band[0] + '-' + day + 'T' + time, sourceUrl: this.homepage, sourceUrlIsFile: false,
        title: 'The Sun at ' + time + ' UT, ' + (+m[5]) + ' ' + MONTH_NAMES[+m[4] - 1] + ' ' + m[3] + ', in extreme ultraviolet (' + band[0] + ' Å)',
        description: 'NOAA\'s GOES-' + (+m[2]) + ' weather satellite watches the Sun with its Solar Ultraviolet Imager (SUVI) every few minutes. This ' + band[0] + ' ångström picture shows ' + band[1] + '. Our eyes cannot see this light, so the colour is assigned.',
        keywords: [], credit: 'NOAA/NESDIS, GOES-' + (+m[2]) + ' SUVI',
        dates: { taken: day }, dateRows: [{ label: 'Taken (UT)', value: day + ', ' + time }], dateNote: 'SUVI takes a new picture every four minutes; this is the newest one NOAA had listed when the page loaded.',
        sortDate: day, sortDateLabel: 'Taken',
        thumbUrl: url, mediumUrl: url, previewUrl: url, originalUrl: url, width: 1280, height: 1280, bytes: null, variants: [],
        otherPages: [{ name: 'Space Weather Prediction Center', url: 'https://www.swpc.noaa.gov/' }],
        rights: { text: 'NOAA satellite images are in the public domain in the United States. Please credit NOAA.', url: 'https://www.swpc.noaa.gov/products/goes-solar-ultraviolet-imager-suvi', linkName: 'SUVI at NOAA SWPC', download: true },
        forEntry: 'sun', forBasis: 'Taken minutes ago by a weather satellite that watches the Sun', fixedCls: 'enhanced', fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },
    search: function () {
      var self = this, t0 = Date.now();
      return Promise.all(this.BANDS.map(function (b) {
        return getJSON('https://services.swpc.noaa.gov/products/animations/suvi-primary-' + b[0] + '.json', { store: SESSION, maxAge: FRESH, timeout: 15000 }).then(function (r) {
          if (!r.ok || !Array.isArray(r.data) || !r.data.length) { return { r: r }; }
          return { rec: self.normalize(r.data[r.data.length - 1] && r.data[r.data.length - 1].url, b) };
        });
      })).then(function (all) {
        var recs = all.map(function (x) { return x.rec; }).filter(Boolean);
        if (!recs.length) { var bad = all[0].r || { kind: 'parse' }; return { error: errorText(bad.ok ? { kind: 'parse' } : bad, 'NOAA SUVI'), errorKind: bad.kind, records: [], ms: Date.now() - t0 }; }
        return { records: recs, total: recs.length, ms: Date.now() - t0 };
      });
    }
  };

  /* =====================================================================
     Earth now  (cdn.star.nesdis.noaa.gov, NOAA's GOES-19 and GOES-18 full-disk GeoColor; no key)
     A new picture of the whole disk every 10 minutes. The folder listing is 1.6 MB, so we do not read
     it: the picture from 40 to 50 minutes ago is named from the clock, and is always there by then.
     ===================================================================== */
  var GOES_EARTH = {
    id: 'goes-earth', name: 'GOES-19 and GOES-18 full-disk GeoColor (NOAA)', short: 'GOES Earth now', tier: 1,
    homepage: 'https://www.star.nesdis.noaa.gov/GOES/index.php',
    applies: function (entry) { return entry.id === 'earth'; },
    SATS: [
      ['19', 'East', 'the Americas and the Atlantic Ocean', 'https://www.star.nesdis.noaa.gov/GOES/fulldisk.php?sat=G19'],
      ['18', 'West', 'the Pacific Ocean and western North America', 'https://www.star.nesdis.noaa.gov/GOES/fulldisk.php?sat=G18']
    ],
    stamp: function (now) {
      var t = new Date((now || Date.now()) - 40 * 60000);
      t.setUTCMinutes(Math.floor(t.getUTCMinutes() / 10) * 10, 0, 0);
      var jan1 = Date.UTC(t.getUTCFullYear(), 0, 1), doy = Math.floor((t.getTime() - jan1) / 864e5) + 1;
      return { file: t.getUTCFullYear() + ('00' + doy).slice(-3) + pad2(t.getUTCHours()) + pad2(t.getUTCMinutes()),
        day: t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate()), time: pad2(t.getUTCHours()) + ':' + pad2(t.getUTCMinutes()), d: t };
    },
    record: function (sat, st) {
      var base = 'https://cdn.star.nesdis.noaa.gov/GOES' + sat[0] + '/ABI/FD/GEOCOLOR/' + st.file + '_GOES' + sat[0] + '-ABI-FD-GEOCOLOR-';
      var rec = {
        id: 'goes-earth:' + sat[0] + ':' + st.file, sourceId: 'goes-earth', sourceName: 'GOES-' + sat[0] + ' full-disk GeoColor (NOAA)', sourceShort: 'GOES Earth now', sourceTier: 1,
        sourceRecordId: 'G' + sat[0] + '-' + st.file, sourceUrl: sat[3], sourceUrlIsFile: false,
        title: 'Earth at ' + st.time + ' UT, ' + st.d.getUTCDate() + ' ' + MONTH_NAMES[st.d.getUTCMonth()] + ' ' + st.d.getUTCFullYear() + ', from GOES-' + sat[0] + ' (GOES-' + sat[1] + ')',
        description: 'The whole disk of Earth facing ' + sat[2] + ', from NOAA\'s GOES-' + sat[0] + ' weather satellite, 35,800 km above the equator. In daylight it is close to natural colour; ' +
          'on the night side the satellite sees clouds in infrared, and the city lights are added from a fixed map (GeoColor).',
        keywords: [], credit: 'NOAA/NESDIS/STAR, GOES-' + sat[0],
        dates: { taken: st.day }, dateRows: [{ label: 'Taken (UT)', value: st.day + ', ' + st.time }], dateNote: 'GOES takes a new full-disk picture every 10 minutes. This one is from about 45 minutes before the page loaded.',
        sortDate: st.day, sortDateLabel: 'Taken',
        thumbUrl: base + '678x678.jpg', mediumUrl: base + '1808x1808.jpg', previewUrl: base + '1808x1808.jpg', originalUrl: base + '5424x5424.jpg',
        width: 5424, height: 5424, bytes: null, variants: [], otherPages: [{ name: 'NOAA GOES image viewer', url: 'https://www.star.nesdis.noaa.gov/GOES/index.php' }],
        rights: { text: 'NOAA satellite images are in the public domain in the United States. Please credit NOAA.', url: 'https://www.star.nesdis.noaa.gov/GOES/index.php', linkName: 'NOAA STAR GOES imagery', download: true },
        forEntry: 'earth', forBasis: 'Taken within the hour by a weather satellite that watches the whole Earth', fixedCls: 'composite', fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },
    search: function () {
      var st = this.stamp(), self = this;
      var recs = this.SATS.map(function (s) { return self.record(s, st); });
      return Promise.resolve({ records: recs, total: recs.length, ms: 0 });
    }
  };

  /* =====================================================================
     The Sun today  (soho.nascom.nasa.gov real-time images, no key)
     The newest images from SOHO and from SDO's HMI camera, refreshed through the day.
     ===================================================================== */
  function todayUTC() { var d = new Date(); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  var SUN_LIVE = {
    id: 'sun-live', name: 'SOHO real-time images (ESA & NASA)', short: 'SOHO today', tier: 1,
    homepage: 'https://soho.nascom.nasa.gov/data/realtime-images.html',
    applies: function (entry) { return entry.id === 'sun'; },
    VIEWS: [
      ['hmi_igr', 'The Sun today in visible light (SDO/HMI)', 'The visible surface of the Sun (the photosphere), from the Helioseismic and Magnetic Imager on NASA\'s Solar Dynamics Observatory. Dark patches are sunspots. Shown in natural colour as an orange disk.', 'NASA/SDO and the HMI science team', 'raw'],
      ['hmi_mag', 'The Sun\'s magnetic field today (SDO/HMI magnetogram)', 'A map of the magnetic field on the Sun\'s surface. Black and white show fields pointing toward and away from us; sunspot groups appear as black-and-white pairs.', 'NASA/SDO and the HMI science team', 'enhanced'],
      ['eit_304', 'The Sun today in extreme ultraviolet (SOHO/EIT 304)', 'Hot gas in the Sun\'s lower atmosphere, seen in ultraviolet light given off by helium. Prominences show at the edge. The colour is assigned: our eyes cannot see this light.', 'SOHO/EIT consortium (ESA & NASA)', 'enhanced'],
      ['c2', 'The Sun\'s outer atmosphere today (SOHO/LASCO C2)', 'A coronagraph covers the bright disk (the white circle shows the Sun\'s size) so the faint outer corona shows. Bright clouds moving outward are coronal mass ejections.', 'SOHO/LASCO consortium (ESA & NASA)', 'raw'],
      ['c3', 'The space around the Sun today (SOHO/LASCO C3)', 'A wider coronagraph view, about 30 times the Sun\'s width. Background stars and sometimes planets or comets are visible.', 'SOHO/LASCO consortium (ESA & NASA)', 'raw']
    ],
    search: function (entry) {
      var day = todayUTC(), stamp = day.replace(/-/g, '') + pad2(new Date().getUTCHours());
      var recs = this.VIEWS.map(function (v) {
        var url = 'https://soho.nascom.nasa.gov/data/realtime/' + v[0] + '/1024/latest.jpg?t=' + stamp;
        var rec = {
          id: 'sun-live:' + v[0], sourceId: 'sun-live', sourceName: 'SOHO real-time images (ESA & NASA)', sourceShort: 'SOHO today', sourceTier: 1,
          sourceRecordId: v[0], sourceUrl: 'https://soho.nascom.nasa.gov/data/realtime-images.html', sourceUrlIsFile: false,
          title: v[1], description: v[2], keywords: [], credit: v[3],
          dates: {}, dateRows: [{ label: 'Image time', text: 'The newest image on the SOHO real-time page, usually from the last few hours. SOHO prints the time it was taken (in UT) on the image itself; this page cannot read it.' }],
          dateNote: 'These pictures are replaced several times a day, so the one you see is the latest available when the page loaded.',
          sortDate: day, sortDateLabel: 'Latest real-time image', cardDate: 'Latest image',
          thumbUrl: url, mediumUrl: url, previewUrl: url, originalUrl: url, width: 1024, height: 1024, bytes: null, variants: [], otherPages: [],
          rights: { text: 'SOHO and SDO images are free to use with the credit line. SOHO is a project of ESA and NASA.', url: 'https://soho.nascom.nasa.gov/data/data_policy.html', linkName: 'SOHO data use policy', download: true },
          forEntry: 'sun', forBasis: 'A solar observatory\'s latest image of the Sun', fixedCls: v[4], fetchedAt: new Date().toISOString()
        };
        return enrich(rec);
      });
      return Promise.resolve({ records: recs, total: recs.length, ms: 0 });
    }
  };

  /* =====================================================================
     Earth today  (epic.gsfc.nasa.gov, no key)
     Whole-Earth pictures taken through the day by NASA's EPIC camera on NOAA's DSCOVR spacecraft.
     ===================================================================== */
  var EARTH_EPIC = {
    id: 'epic', name: 'NASA EPIC (DSCOVR)', short: 'EPIC Earth', tier: 1,
    homepage: 'https://epic.gsfc.nasa.gov/',
    applies: function (entry) { return entry.id === 'earth'; },
    normalize: function (o) {
      var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(o && o.date || '');
      if (!m || !/^epic_1b_\d{14}$/.test(o.image || '')) { return null; }
      var base = 'https://epic.gsfc.nasa.gov/archive/natural/' + m[1] + '/' + m[2] + '/' + m[3] + '/';
      var c = o.centroid_coordinates || {};
      var day = m[1] + '-' + m[2] + '-' + m[3];
      var rec = {
        id: 'epic:' + o.image, sourceId: 'epic', sourceName: 'NASA EPIC (DSCOVR)', sourceShort: 'EPIC Earth', sourceTier: 1,
        sourceRecordId: o.image, sourceUrl: 'https://epic.gsfc.nasa.gov/', sourceUrlIsFile: false,
        title: 'Earth on ' + (+m[3]) + ' ' + MONTH_NAMES[+m[2] - 1] + ' ' + m[1] + ', ' + m[4] + ':' + m[5] + ' UT, from DSCOVR\'s EPIC camera',
        description: 'The whole sunlit side of Earth in natural colour, from NASA\'s EPIC camera on NOAA\'s DSCOVR spacecraft, about 1.5 million km away between Earth and the Sun. ' +
          (c.lat != null ? 'The centre of the picture is over latitude ' + round(c.lat, 1) + '°, longitude ' + round(c.lon, 1) + '°. ' : '') +
          'Each colour picture is made from three images taken through red, green and blue filters.',
        keywords: [], credit: 'NASA EPIC Team; DSCOVR is a NOAA and NASA mission',
        dates: { taken: day }, dateRows: [{ label: 'Taken (UT)', value: day }], dateNote: 'EPIC gives the exact time each picture was taken.',
        sortDate: day, sortDateLabel: 'Taken',
        thumbUrl: base + 'thumbs/' + o.image + '.jpg', mediumUrl: base + 'jpg/' + o.image + '.jpg', previewUrl: base + 'jpg/' + o.image + '.jpg', originalUrl: base + 'png/' + o.image + '.png',
        width: 2048, height: 2048, bytes: null, variants: [], otherPages: [{ name: 'EPIC image archive', url: 'https://epic.gsfc.nasa.gov/' }],
        rights: { text: 'EPIC images are NASA material and free to use with the credit line.', url: 'https://epic.gsfc.nasa.gov/about', linkName: 'About EPIC', download: true },
        forEntry: 'earth', forBasis: 'Taken by a camera that watches the whole Earth', fixedCls: 'composite', fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },
    search: function () {
      var self = this, t0 = Date.now();
      return getJSON('https://epic.gsfc.nasa.gov/api/natural', { store: SESSION, maxAge: FRESH, timeout: 15000 }).then(function (r) {
        if (!r.ok || !Array.isArray(r.data)) { return { error: errorText(r.ok ? { kind: 'parse' } : r, 'NASA EPIC'), errorKind: r.kind, records: [], ms: Date.now() - t0 }; }
        var all = r.data.map(function (o) { return self.normalize(o); }).filter(Boolean);
        // Six pictures spread through the day show Earth turning.
        var step = Math.max(1, Math.floor(all.length / 6)), recs = [];
        for (var i = 0; i < all.length && recs.length < 6; i += step) { recs.push(all[i]); }
        return { records: recs, total: recs.length, ms: Date.now() - t0 };
      });
    }
  };
  var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* =====================================================================
     Mars today  (mars.nasa.gov raw images from Perseverance, no key)
     The newest pictures from the rover's mast cameras, as they come down from Mars.
     ===================================================================== */
  var CAM_NAME = { NAVCAM_LEFT: 'Navigation Camera', NAVCAM_RIGHT: 'Navigation Camera', MCZ_LEFT: 'Mastcam-Z', MCZ_RIGHT: 'Mastcam-Z', SUPERCAM_RMI: 'SuperCam', SHERLOC_WATSON: 'WATSON close-up camera' };
  var MARS_RAW = {
    id: 'mars-raw', name: 'Perseverance raw images (NASA/JPL-Caltech)', short: 'Perseverance today', tier: 1,
    homepage: 'https://science.nasa.gov/mission/mars-2020-perseverance/raw-images/',
    applies: function (entry) { return entry.id === 'mars'; },
    normalize: function (o) {
      var cam = o && o.camera && o.camera.instrument;
      if (!cam || !CAM_NAME[cam] || o.sample_type !== 'Full' || !o.image_files) { return null; }
      var f = o.image_files, ok = function (u) { return typeof u === 'string' && /^https:\/\/mars\.nasa\.gov\//.test(u) ? u : null; };
      if (!ok(f.large) && !ok(f.medium)) { return null; }
      var dim = /\((\d+),(\d+)\)/.exec(o.extended && o.extended.dimension || '');
      var day = String(o.date_taken_utc || '').slice(0, 10);
      var rec = {
        id: 'mars-raw:' + o.imageid, sourceId: 'mars-raw', sourceName: 'Perseverance raw images (NASA/JPL-Caltech)', sourceShort: 'Perseverance today', sourceTier: 1,
        sourceRecordId: String(o.imageid), sourceUrl: 'https://science.nasa.gov/mission/mars-2020-perseverance/raw-images/' + encodeURIComponent(o.imageid) + '/',
        sourceUrlIsFile: false,
        title: 'Mars from Perseverance, sol ' + o.sol + ' (' + CAM_NAME[cam] + ')',
        description: String(o.caption || '').trim() + ' This is a raw image, sent from Mars without processing.',
        keywords: [], credit: o.credit || 'NASA/JPL-Caltech',
        dates: { taken: day }, dateRows: [{ label: 'Taken (UT)', value: day }, { label: 'Mars day of the mission', text: 'Sol ' + o.sol }],
        dateNote: 'Raw images carry the time the rover took them.',
        sortDate: day, sortDateLabel: 'Taken',
        thumbUrl: ok(f.medium) || ok(f.large), mediumUrl: ok(f.medium) || ok(f.large), previewUrl: ok(f.large) || ok(f.medium), originalUrl: ok(f.full_res) || ok(f.large),
        width: dim ? +dim[1] : null, height: dim ? +dim[2] : null, bytes: null, variants: [], otherPages: [],
        rights: { text: 'NASA/JPL-Caltech images are free to use with the credit line.', url: 'https://www.jpl.nasa.gov/jpl-image-use-policy/', linkName: 'JPL image use policy', download: true },
        forEntry: 'mars', forBasis: 'Taken on Mars by the Perseverance rover', fixedCls: 'raw', fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },
    search: function () {
      var self = this, t0 = Date.now();
      return getJSON('https://mars.nasa.gov/rss/api/?feed=raw_images&category=mars2020&feedtype=json&num=100', { store: SESSION, maxAge: FRESH, timeout: 15000 }).then(function (r) {
        if (!r.ok || !r.data || !Array.isArray(r.data.images)) { return { error: errorText(r.ok ? { kind: 'parse' } : r, 'Perseverance raw images'), errorKind: r.kind, records: [], ms: Date.now() - t0 }; }
        var recs = r.data.images.map(function (o) { return self.normalize(o); }).filter(Boolean);
        // Colour mast pictures first, then the navigation cameras; at most eight.
        var rank = function (x) { return /Mastcam|SuperCam/.test(x.title) ? 0 : /Navigation/.test(x.title) ? 1 : 2; };
        recs.sort(function (a, b) { return rank(a) - rank(b) || (a.sortDate < b.sortDate ? 1 : a.sortDate > b.sortDate ? -1 : 0); });
        // At most two frames from each camera and four in all, so one camera's burst does not fill the page.
        var per = {}, pick = [];
        recs.forEach(function (x) { var k = /\(([^)]+)\)$/.exec(x.title); k = k ? k[1] : ''; per[k] = (per[k] || 0) + 1; if (per[k] <= 2 && pick.length < 4) { pick.push(x); } });
        recs = pick;
        return { records: recs, total: recs.length, ms: Date.now() - t0 };
      });
    }
  };
  var MSL_CAM = { MAST_LEFT: 'Mastcam', MAST_RIGHT: 'Mastcam', NAV_LEFT_A: 'Navigation Camera', NAV_LEFT_B: 'Navigation Camera', NAV_RIGHT_A: 'Navigation Camera', NAV_RIGHT_B: 'Navigation Camera',
    CHEMCAM_RMI: 'ChemCam', MAHLI: 'MAHLI close-up camera' };
  var MSL_RAW = {
    id: 'msl-raw', name: 'Curiosity raw images (NASA/JPL-Caltech)', short: 'Curiosity today', tier: 1,
    homepage: 'https://mars.nasa.gov/msl/multimedia/raw-images/',
    applies: function (entry) { return entry.id === 'mars'; },
    normalize: function (o) {
      var cam = o && o.camera && o.camera.instrument;
      if (!cam || !MSL_CAM[cam] || String(o.sample_type).toLowerCase() !== 'full' || !o.image_files) { return null; }
      var f = o.image_files, ok = function (u) { return typeof u === 'string' && /^https:\/\/mars\.nasa\.gov\/msl-raw-images\//.test(u) ? u : null; };
      if (!ok(f.large) && !ok(f.medium)) { return null; }
      var day = String(o.date_taken_utc || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { return null; }
      var cap = String(o.caption || '').replace(/\s+/g, ' ').trim();
      var rec = {
        id: 'msl-raw:' + o.imageid, sourceId: 'msl-raw', sourceName: 'Curiosity raw images (NASA/JPL-Caltech)', sourceShort: 'Curiosity today', sourceTier: 1,
        sourceRecordId: String(o.imageid), sourceUrl: this.homepage, sourceUrlIsFile: false,
        title: 'Mars from Curiosity, sol ' + o.sol + ' (' + MSL_CAM[cam] + ')',
        description: cap + ' This is a raw image, sent from Mars without processing. Curiosity has been exploring Gale Crater since 2012.',
        keywords: [], credit: o.credit || 'NASA/JPL-Caltech',
        dates: { taken: day }, dateRows: [{ label: 'Taken (UT)', value: day }, { label: 'Mars day of the mission', text: 'Sol ' + o.sol }],
        dateNote: 'Raw images carry the time the rover took them.',
        sortDate: day, sortDateLabel: 'Taken',
        thumbUrl: ok(f.medium) || ok(f.large), mediumUrl: ok(f.medium) || ok(f.large), previewUrl: ok(f.large) || ok(f.medium), originalUrl: ok(f.full_res) || ok(f.large),
        width: null, height: null, bytes: null, variants: [], otherPages: [],
        rights: { text: 'NASA/JPL-Caltech images are free to use with the credit line.', url: 'https://www.jpl.nasa.gov/jpl-image-use-policy/', linkName: 'JPL image use policy', download: true },
        forEntry: 'mars', forBasis: 'Taken on Mars by the Curiosity rover', fixedCls: 'raw', fetchedAt: new Date().toISOString()
      };
      return enrich(rec);
    },
    search: function () {
      var self = this, t0 = Date.now();
      return getJSON('https://mars.nasa.gov/rss/api/?feed=raw_images&category=msl&feedtype=json&num=100', { store: SESSION, maxAge: FRESH, timeout: 15000 }).then(function (r) {
        if (!r.ok || !r.data || !Array.isArray(r.data.images)) { return { error: errorText(r.ok ? { kind: 'parse' } : r, 'Curiosity raw images'), errorKind: r.kind, records: [], ms: Date.now() - t0 }; }
        var recs = r.data.images.map(function (o) { return self.normalize(o); }).filter(Boolean);
        // Colour Mastcam frames first, then close-ups, then the navigation cameras.
        var rank = function (x) { return /Mastcam/.test(x.title) ? 0 : /MAHLI|ChemCam/.test(x.title) ? 1 : 2; };
        recs.sort(function (a, b) { return rank(a) - rank(b) || (a.sortDate < b.sortDate ? 1 : a.sortDate > b.sortDate ? -1 : 0); });
        var per = {}, pick = [];
        recs.forEach(function (x) { var k = /\(([^)]+)\)$/.exec(x.title); k = k ? k[1] : ''; per[k] = (per[k] || 0) + 1; if (per[k] <= 2 && pick.length < 4) { pick.push(x); } });
        return { records: pick, total: pick.length, ms: Date.now() - t0 };
      });
    }
  };

  /* =====================================================================
     ESA/Webb, ESO and NOIRLab  (RSS feeds and archive search pages, no key, open to browsers)
     The feed gives the latest 25 releases with full dates. The archive's own search, sorted newest
     first, reaches the whole archive; its newest 50 come first. The best-ranked matches for the main
     name are read too, so a famous older picture is not missed.
     ===================================================================== */
  function feedSource(o) {
    return {
      id: o.id, name: o.name, short: o.short, tier: 1, homepage: o.homepage,
      applies: function (entry) { return !entry.freeText; },
      parse: function (xml) {
        var items = String(xml || '').split(/<item>/).slice(1);
        return items.map(function (it) {
          var pick = function (tag) { var m = new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>').exec(it); return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '') : ''; };
          var enc = /<enclosure[^>]*url="([^"]+)"/.exec(it);
          var link = decodeEntities(pick('link')).trim().replace(/^http:/, 'https:');
          if (!enc || !o.hostRe.test(enc[1]) || !/^https:\/\//.test(link)) { return null; }
          var screen = enc[1].replace(/^http:/, 'https:');
          var idm = /\/screen\/([^/]+)\.jpg$/.exec(screen);
          if (!idm) { return null; }
          var text = stripHtml(decodeEntities(pick('description')));
          var pub = new Date(decodeEntities(pick('pubDate')));
          var day = isNaN(pub.getTime()) ? null : pub.toISOString().slice(0, 10);
          var title = stripHtml(decodeEntities(pick('title')));
          var rec = {
            id: o.id + ':' + idm[1], sourceId: o.id, sourceName: o.name, sourceShort: o.short, sourceTier: 1,
            sourceRecordId: idm[1], sourceUrl: link, sourceUrlIsFile: false,
            title: title, description: text.replace(/\[Image Description:[\s\S]*?\]\s*$/, '').trim(), description508: (/\[Image Description:\s*([\s\S]*?)\]/.exec(text) || [])[1] || '',
            keywords: [], credit: creditFromText(text) || o.credit,
            dates: { published: day }, dateRows: [{ label: 'Released by ' + o.short, value: day }],
            dateNote: o.short + ' gives the release day, not the day of the observation.',
            sortDate: day, sortDateLabel: 'Released by ' + o.short,
            thumbUrl: screen.replace('/screen/', '/thumb700x/'), mediumUrl: screen, previewUrl: screen, originalUrl: screen.replace('/screen/', '/large/'),
            width: null, height: null, bytes: null, variants: [], otherPages: [],
            rights: { text: o.rights, url: o.terms, linkName: 'Image use terms (' + o.short + ')', download: true },
            fetchedAt: new Date().toISOString()
          };
          return enrich(rec);
        }).filter(Boolean);
      },
      // The archive's own search page carries its results as a small script array
      // ({ id, title, width, height, src, url, potw }); it reaches the whole archive, not only the newest 25.
      parseSearch: function (html) {
        var a = /var images = (\[[\s\S]*?\]);/.exec(String(html || ''));
        if (!a) { return []; }
        var re = /\{\s*id:\s*'([^']+)',\s*title:\s*'([^']*)',\s*width:\s*(\d+),\s*height:\s*(\d+),\s*src:\s*'([^']+)',\s*url:\s*'([^']+)',\s*potw:\s*'([^']*)'\s*\}/g, m, out = [];
        while ((m = re.exec(a[1]))) {
          var thumb = m[5].replace(/^http:/, 'https:');
          if (!o.thumbRe.test(thumb) || !/^\/[a-z0-9_\/-]+\/$/i.test(m[6])) { continue; }
          var when = releaseDate(m[1], m[7]);
          out.push(enrich({
            id: o.id + ':' + m[1], sourceId: o.id, sourceName: o.name, sourceShort: o.short, sourceTier: 1,
            sourceRecordId: m[1], sourceUrl: o.origin + m[6], sourceUrlIsFile: false,
            title: stripHtml(decodeEntities(m[2])), description: '', description508: '', keywords: [], credit: o.credit,
            dates: { published: when.day || null }, dateRows: when.day.length === 10 ? [{ label: 'Released by ' + o.short, value: when.day }] : when.text ? [{ label: 'Released by ' + o.short, text: when.text }] : [],
            dateNote: when.day ? o.short + ' gives the release date, not the day of the observation.' : 'The archive lists no date with this picture.',
            sortDate: when.day || '', sortDateLabel: 'Released by ' + o.short,
            thumbUrl: thumb.replace('/thumb300y/', '/thumb700x/'), mediumUrl: thumb.replace('/thumb300y/', '/screen/'), previewUrl: thumb.replace('/thumb300y/', '/screen/'),
            originalUrl: thumb.replace('/thumb300y/', '/large/'),
            width: +m[3] || null, height: +m[4] || null, bytes: null, variants: [], otherPages: [],
            rights: { text: o.rights, url: o.terms, linkName: 'Image use terms (' + o.short + ')', download: true },
            fetchedAt: new Date().toISOString()
          }));
        }
        return out;
      },
      search: function (entry) {
        var self = this, t0 = Date.now();
        var terms = [entry.n].concat(entry.q || []).filter(function (t, i, all) { return t && all.indexOf(t) === i; }).slice(0, 2);
        var reqs = [getJSON(o.url, { store: SESSION, maxAge: FRESH, timeout: 15000, text: true }).then(function (r) { return { r: r, feed: true }; })];
        function ask(t, newest) {
          var url = o.origin + o.path + '?search=' + encodeURIComponent(t).replace(/%20/g, '+') + (newest ? '&sort=-release_date' : '');
          reqs.push(getJSON(url, { store: SESSION, maxAge: FRESH, timeout: 15000, text: true }).then(function (r) { return { r: r, newest: newest }; }));
        }
        terms.forEach(function (t) { ask(t, true); });
        ask(terms[0], false);
        return Promise.all(reqs).then(function (all) {
          var seen = {}, recs = [], placed = {}, fails = all.filter(function (x) { return !x.r.ok; });
          if (fails.length === all.length) { return { error: errorText(fails[0].r, o.short), errorKind: fails[0].r.kind, records: [], ms: Date.now() - t0 }; }
          var lists = all.map(function (x) { return x.r.ok ? (x.feed ? self.parse(x.r.data) : self.parseSearch(x.r.data)) : []; });
          // Dates the feed gives are exact: use them to place the archive's undated finds too.
          var known = {};
          lists.forEach(function (list) { list.forEach(function (rec) { if (rec.sortDate && !known[rec.sourceRecordId]) { known[rec.sourceRecordId] = rec.sortDate; } }); });
          all.forEach(function (x, i) { if (x.newest) { placeByOrder(lists[i], known, placed); } });
          lists.forEach(function (list) {
            list.forEach(function (rec) {
              if (seen[rec.sourceRecordId]) { return; } // the feed comes first and has the fuller record
              seen[rec.sourceRecordId] = 1;
              if (!rec.sortDate && known[rec.sourceRecordId]) { setReleased(rec, known[rec.sourceRecordId], o.short); }
              else if (!rec.sortDate && placed[rec.sourceRecordId]) { setPlaced(rec, placed[rec.sourceRecordId], o.short); }
              if (CORE.relevance(rec, entry).score >= 0.6) { recs.push(rec); }
            });
          });
          return { records: recs, total: recs.length, ms: Date.now() - t0 };
        });
      }
    };
  }
  // The archive's newest-first list puts an undated picture between the dated ones around it.
  // Records the bounds as placed[id] = { from: older neighbour's date, to: newer neighbour's date }.
  function placeByOrder(list, known, placed) {
    var dates = list.map(function (r) { return r.sortDate || known[r.sourceRecordId] || ''; });
    list.forEach(function (r, i) {
      if (dates[i] || placed[r.sourceRecordId]) { return; }
      var up = '', down = '', j;
      for (j = i - 1; j >= 0 && !up; j--) { up = dates[j]; }
      for (j = i + 1; j < list.length && !down; j++) { down = dates[j]; }
      // A newer date below an older one means the list is out of order here, so it places nothing.
      if (up && down && down > up) { return; }
      if (up || down) { placed[r.sourceRecordId] = { from: down, to: up }; }
    });
  }
  function setReleased(rec, day, short) {
    rec.sortDate = day; rec.dates.published = day;
    rec.dateRows = [day.length === 10 ? { label: 'Released by ' + short, value: day } : { label: 'Released by ' + short, text: dateText(day) }];
    rec.dateNote = short + ' gives the release date, not the day of the observation.';
  }
  function setPlaced(rec, b, short) {
    var from = b.from, to = b.to, text;
    if (from && to && from.slice(0, 4) === to.slice(0, 4)) { text = from.slice(0, 4); }
    else if (from && to) { text = 'Between ' + dateText(from) + ' and ' + dateText(to); }
    else if (from) { text = dateText(from) + ' or later'; }
    else { text = dateText(to.slice(0, 4)) + ' or earlier'; }
    // Sort by the older bound, so the picture never looks newer than it can be. With only a newer bound
    // the picture keeps no sort date and goes after the dated ones.
    rec.sortDate = from || '';
    rec.dateInferred = true;
    rec.cardDate = from && to ? (from.slice(0, 4) === to.slice(0, 4) ? from.slice(0, 4) : from.slice(0, 4) + ' to ' + to.slice(0, 4)) : from ? from.slice(0, 4) + ' or later' : 'By ' + to.slice(0, 4);
    rec.dateRows = [{ label: 'Released by ' + short, text: text }];
    rec.dateNote = 'The archive lists no date with this picture. Its place in the archive\'s newest-first list puts its release at: ' + text + '.';
  }
  // Release numbers carry the year: weic2216b (2022), potm2611a (Nov 2026), eso0926a (2009), noirlab2620a, iotw2104a, annee26076a.
  var REL_MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  function releaseDate(id, potw) {
    var p = /^([A-Za-z]{3,4})\.?\s+(\d{1,2}),\s+(\d{4})$/.exec(String(potw || '').trim());
    if (p && REL_MONTHS[p[1].toLowerCase()]) {
      var day = p[3] + '-' + pad2(REL_MONTHS[p[1].toLowerCase()]) + '-' + pad2(+p[2]);
      return { day: day, text: '' };
    }
    var m = /^potm(\d\d)(\d\d)/.exec(id);
    if (m && +m[2] >= 1 && +m[2] <= 12) { return { day: '20' + m[1] + '-' + m[2], text: MONTH_NAMES[+m[2] - 1] + ' 20' + m[1] }; }
    m = /^(?:weic|heic|potw|iotw|eso|noirlab|noao|gemini|annee|ann|sci|opo)(\d\d)\d\d[a-z]?/i.exec(id);
    if (m) { var y = (+m[1] > 80 ? '19' : '20') + m[1]; return { day: y, text: y }; }
    return { day: '', text: '' };
  }
  var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEBB_FEED = feedSource({ id: 'esa-webb', name: 'ESA/Webb image archive', short: 'ESA/Webb', homepage: 'https://esawebb.org/images/', url: 'https://esawebb.org/images/feed/',
    origin: 'https://esawebb.org', path: '/images/', thumbRe: /^https:\/\/cdn\.esawebb\.org\/archives\/images\/thumb300y\//,
    hostRe: /^https?:\/\/cdn\.esawebb\.org\/archives\/images\/screen\//, credit: 'ESA/Webb, NASA & CSA',
    rights: 'ESA/Webb images are released under the Creative Commons Attribution 4.0 licence: free to use, with the credit line.', terms: 'https://esawebb.org/copyright/' });
  var ESO_FEED = feedSource({ id: 'eso', name: 'ESO image archive', short: 'ESO', homepage: 'https://www.eso.org/public/images/', url: 'https://www.eso.org/public/images/feed/',
    origin: 'https://www.eso.org', path: '/public/images/', thumbRe: /^https:\/\/cdn\.eso\.org\/images\/thumb300y\//,
    hostRe: /^https?:\/\/cdn\.eso\.org\/images\/screen\//, credit: 'ESO',
    rights: 'ESO images are released under the Creative Commons Attribution 4.0 licence: free to use, with the credit line.', terms: 'https://www.eso.org/public/copyright/' });
  var NOIRLAB_FEED = feedSource({ id: 'noirlab', name: 'NOIRLab image archive', short: 'NOIRLab', homepage: 'https://noirlab.edu/public/images/', url: 'https://noirlab.edu/public/images/feed/',
    origin: 'https://noirlab.edu', path: '/public/images/', thumbRe: /^https:\/\/storage\.noirlab\.edu\/media\/archives\/images\/thumb300y\//,
    hostRe: /^https?:\/\/storage\.noirlab\.edu\/media\/archives\/images\/screen\//, credit: 'NOIRLab/NSF/AURA',
    rights: 'NOIRLab images are released under the Creative Commons Attribution 4.0 licence: free to use, with the credit line.', terms: 'https://noirlab.edu/public/copyright/' });

  /* Archives a browser cannot query directly (no open API with cross-site access).
     They are offered as "look further" links with the object name filled in.
     Each pattern was opened and checked on 14 Dec 2026. */
  var LINK_OUTS = [
    { name: 'NOIRLab', url: function (q) { return 'https://noirlab.edu/public/images/?search=' + encodeURIComponent(q); } },
    { name: 'ESA/Hubble', url: function (q) { return 'https://esahubble.org/images/?search=' + encodeURIComponent(q); } },
    { name: 'ESA/Webb', url: function (q) { return 'https://esawebb.org/images/?search=' + encodeURIComponent(q); } },
    { name: 'ESO', url: function (q) { return 'https://www.eso.org/public/images/?search=' + encodeURIComponent(q); } },
    { name: 'NASA visualizations (SVS)', url: function (q) { return 'https://svs.gsfc.nasa.gov/search/?search=' + encodeURIComponent(q); } },
    { name: 'Aladin sky atlas', applies: function (e) { return !!(e && (e.sky || (e.generated && !e.freeText))); }, url: function (q) { return 'https://aladin.cds.unistra.fr/AladinLite/?target=' + encodeURIComponent(q); } },
    { name: 'APOD archive', url: function () { return 'https://science.nasa.gov/apod/archive/'; } }
  ];

  root.AK_SOURCES = {
    list: [NASA_SCIENCE, NASA_IVL, WEBB_FEED, ESO_FEED, NOIRLAB_FEED, SUVI, SUN_LIVE, GOES_EARTH, EARTH_EPIC, MARS_RAW, MSL_RAW, SURVEY, COMMONS, APOD],
    byId: { 'nasa-science': NASA_SCIENCE, 'nasa-ivl': NASA_IVL, commons: COMMONS, apod: APOD, 'esa-webb': WEBB_FEED, eso: ESO_FEED, noirlab: NOIRLAB_FEED,
      'sun-live': SUN_LIVE, epic: EARTH_EPIC, 'mars-raw': MARS_RAW, survey: SURVEY,
      'goes-suvi': SUVI, 'goes-earth': GOES_EARTH, 'msl-raw': MSL_RAW },
    // Sources searched once per object (all at the same time); the NASA library loads year by year.
    // A source with applies() is asked only for the objects it covers.
    oneShot: [NASA_SCIENCE, COMMONS, APOD, WEBB_FEED, ESO_FEED, NOIRLAB_FEED, SUVI, SUN_LIVE, GOES_EARTH, EARTH_EPIC, MARS_RAW, MSL_RAW, SURVEY],
    sesame: sesame, otypeText: otypeText,
    filedDate: filedDate, placeByOrder: placeByOrder, _titleYear: titleYear,
    LINK_OUTS: LINK_OUTS,
    apodKey: apodKey,
    hasOwnApodKey: function () {
      try { if (LOCAL && LOCAL.getItem('ak:apodKey')) { return true; } } catch (e) { /* ignore */ }
      return !!(CONFIG.nasaApiKey && CONFIG.nasaApiKey !== 'DEMO_KEY');
    },
    setApodKey: function (k) {
      try { if (k) { LOCAL.setItem('ak:apodKey', k); } else { LOCAL.removeItem('ak:apodKey'); } } catch (e) { /* ignore */ }
      APOD._year = null;
    },
    getJSON: getJSON,
    _ext: ext,
    _stripHtml: stripHtml,
    _parseLooseDate: parseLooseDate
  };
})(typeof window !== 'undefined' ? window : globalThis);
