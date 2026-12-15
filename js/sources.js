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
          return res.json().then(function (data) { return { ok: true, data: data }; }, function () { return { ok: false, kind: 'parse' }; });
        }, function (err) {
          clearTimeout(timer);
          return { ok: false, kind: err && err.name === 'AbortError' ? 'timeout' : 'network' };
        });
        return p;
      }).then(function (r) {
        if (!r.ok && n === 0 && (r.kind === 'timeout' || r.kind === 'network' || r.kind === 'server' || r.kind === 'rate')) {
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
    rec.bands = CORE.bands(rec);
    rec.missions = CORE.missions(rec);
    rec.instruments = CORE.instruments(rec);
    rec.format = ext(rec.originalUrl);
    return rec;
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
      return getJSON(url, { store: SESSION, maxAge: 3600000 }).then(function (r) {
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
      return this.range(minusDays(end, (days || 9) - 1), end, SESSION, 3 * 3600000);
    },

    // APOD has no search. We fetch the last 365 days once (one request, kept for 12 hours)
    // and match the object's names against those titles and texts.
    _year: null,
    yearIndex: function () {
      if (this._year) { return this._year; }
      var end = apodToday();
      var p = this.range(minusDays(end, 364), end, LOCAL, 12 * 3600000);
      var self = this;
      this._year = p.then(function (r) { if (r.error) { self._year = null; } return r; });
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
      dateRows.push({ label: 'Published on NASA Science', value: published });
      if (orig) { dateRows.push({ label: 'Original date (NASA Science)', value: orig }); }
      var sortDate = apodDate || orig || published;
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
        sortDateLabel: apodDate ? 'Featured on APOD' : orig ? 'Original date (NASA Science)' : 'Published on NASA Science',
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
      return getJSON(url, { store: SESSION, maxAge: 1800000, timeout: 15000 }).then(function (r) {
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
      return Promise.all([getJSON(url, { store: SESSION, maxAge: 1800000, timeout: 15000 }), this.articles(term)]).then(function (both) {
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
        return { records: recs, total: recs.length, hasMore: false, ms: ms, partialError: err };
      });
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
      return Promise.all([getJSON(url, { store: SESSION, maxAge: 1800000, timeout: 15000 }), this.articles('APOD:')]).then(function (both) {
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
      return getJSON(this.url(term, sort, raw), { store: SESSION, maxAge: 1800000, timeout: 15000 }).then(function (r) {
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

  /* Archives a browser cannot query directly (no open API with cross-site access).
     They are offered as "look further" links with the object name filled in.
     Each pattern was opened and checked on 14 Dec 2026. */
  var LINK_OUTS = [
    { name: 'NOIRLab', url: function (q) { return 'https://noirlab.edu/public/images/?search=' + encodeURIComponent(q); } },
    { name: 'ESA/Hubble', url: function (q) { return 'https://esahubble.org/images/?search=' + encodeURIComponent(q); } },
    { name: 'ESA/Webb', url: function (q) { return 'https://esawebb.org/images/?search=' + encodeURIComponent(q); } },
    { name: 'ESO', url: function (q) { return 'https://www.eso.org/public/images/?search=' + encodeURIComponent(q); } },
    { name: 'APOD archive', url: function () { return 'https://science.nasa.gov/apod/archive/'; } }
  ];

  root.AK_SOURCES = {
    list: [NASA_SCIENCE, NASA_IVL, COMMONS, APOD],
    byId: { 'nasa-science': NASA_SCIENCE, 'nasa-ivl': NASA_IVL, commons: COMMONS, apod: APOD },
    // Sources searched once per object (all at the same time); the NASA library loads year by year.
    oneShot: [NASA_SCIENCE, COMMONS, APOD],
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
