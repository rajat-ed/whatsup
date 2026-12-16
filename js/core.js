/*
  What's up? (Aakash ma K chha?) — core logic (no page code here, so it can be tested in Node)
  - name resolution (common names, catalogue numbers, typos, ambiguous names)
  - relevance: does an image really show the object?
  - labels that come straight from the source's own words: image type, light, mission
  - ranking and de-duplication
*/
(function (root) {
  'use strict';
  var CAT = root.AK_CATALOG;

  /* ---------------- text helpers ---------------- */
  function stripAccents(s) {
    return s.normalize ? s.normalize('NFD').replace(/[̀-ͯ]/g, '') : s;
  }
  // Key used for looking names up: lower case, no accents, Messier/NGC/IC numbers squeezed.
  function normKey(s) {
    s = stripAccents(String(s || '')).toLowerCase();
    s = s.replace(/[’‘`´]/g, "'").replace(/[–—]/g, '-');
    s = s.replace(/\bmessier\s*-?\s*0*(\d+)/g, 'm$1');
    s = s.replace(/\bm\s*-?\s*0*(\d{1,3})\b/g, 'm$1'); // "M 31", "M-31", "M031"
    s = s.replace(/\b(ngc|ic)\s*-?\s*0*(\d+)/g, '$1$2'); // "NGC 224", "NGC-0224"
    // Letters, digits and Devanagari stay, so Nepali names (सूर्य, मंगल, ध्रुवतारा) can be looked up.
    s = s.replace(/[^a-z0-9*+\/ \u0900-\u097F]+/g, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    s = s.replace(/^the /, '');
    return s;
  }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // Builds a regex that finds a term as a whole word or designation, tolerant of
  // "M 31" / "M31" / "Messier 31" and "NGC 224" / "NGC224".
  function termRegex(term) {
    var t = stripAccents(term).trim();
    var m = /^(?:m|messier)\s*(\d{1,3})(\*?)$/i.exec(t);
    if (m) { return new RegExp('(?:^|[^A-Za-z0-9])(?:M\\s?' + m[1] + '|Messier\\s' + m[1] + ')' + (m[2] ? '\\*' : '(?![0-9*]|[.\\-–]\\d)'), ''); } // never "M8.4 flare" or "M2-9"
    var n = /^(ngc|ic)\s*(\d+)$/i.exec(t);
    if (n) { return new RegExp('(?:^|[^A-Za-z0-9])' + n[1] + '\\s?' + n[2] + '(?![0-9])', 'i'); }
    var parts = t.split(/\s+/).map(escRe).join('[\\s\\-–]+');
    var caseSensitive = t.length <= 3; // "Io", "M87", "LMC" must not match "radio" or "io"
    return new RegExp('(?:^|[^A-Za-z0-9])' + parts.replace(/'/g, "['’]?") + '(?![A-Za-z0-9])', caseSensitive ? '' : 'i');
  }

  /* ---------------- name resolution ---------------- */
  var INDEX = null; // key -> [entry ids]
  function buildIndex() {
    INDEX = {};
    CAT.ENTRIES.forEach(function (e) {
      // np: Nepali names (Devanagari and romanised). They are for looking an object up only: they are never
      // matched against image titles, because some are also English words or mission names ("Chandra").
      [e.n].concat(e.a, e.np || []).forEach(function (name) {
        var k = normKey(name);
        if (!k) { return; }
        if (!INDEX[k]) { INDEX[k] = []; }
        if (INDEX[k].indexOf(e.id) < 0) { INDEX[k].push(e.id); }
      });
    });
  }

  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 3) { return 9; }
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) { prev[j] = j; }
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // Designations that are not in the catalogue still get a proper search (e.g. "M 100", "NGC 2264").
  function designationObject(q) {
    var t = stripAccents(q).trim();
    var m = /^(?:m|messier)\s*-?\s*0*(\d{1,3})$/i.exec(t);
    if (m && +m[1] >= 1 && +m[1] <= 110) {
      return { id: 'm' + m[1] + '_x', n: 'Messier ' + m[1], c: null, a: ['M' + m[1]], d: 'Messier catalogue object ' + m[1] + '. Not in this site\'s index yet, so results come from a designation search.', l: '', q: ['M' + m[1], 'Messier ' + m[1]], generated: true };
    }
    var n = /^(ngc|ic)\s*-?\s*0*(\d{1,4})$/i.exec(t);
    if (n) {
      var d = n[1].toUpperCase() + ' ' + n[2];
      return { id: n[1].toLowerCase() + n[2] + '_x', n: d, c: null, a: [], d: d + ' from the New General Catalogue or Index Catalogue. Not in this site\'s index yet, so results come from a designation search.', l: '', q: [d], generated: true };
    }
    return null;
  }

  /*
    resolve(query) returns:
      { kind: 'exact', entries: [one] }
      { kind: 'choose', entries: [several] }        -> show a chooser
      { kind: 'designation', entries: [generated] }
      { kind: 'suggest', entries: [close matches] }  -> "did you mean"
      { kind: 'none', entries: [] }
  */
  function resolve(query) {
    if (!INDEX) { buildIndex(); }
    var k = normKey(query);
    if (!k) { return { kind: 'none', entries: [] }; }
    var ids = INDEX[k];
    if (ids && ids.length) {
      var list = ids.map(function (id) { return CAT.BY_ID[id]; });
      if (list.length === 1 && list[0].see && list[0].see.length && exactNameNeedsChooser(list[0], k)) {
        list = list.concat(list[0].see.map(function (id) { return CAT.BY_ID[id]; }).filter(Boolean));
        return { kind: 'choose', entries: list };
      }
      return { kind: list.length > 1 ? 'choose' : 'exact', entries: list };
    }
    if (CAT.BY_ID[k]) { return { kind: 'exact', entries: [CAT.BY_ID[k]] }; } // an id typed or linked
    var g = designationObject(query);
    if (g) { return { kind: 'designation', entries: [g] }; }
    // A word for a kind of object, such as "पुच्छ्रे तारा" (comet) or "graha" (planet), opens that category.
    var kind = CAT.KIND_WORDS && CAT.KIND_WORDS[String(query).trim().toLowerCase()];
    if (kind) { return { kind: 'category', cat: kind, entries: [] }; }
    var sugg = suggest(query, 6);
    return { kind: sugg.length ? 'suggest' : 'none', entries: sugg };
  }

  // "M87" alone is ambiguous (galaxy or its black hole); "Messier 87" written in full is not.
  function exactNameNeedsChooser(entry, key) {
    if (entry.c === 'constellations') { return false; }
    var short = ['m87', 'andromeda', 'carina', 'proxima', 'ceres', 'dimorphos', 'centaurus a'];
    return short.indexOf(key) >= 0;
  }

  // Autocomplete and "did you mean": prefix matches first, then word matches, then typos.
  function suggest(query, limit) {
    if (!INDEX) { buildIndex(); }
    var k = normKey(query);
    if (!k) { return []; }
    var scored = {};
    Object.keys(INDEX).forEach(function (key) {
      var s = 0;
      if (key === k) { s = 100; }
      else if (key.indexOf(k) === 0) { s = 80 - Math.min(30, key.length - k.length); }
      else if ((' ' + key).indexOf(' ' + k) >= 0) { s = 50; }
      else if (k.length >= 4 && key.length >= 4) {
        var d = lev(k, key.slice(0, Math.max(k.length, Math.min(key.length, k.length + 2))));
        var d2 = lev(k, key);
        var best = Math.min(d, d2);
        if (best <= (k.length >= 7 ? 2 : 1)) { s = 30 - best * 5; }
      }
      if (s) {
        INDEX[key].forEach(function (id) { if (!scored[id] || scored[id] < s) { scored[id] = s; } });
      }
    });
    return Object.keys(scored).sort(function (a, b) { return scored[b] - scored[a] || CAT.BY_ID[a].n.localeCompare(CAT.BY_ID[b].n); })
      .slice(0, limit || 8).map(function (id) { return CAT.BY_ID[id]; });
  }

  // A plain-text search for words that are not in the catalogue. Lower confidence, and labelled as such.
  function freeTextObject(q) {
    var clean = String(q).replace(/\s+/g, ' ').trim().slice(0, 80);
    return { id: 'text', n: clean, c: null, a: [], d: 'Text search. This name is not in the site\'s index, so results are images whose title or keywords contain these words.', l: '', q: [clean], generated: true, freeText: true };
  }

  function matchTerms(entry) {
    var terms = [entry.n].concat(entry.a || []);
    if (entry.c === 'constellations') { terms = [entry.n]; }
    // Drop very generic aliases that would match everything.
    return terms.filter(function (t) { return t && ['the Sun', 'Sol', 'the Moon', 'Luna'].indexOf(t) < 0 || t === entry.n; });
  }

  /* ---------------- relevance ---------------- */
  // Returns { score 0..1, basis } for one normalised record against one object.
  // Phrases that use a body as a yardstick or a viewpoint, not as the subject of the picture.
  var YARDSTICK = {
    earth: /\b(?:(?:light-?years?|miles|kilometers|kilometres|km|away|far|distance) (?:away )?from Earth|from Earth|(?:to|toward|towards|than|like|near|around|orbiting|beyond|from) (?:the )?Earth|Earth[- ](?:like|sized?|mass(?:es)?|based|bound|facing|orbit(?:ing)?|analog|twin|observ\w*|time|days?|years?)|near-Earth|Earth['’]s (?:moon|orbit|sky|atmosphere above)|on Earth|of Earth['’]s (?:mass|size)|Earth (?:masses|radii)|Sun-Earth|Earth-Moon)\b/gi,
    sun: /\b(?:Sun-like|like (?:our|the) Sun|than (?:our|the) Sun|(?:our|the) Sun['’]s (?:mass|size)|solar masses?|times (?:the|our) (?:mass|size) of (?:the|our) Sun|from the Sun|around the Sun|orbits? (?:the|our) Sun|(?:with|near) a glowing Sun|(?:after|before|as|once) (?:the|our) Sun (?:has )?(?:set|sets|rose|rises|risen)|(?:the|our) Sun has (?:set|risen))\b/gi,
    polaris: /\bSouth (?:Pole Star|celestial pole)\b/gi,
    moon: /\b(?:moons? of (?:Jupiter|Saturn|Uranus|Neptune|Mars|Pluto)|(?:Jupiter|Saturn|Uranus|Neptune|Mars|Pluto)['’]s (?:\w+ )?moons?|(?:icy|small|tiny|inner|outer|ocean) moons?)\b/gi,
    // Missions, instruments and Earth-science projects that borrow a moon's name.
    europa: /\bEuropa Clipper\b/gi,
    hyperion: /\b(?:EO-1(?:\/| )Hyperion|Hyperion (?:imag(?:er|ing)|instrument|data(?:set)?|sensor|spectrometer)|EO-1)\b/gi,
    triton: /\bTAO-?TRITON\b/gi,
    // Other objects with the same nickname.
    m13: /\b(?:Hercules (?:Galaxy )?Cluster of Galaxies|Hercules Galaxy Cluster|Abell 2151)\b/gi,
    jewelbox: /\b(?:Little Jewel Box|(?:a )?Stellar Jewel Box|Jewel Box Sun|NGC ?290|NGC ?3293)\b/gi,
    // NASA's CERES instrument and its COVE ocean site measure Earth's energy budget.
    ceres: /\bCERES\b|\bCOVE\b|\bClouds and (?:the )?Earth['’]s Radiant Energy System\b/g,
    // The Psyche spacecraft reaches the asteroid in 2029; until then its pictures are of Earth, Mars and stars.
    psyche: /\b(?:NASA['’]s )?Psyche(?:['’]s)? (?:spacecraft|mission|team|probe|imagers?|launch|images|captures|views|sees|spots|snaps|orbital operations)\b|\b(?:Crescent )?(?:Mars|Earth|Moon) Psyche\b/gi,
    titan: /\b(?:Titan (?:rocket|II|III|IV|booster)|Gemini-Titan|Titan-Centaur)\b/gi,
    jupiter: /\b(?:Jupiter[- ](?:like|sized?|mass(?:es)?)|(?:times|than) (?:the mass of )?Jupiter|hot Jupiters?|Jupiter masses|Jupiter[- ]C|Jupiter (?:rocket|missile|IRBM))\b/gi,
    // The Saturn V and Saturn IB rockets fill NASA's Apollo archive.
    saturn: /\bSaturn[- ](?:V|IB?|5|1B?)\b|\bSaturn (?:rockets?|launch vehicles?|boosters?|stages?|engines?)\b|\bS-I(?:C|I|VB)\b|\bSA-\d+\b|\bSaturn\/Apollo\b/g
  };
  // Names of other catalogue objects that contain this object's name as a part ("Southern Ring Nebula").
  var longerCache = {};
  function longerNames(entry) {
    if (longerCache[entry.id]) { return longerCache[entry.id]; }
    var own = matchTerms(entry).map(function (t) { return termRegex(t); }), out = [];
    ((CAT && CAT.ENTRIES) || []).forEach(function (o) {
      if (o.id === entry.id || o.con) { return; }
      [o.n].concat(o.a || []).forEach(function (name) {
        if (!name || name.length < 6) { return; }
        var mine = matchTerms(entry).some(function (t) { return normKey(t) === normKey(name); });
        if (!mine && own.some(function (re) { return re.test(name); })) {
          out.push(new RegExp(termRegex(name).source, 'gi'));
        }
      });
    });
    longerCache[entry.id] = out;
    return out;
  }
  var personCache = {};
  function personNames(entry) {
    if (personCache[entry.id]) { return personCache[entry.id]; }
    var out = [];
    matchTerms(entry).forEach(function (t) {
      if (!/^[A-Z][a-z]+$/.test(t)) { return; }
      out.push(new RegExp('\\b(?:de la|de los|de las|del|de|van der|van den|van de|van|von|da|di|dos|du|le)\\s+' + t + '\\b|\\b[A-Z][a-z]+-' + t + '\\b|\\b' + t + '-[A-Z][a-z]+\\b', 'g'));
    });
    personCache[entry.id] = out;
    return out;
  }
  // Titles that name an object without its catalogue name: "EHT image of the M87 black hole" is M87*.
  var TITLE_SAYS = {
    m87bh: /(?:Event Horizon Telescope|\bEHT\b)[^.]*\bM ?87\b|\bM ?87\b[^.]*(?:Event Horizon Telescope|\bEHT\b|black hole|shadow|polari[sz]ed)/i,
    sgra: /(?:Event Horizon Telescope|\bEHT\b)[^.]*(?:Sgr|Sagittarius) ?A|Milky Way['’]s (?:central |supermassive )?black hole/i
  };
  /* ---------------- is it a picture of the sky at all? ----------------
     Planets, moons, stars and constellations carry the names of gods, heroes and myths,
     and those names are also used for ships, trains, films and products. A picture of the
     god Jupiter is not a picture of Jupiter. This check runs before any name matching,
     for every source, and anything it catches is never shown. */
  // Wording that only a work of art or a museum object has, wherever it appears.
  var ART_TEXT_RE = /\boil on (?:canvas|panel|wood|copper)\b|\bpaint(?:ing|ings|ed) by\b|\bby the (?:painter|sculptor|engraver)\b|\bfresco(?:es)?\b|\bengrav(?:ing|ings|ed by)\b|\betchings?\b|\bwoodcuts?\b|\blithographs?\b|\btapestr(?:y|ies)\b|\bnumismatic\b|\bdenarius\b|\bInventarnummer\b|\bBühnenbild\b|\btarot\b|\bhoroscopes?\b|\bastrolog(?:y|ical|er)\b/i;
  // Myth wording counts only in the title: NASA descriptions often say "named after the Roman god".
  var ART_TITLE_RE = /\bmytholog(?:y|ies|ical)\b|\bmyths?\b|\bgoddess(?:es)?\b|\bthe gods\b|\b(?:Roman|Greek|Norse|Egyptian|Hindu) (?:god|gods|deity|deities)\b|\bgod of (?:the )?[a-z]+|\bdeit(?:y|ies)\b|\bOvid\b|\bMetamorphos[ie]s\b|\bOlympian\b|\bpaintings? of\b|\b(?:statue|statuette|sculpture|bust|figurine|relief|coin|medal|cameo)s? (?:of|depicting|showing) (?:the )?(?:god|goddess|[A-Z])|\bzodiac sign\b|\bplanetary hours\b/i;
  // A Commons category list that files a picture under art, myth, objects or living things.
  var ART_CAT_RE = /\b(?:paintings?|artworks?|sculptures?|statues?|statuettes|busts|prints of|engravings|etchings|lithographs|woodcuts|frescoes|tapestries|mytholog\w*|deities|gods|goddesses|numismatic\w*|coins|museums?|collections of|portrait paintings|portrait photographs|portraits of|people|postage stamps|stamps of|films?|television|video games?|musical instruments|recorders|watercraft|ships|locomotives|rail transport|mass rapid transit|insects|lepidoptera|moths|butterflies|inaturalist|gbif|iupiter|inscriptions|reliefs|steles|altars|celestia|logos|heraldry|coats of arms|book illustrations|manuscripts|tarot|astrology|horoscopes)\b/i;
  // Star atlases and celestial globes are drawings, but they are maps of the sky.
  var SKY_MAP_RE = /\b(?:star (?:atlas|chart|map)s?|celestial (?:atlas|map|globe|chart)s?|Uranometria|Urania['\u2019]s Mirror|Firmamentum|planisphere|constellation (?:chart|map)s?)\b/i;
  var SVS_RES = { score: 0.6, basis: 'A frame from a NASA visualization, kept with the weaker matches' };
  var RAW_FRAME_RES = { score: 0.6, basis: 'Rover camera frame: a close-up of the ground, kept with the weaker matches' };
  // Graphics about a planet that use a photo as a backdrop: labelled versions, trip charts,
  // size comparisons, mission overviews and collages. Kept, but with the weaker matches.
  var PLANET_GRAPHIC_RE = /\b(?:label(?:l)?ed|large labels|annotated|testing|landing gear|golden record|water words|vault plate|maps?|definition|gallery|stand-?in|journey (?:to|through)|tests? (?:for|of) (?:the )?[A-Z]\w*|line of orbit|push into|zoom (?:into|to|in on)|to JWST pan|exploring the mysteries|from launch to|fly-?through|trajectory|road ?map to|comparison|comparing \w+ (?:to|with)|size of|the largest planet|missions? and science|missions? to|collage|montage of missions|fact ?sheet|by the numbers)\b/i;
  var PLANET_GRAPHIC_RES = { score: 0.6, basis: 'A graphic built around a picture of the planet, kept with the weaker matches' };
  var CRAFT_WORDS = 'Clipper|Lander|Orbiter|Rover|Helicopter|Express|Odyssey|spacecraft|probe|Sample Return';
  var CRAFT_RES = { score: 0.6, basis: 'A picture of the spacecraft named after it, kept with the weaker matches' };
  function planetCap(rec, entry) {
    if (entry.c !== 'planets' && entry.c !== 'moons' && entry.c !== 'dwarf') { return null; }
    var t = rec.title || '';
    if (RAW_FRAME_RE.test(t)) { return RAW_FRAME_RES; }
    if (PLANET_GRAPHIC_RE.test(t)) { return PLANET_GRAPHIC_RES; }
    // "A View of Europa Clipper From Above", "Europa Clipper's 'Golden Record'": the spacecraft, not the world.
    var name = String(entry.n || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var craft = new RegExp('(?:(?:view|photo|image|picture) of (?:the )?' + name + ' (?:' + CRAFT_WORDS + ')\\b)|(?:\\b' + name + ' (?:' + CRAFT_WORDS + ')[\'’]s\\b)', 'i');
    if (name && craft.test(t)) { return CRAFT_RES; }
    return null;
  }
  var RAW_FRAME_RE = /\bSol \d+\b.*\b(?:Cameras?|Hazcam|Navcam|Mastcam(?:-Z)?|WATSON|SuperCam|CacheCam|MAHLI|ChemCam|MARDI|SHERLOC|PIXL)\b/i;
  function notSky(rec, entry) {
    var title = rec.title || '';
    var text = title + ' | ' + (rec.description || '').slice(0, 400);
    var cats = rec.categories || '';
    var skyMap = entry && entry.con && (SKY_MAP_RE.test(text) || SKY_MAP_RE.test(cats));
    if (skyMap) { return null; }
    var m = ART_TEXT_RE.exec(text) || ART_TITLE_RE.exec(title);
    // "artist's painting of the exoplanet" is a science illustration, not fine art.
    if (m && /^paint/i.test(m[0]) && /\bartist['\u2019]?s?\b/i.test(text)) { m = null; }
    if (m) { return 'A work of art, myth or object ("' + m[0].trim() + '"), not a picture of the sky'; }
    var c = ART_CAT_RE.exec(cats);
    if (c) { return 'Filed on Commons under "' + c[0] + '", not a picture of the sky'; }
    return null;
  }

  function relevance(rec, entry) {
    // Survey cut-outs, live Sun and Earth images and rover frames are fetched for one object by its
    // position or by the instrument that watches it: they show that object by construction.
    if (rec.forEntry && entry && rec.forEntry === entry.id) { return { score: 1, basis: rec.forBasis || 'Fetched for this object' }; }
    // Earth-observing cameras (VIIRS, MODIS) name their bands M1 to M16, as in "nigeria_vir_2013353_M13".
    if (entry && /^m\d+$/.test(entry.id) && /(?:^|[_\W])(?:vir|viirs|modis)(?:[_\W]|$)/i.test((rec.title || '') + ' ' + (rec.sourceRecordId || ''))) {
      return { score: 0, basis: 'An Earth satellite camera band (VIIRS or MODIS), not a Messier object' };
    }
    // Solar flares are graded M1 to M9 ("SOHO view of M9 flare"); Mars landforms get labels like "M9a".
    if (entry && /^m\d+$/.test(entry.id) && /\b(flares?|solar|soho|sunspots?|mars|martian|buttes?)\b/i.test(rec.title || '')) {
      return { score: 0, basis: 'A solar flare class or a Mars landform label, not a Messier object' };
    }
    // Lab and Earth-radar pictures that only share a word: pollen under a microscope ("castor"),
    // a radar satellite called Capella.
    var lab = /\b(microscop\w*|pollen|insar)\b/i.exec(rec.title || '');
    if (lab) { return { score: 0, basis: 'A laboratory or Earth-radar picture ("' + lab[0] + '"), not the sky', notSky: true }; }
    // Commons users upload turned copies of agency pictures ("(rotated)", "(90° rotate)"); the turn
    // leaves white or black corners and the original is already in the results.
    if (rec.sourceId === 'commons' && /\((?:rotated|\d+\s*°?\s*rotat\w*)\)/i.test(rec.title || '')) {
      return { score: 0, basis: 'A turned copy of another picture', notSky: true };
    }
    var ns = notSky(rec, entry);
    if (ns) { return { score: 0, basis: ns, notSky: true }; }
    if (entry.con) { return constellationRelevance(rec, entry); }
    var title = rec.title || '';
    var kw = (rec.keywords || []).join(' | ');
    var desc = rec.description || '';
    var yard = YARDSTICK[entry.id];
    if (yard) { title = title.replace(yard, ' '); desc = desc.replace(yard, ' '); kw = kw.replace(yard, ' '); }
    // "Southern Ring Nebula" is another object, not the Ring Nebula.
    longerNames(entry).forEach(function (re) { title = title.replace(re, ' '); desc = desc.replace(re, ' '); kw = kw.replace(re, ' '); });
    // A person's surname is not the star: "Jaime Sanchez de la Vega", "Collado-Vega".
    personNames(entry).forEach(function (re) { title = title.replace(re, ' '); desc = desc.replace(re, ' '); kw = kw.replace(re, ' '); });
    var early = desc.slice(0, 320);
    var terms = matchTerms(entry);
    if (entry.freeText) {
      var words = entry.n.split(/\s+/).filter(function (w) { return w.length > 1; });
      var all = function (txt) { return words.every(function (w) { return termRegex(w).test(txt); }); };
      if (all(title)) { return { score: 0.7, basis: 'Title contains the search words' }; }
      if (all(kw)) { return { score: 0.65, basis: 'Keywords contain the search words' }; }
      if (all(early)) { return { score: 0.5, basis: 'Description contains the search words' }; }
      return { score: 0.15, basis: 'Weak text match' };
    }
    var res = { score: 0, basis: 'No mention found' };
    if (TITLE_SAYS[entry.id] && TITLE_SAYS[entry.id].test(title)) { return excluded(rec, entry, { score: 1, basis: 'The title describes ' + entry.n }); }
    for (var i = 0; i < terms.length; i++) {
      var re = termRegex(terms[i]);
      if (re.test(title)) {
        // "Six infrared views of Saturn's moon Titan": about the moon, not the planet.
        var possessive = new RegExp(re.source + "['’]s\\s+(?:\\w+\\s+){0,2}(?:moons?|rings? (?:moon|particle))\\b", re.flags);
        if (possessive.test(title)) { return excluded(rec, entry, { score: 0.6, basis: 'About one of ' + entry.n + '\'s moons' }); }
        // Group pictures of the planets ("The 8 planets plus Pluto") are about none of them.
        if (GROUP_RE.test(title) || distinctBodies(title, entry) >= 2) { return excluded(rec, entry, { score: 0.6, basis: 'One of several worlds in the picture' }); }
        var cap = planetCap(rec, entry);
        if (cap) { return excluded(rec, entry, cap); }
        if (svsFrame(rec)) { return excluded(rec, entry, SVS_RES); }
        return excluded(rec, entry, { score: 1, basis: 'Named in the title ("' + terms[i] + '")' });
      }
      if (re.test(kw) && res.score < 0.9) { res = { score: 0.9, basis: 'Listed in the source\'s keywords ("' + terms[i] + '")' }; }
      else if (re.test(early) && res.score < 0.6) { res = { score: 0.6, basis: 'Named early in the description ("' + terms[i] + '")' }; }
      else if (re.test(desc) && res.score < 0.3) { res = { score: 0.3, basis: 'Mentioned later in the description' }; }
    }
    // A caption mention under a title that names a different catalogue object
    // ("Haumea of the Outer Solar System" on the Eris page) belongs to that object.
    if (res.score > 0.4 && res.score < 1) {
      var other = otherNamedIn(rec.title || '', entry);
      if (other) { res = { score: 0.4, basis: 'Titled as a picture of ' + other }; }
    }
    // A star named only in the caption of a picture whose title is about something else
    // ("IC 2118: The Witch Head Nebula", "Camelopardalids and ISS") is a landmark, not the subject.
    if (entry.c === 'stars' && entry.id !== 'sun' && res.score > 0.4 && res.score < 1 && ELSEWHERE_RE.test(rec.title || '')) {
      res = { score: 0.4, basis: 'Picture of something else; ' + entry.n + ' is named as a landmark' };
    }
    // A caption that walks through many planets ("the inner Solar System with Mercury, Venus, Earth...")
    // is an overview, not a picture of any one of them.
    if (res.score > 0.4 && res.score < 1) {
      var bodies = (early.match(BODY_RE) || []).map(function (b) { return b.toLowerCase(); });
      var distinct = bodies.filter(function (b, i) { return bodies.indexOf(b) === i; });
      if (distinct.length >= 4) { res = { score: 0.4, basis: 'One of ' + distinct.length + ' worlds named in the description' }; }
    }
    // A rover's numbered camera frame ("Mars Perseverance Sol 2063: Rear Left Hazcam") is a close-up
    // of rocks and wheels: real, but not the picture of the planet someone opening "Mars" is after.
    var cap2 = planetCap(rec, entry);
    if (res.score > 0.6 && cap2) { res = cap2; }
    return excluded(rec, entry, res);
  }
  var BODY_RE = /\b(?:Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto|Ceres|Eris|Haumea|Makemake|Sedna|Chiron)\b/g;
  var GROUP_RE = /\b(?:(?:\d|eight|nine) planets|planets plus|the planets of|solar system planets|planetary lineup|planet parade|family portrait|view of the (?:inner |outer |whole )?solar system|solar system,? showing)\b/i;
  function distinctBodies(text, entry) {
    var seen = {};
    (String(text).match(BODY_RE) || []).forEach(function (b) { if (b.toLowerCase() !== entry.n.toLowerCase()) { seen[b.toLowerCase()] = 1; } });
    return Object.keys(seen).length;
  }
  var namedList = null;
  function otherNamedIn(title, entry) {
    if (!title) { return null; }
    if (!namedList) {
      namedList = [];
      ((CAT && CAT.ENTRIES) || []).forEach(function (o) {
        if (o.con) { return; }
        [o.n].concat(o.a || []).forEach(function (name) {
          if (name && name.length >= 4 && !/^(?:the |sol$|luna$)/i.test(name)) { namedList.push({ id: o.id, n: o.n, re: termRegex(name) }); }
        });
      });
    }
    var mine = matchTerms(entry).map(termRegex);
    if (mine.some(function (re) { return re.test(title); })) { return null; }
    for (var i = 0; i < namedList.length; i++) {
      var x = namedList[i];
      if (x.id !== entry.id && (entry.see || []).indexOf(x.id) < 0 && x.re.test(title)) { return x.n; }
    }
    return null;
  }
  /* A constellation is a pattern of stars on the sky. Most archive images that mention one are
     pictures of a galaxy or nebula that happens to lie inside its borders ("NGC 3949 in Ursa Major").
     Those are kept apart (inside: true) so the constellation's own results show the star pattern:
     wide-field photos, star charts and sky views. */
  var DSO_DESIGNATION = /(?:^|[^A-Za-z0-9])(?:NGC|IC|UGC|PGC|MCG|Arp|Abell|ACO|Hickson|HCG|ESO|SDSS|2MASS|WISEA?|Mrk|Markarian|Sh ?2|LDN|LBN|vdB|Barnard|HD|HIP|HR|TOI|Kepler|WASP|GJ|Gliese|Messier|M|Caldwell|TXS|PKS|3C|4C|1ES|WR|SN|GRB|PSR|FRB|XTE|RCW|Gum|Collinder|Trumpler|Westerlund|Melotte|TYC|Cyg X|Sco X|Sgr A|NRAO|OJ|Ton|LkHα|LkHa|HH|IRAS|Ced|DR)\s?-?\d|(?:^|[^A-Za-z0-9])[A-Z][A-Za-z]{0,5}\s?J?\d{4}[+−-]\d{2,4}/;
  var ELSEWHERE_RE = new RegExp(DSO_DESIGNATION.source + '|\\b(?:nebula|galaxy|galaxies|cluster|comet|meteors?|fireball|aurora|eclipse|ISS|Camelopardalids|Geminids|Perseids|Leonids|Quadrantids|Lyrids|Orionids|star trails?|trails|sky chart|Moon|planets?)\\b', 'i');
  var DSO_WORD = /\b(?:galax(?:y|ies)|galactic|nebul(?:a|ae|as|ous|osity)|cluster|quasars?|blazars?|novae?|supernovae?|remnant|deep field|black hole|exoplanets?|planetary|comet|asteroid|meteorite|jets?|pulsar|magnetar|protostars?|protoplanetary|outflow|disk|bubble|pillars?|star[- ]forming|stars? form(?:ing|ation)|star factory|stellar nursery|young(?:,)? (?:sun-like )?stars?|sun-like star|globule|molecular cloud|gas and dust|dust clouds?|dusty|cosmic clouds?|emission|reflection|dark clouds?|filaments|pulsars?|dwarf|binary|variable star|transient|burst|lens(?:ing)?|triplet|quartet|quintet|sextet|supergiant|red giant|white dwarf|neutron star|spiral|elliptical|gamma[- ]rays?|x-rays?)\b/i;
  // Space telescopes and research instruments: their pictures are of objects, not of the star pattern.
  var SPACE_TELESCOPE = /\b(?:Hubble|HST|Webb|JWST|Chandra|Spitzer|Euclid|Fermi|LAT|XMM|NuSTAR|IXPE|Swift|Herschel|Planck|GALEX|NEOWISE)\b/;
  var INSTRUMENT = /\b(?:ALMA|LOFAR|VLT|VLA|MeerKAT|Keck|Subaru|Rubin|Gemini (?:North|South)|telescope|astronomers)\b/;
  function instrumentIn(t) { return SPACE_TELESCOPE.test(t) || (INSTRUMENT.test(t) && !LANDSCAPE.test(t)); }
  // Words that say a picture shows the sky as the eye sees it: the star pattern in a wide view.
  var PATTERN_WORD = /\b(?:asterism|star (?:chart|map|pattern)s?|sky ?(?:chart|map)|night sky|all[- ]sky|starry sky|skyscape|wide[- ]?(?:field|angle)|unaided eye|naked[- ]eye|star trails|tripod|rises?|rising|setting|over (?:the|a|an)|above (?:the|a|an)|skyline|horizon|landscape|time-?lapse|meteors?|ground[- ](?:based )?image|(?:photo|image|picture) of the constellation|constellation (?:image|region|photo|chart)|stars of)\b/i;
  var LANDSCAPE = /\b(?:over (?:the|a|an)|above (?:the|a|an)|skyline|horizon|landscape|mountains? (?:and|under)|dome|hangar|camp|lake|beach|desert|time-?lapse)\b/i;
  // "in the constellation Aquila" says where something is; it is not a picture of the constellation.
  function dropWhere(t) { return String(t || '').replace(/\b(?:in|within|toward|towards|into|located in|lies in|found in)\s+(?:the\s+)?(?:southern\s+|northern\s+)?constellations?(?:\s+of)?/gi, ' '); }
  var memberCache = {};
  // Catalog objects that lie inside this constellation. stars: true keeps its bright stars,
  // which belong in a picture of the pattern; stars: false gives only galaxies, nebulae, clusters.
  function membersOf(entry, stars) {
    var ck = entry.id + (stars ? '|s' : '|o');
    if (memberCache[ck]) { return memberCache[ck]; }
    var key = entry.id.replace(/^c_/, ''), names = [];
    var ents = (CAT && CAT.ENTRIES) || [];
    ents.forEach(function (o) {
      if (o.con || (!stars && o.c === 'stars')) { return; }
      if (o.k === key || (entry.o || []).indexOf(o.id) >= 0) { names = names.concat([o.n], o.a || []); }
    });
    // "Trifid Nebula" is also just "the Trifid": add the short name when it is distinctive.
    var own = constellationNames(entry).map(function (n) { return n.toLowerCase(); });
    names.slice().forEach(function (n) {
      var short = String(n || '').replace(/\s+(?:nebula|galaxy|cluster|supernova remnant)$/i, '');
      if (short !== n && short.length >= 5 && own.indexOf(short.toLowerCase()) < 0) { names.push(short); }
    });
    memberCache[ck] = names.filter(function (n) { return n && n.length > 2; });
    return memberCache[ck];
  }
  function constellationNames(entry) {
    return [entry.n].concat((entry.a || []).filter(function (a) { return !/^the\s/i.test(a); }));
  }
  function firstMatch(list, text) {
    for (var i = 0; i < list.length; i++) { if (termRegex(list[i]).test(text)) { return list[i]; } }
    return null;
  }
  var conList = null;
  function otherConstellationIn(title, entry) {
    if (!title) { return null; }
    if (!conList) {
      conList = [];
      ((CAT && CAT.ENTRIES) || []).forEach(function (o) {
        if (!o.con) { return; }
        [o.n].concat(o.a || []).forEach(function (name) {
          if (name && (name.length >= 4 || name === 'Leo')) { conList.push({ id: o.id, n: o.n, re: termRegex(name) }); }
        });
      });
    }
    for (var i = 0; i < conList.length; i++) {
      if (conList[i].id !== entry.id && conList[i].re.test(title)) { return conList[i].n; }
    }
    return null;
  }
  function constellationRelevance(rec, entry) {
    var title = rec.title || '';
    var kw = (rec.keywords || []).join(' | ');
    var desc = rec.description || '';
    var first = firstSentence(desc);
    var names = constellationNames(entry);
    var named = firstMatch(names, title);
    var objMember = firstMatch(membersOf(entry, false), title);
    var anyMember = objMember || firstMatch(membersOf(entry, true), title);
    var designation = DSO_DESIGNATION.test(title);
    var instrument = instrumentIn(title);
    var objectTitle = designation || instrument || DSO_WORD.test(title) || !!objMember;
    var patternTitle = PATTERN_WORD.test(dropWhere(title));
    // What the caption says the picture is of: 'object', 'pattern' or '' (not clear).
    var captionSays = function () {
      var f = dropWhere(first), e = dropWhere(desc.slice(0, 320));
      if (DSO_DESIGNATION.test(f) || instrumentIn(f)) { return 'object'; }
      var visual = PATTERN_WORD.test(f);
      if (DSO_WORD.test(f) && !visual) { return 'object'; }
      if (visual) { return 'pattern'; }
      if ((DSO_DESIGNATION.test(e) || instrumentIn(e) || DSO_WORD.test(e)) && !PATTERN_WORD.test(e)) { return 'object'; }
      return '';
    };
    var mentioned = function () { return !!named || !!firstMatch(names, kw + ' ' + desc); };
    var inside = function (what) { return { score: 0.6, basis: 'An object inside ' + entry.n + (what ? ' (' + what + ')' : ''), inside: true }; };
    var res = { score: 0, basis: 'No mention found' };
    if (named && !designation && !instrument && (!objectTitle || patternTitle)) {
      // "Ursa Major", "The Big Dipper over Annapurna", "Orion rising": the pattern itself,
      // unless the caption opens on a nebula or galaxy ("Ghosts in Cassiopeia": IC 63).
      res = !patternTitle && captionSays() === 'object' ? inside(null) : { score: 1, basis: 'Named in the title ("' + named + '")' };
    } else if (named || objectTitle || anyMember) {
      // "Orion Nebula", "Spiral Galaxy NGC 3949", "Betelgeuse": something inside it, not the pattern.
      if (mentioned()) { res = inside(anyMember); }
    } else {
      var kwName = firstMatch(names, kw), firstName = firstMatch(names, first);
      if (kwName || firstName) {
        res = captionSays() === 'object' ? inside(null)
          : kwName ? { score: 0.9, basis: 'Listed in the source\'s keywords ("' + kwName + '")' }
          : { score: 0.6, basis: 'Named in the first sentence ("' + firstName + '")' };
      } else if (firstMatch(names, desc)) {
        res = { score: 0.3, basis: 'Mentioned later in the description' };
      }
      // "Perseus Constellation Location" names Cassiopeia only as a neighbour on the chart.
      var oc = res.score > 0.4 ? otherConstellationIn(title, entry) : null;
      if (oc) { res = { score: 0.4, basis: 'Titled as a picture of ' + oc }; }
    }
    return excluded(rec, entry, res);
  }

  function excluded(rec, entry, res) {
    if (!entry.x || !res.score) { return res; }
    var hay = (rec.title || '') + ' | ' + (rec.keywords || []).join(' | ') + ' | ' + (rec.description || '').slice(0, 240);
    for (var i = 0; i < entry.x.length; i++) {
      if (termRegex(entry.x[i]).test(hay)) { return { score: Math.min(res.score, 0.2), basis: 'Probably about "' + entry.x[i] + '", not the object' }; }
    }
    return res;
  }

  /* ---------------- labels from the source's own words ---------------- */
  // Image type. Decided only from words in the title, the first sentence of the
  // description, or the 508 (accessibility) description. Otherwise "not stated".
  var CLASS_RULES = [
    { id: 'illustration', re: /\bartist['’]?s? (?:concept|conception|impression|rendering|illustration|depiction)|\billustration\b|\billustrated\b|\bconcept art\b|\bcartoons?\b|\bcutaway\b|\brender\b|\bBlender\b|\bCGI\b|\bmission concept\b|\bconcept study\b|\bin-situ propellants?\b|\bfictional\b|\bartwork\b|\brendering\b|\banimation still\b|\bartist concept\b|\(artist|\b\d[\d,]* Earths (?:fill|fit|inside)\b|\bEyes on (?:the )?(?:Asteroids|Solar System|Exoplanets|the Earth)\b/i },
    { id: 'simulation', re: /\bsimulat(?:ion|ed)\b|\banimation\b|\bcomputer[- ]generated\b|\bcomputer model\b|\bvisualization\b|\bvisualisation\b|\bmodel(?:ed|led)? (?:of|showing)\b/i },
    { id: 'diagram', re: /\bMoon Phases\b|\bphases of the Moon (?:for|in)\b/i },
    { id: 'diagram', re: /\bstar chart\b|\bfinder chart\b|\bsky chart\b|\bcompass and scale\b/i },
    // Planetarium-style views of tonight's sky ("as seen from Tucson at 1:00 a.m."): charts, not photographs.
    { id: 'diagram', re: /\bas seen from [A-Z][a-z]+(?: [A-Z][a-z]+)? (?:at|on|before|after)\b|\bthe (?:early |late )?(?:evening |morning )?night sky (?:on|from|after|before)\b|\bthe sky (?:about an hour |just )(?:after|before) (?:sunset|sunrise)\b|\bwill (?:be|appear) (?:close|near|positioned|between|low|high)\b|\b\d+ degrees above the horizon\b|\bappear close to one another\b/i },
    { id: 'illustration', re: /^\s*(?:an? )?(?:artistic )?representation of\b/i },
    { id: 'diagram', re: /\b(?:this|the) (?:graphic|chart|diagram|infographic|plot|graph|map) (?:shows|illustrates|depicts|compares)|\bdiagram\b|\binfographic\b|\bspectrum\b|\btransmission spectrum\b|\b(?:light-(?:second|minute|hour|year)|astronomical unit) definition\b|\bline tracing\b|\bpath of the\b|\b(?:view|map) of the (?:inner |outer |whole )?solar system\b|\bsolar system (?:with a glowing sun|showing)\b|\bto scale\b|\bsize comparison\b|\b(?:size )?compared (?:to|with) (?:Earth|Japan|Korea|the United States|[A-Z][a-z]+ and [A-Z][a-z]+)\b|\borbit(?:al)? (?:diagram|path|plot)\b|\b\d{4} [A-Z]{2}\d* orbit\b|^[^.]{0,40}\borbit$|\(layer \d+\)|\bstatic layer\b|\bfill [A-Za-z]+ volume\b|\b[A-Z][a-z]+[- ](?:and )?[A-Z][a-z]+ [Cc]omparison\b/i },
    { id: 'composite', re: /\bcomposite\b|\bmosaic\b|\bcombin(?:es|ed|ing) (?:data|images|observations)|\bstitched\b|\bmulti-?wavelength\b/i },
    { id: 'enhanced', re: /\bfalse[- ]colou?r\b|\benhanced[- ]colou?r\b|\bcolou?rized\b|\brepresentative colou?r\b|\bcolou?r[- ]enhanced\b|\bcolou?r-coded\b|\bexaggerated colou?r\b/i },
    { id: 'raw', re: /\braw image\b|\bunprocessed\b/i }
  ];
  var SELF_RULES = [
    { id: 'illustration', re: /\bthis artist['’]?s (?:concept|conception|impression|rendering|illustration)\b|\bthis illustration\b/i },
    { id: 'simulation', re: /\bthis (?:animation|simulation|visuali[sz]ation)\b|\bthis (?:image|view|picture) is a simulation\b/i },
    { id: 'diagram', re: /\b(?:in|by) this (?:diagram|chart|graphic|infographic|map)\b|\bthis (?:diagram|chart|graphic|infographic|map) (?:shows|illustrates|depicts|compares)\b/i }
  ];
  var CLASS_LABEL = {
    illustration: 'Artist illustration',
    simulation: 'Simulation or model',
    diagram: 'Diagram or chart',
    event: 'Event or facility photo',
    composite: 'Composite or mosaic',
    enhanced: 'Enhanced or false colour',
    raw: 'Raw image',
    survey: 'Sky survey image',
    unstated: 'Image type not stated'
  };
  var CLASS_HELP = {
    illustration: 'A drawing or painting made by an artist. It is not a photograph or a measurement.',
    simulation: 'Made by a computer from a model or data, not taken by a camera.',
    diagram: 'A chart, map or labelled graphic.',
    event: 'A photo of people, buildings, hardware or an event. It is not an astronomical image.',
    composite: 'Built by combining several images or observations, often from different telescopes or filters.',
    enhanced: 'Colours were changed or assigned to show detail. Space telescopes often record light our eyes cannot see.',
    raw: 'Straight from the camera, without processing.',
    survey: 'A cut-out of a map that a telescope made by photographing the whole sky. It shows the object as it really looks in that light, at the survey\'s sharpness.',
    unstated: 'The source does not say how this image was made or processed.'
  };

  var EVENT_RE = /\b(?:astronauts?|press conference|news conference|briefing|ceremony|employees|engineers? (?:and|work|inspect)|technicians?|clean ?room|test stand|launch pad|liftoff|lifts off|rollout|mock-?up|the media and guests|is seen on (?:a|the) screen|on display|exhibit|audience|attendees|speaks|speaking|unveils|signing|visitors|panel discussion|town hall|award|students|interns?|workshop|employee|crew members?|spacesuit|integration and testing|vibration test|acoustic test)\b/i;
  var HARDWARE_RE = /\b(?:technicians?|engineers?|clean ?room|test stand|launch pad|liftoff|lifts off|rollout|mock-?up|integration and testing|vibration test|thermal vacuum|acoustic test|assembly|assembled|being prepared|prepare[sd]?|shipping|unboxing|installed|installation|crane|team members|press kit|logo|mission patch|briefing|press release graphic|thumbnail|recap|boarding[- ]pass|send your name|poem|gives an overview|interview|webinar|video slate|slate image|title card|celebrating|exploring space together|b-?roll|hot fire|stowed|logos|discuss(?:es|ing)?|launch coverage|roll ?out|lift-?off|gets a test|tested (?:under|in|at)|test under|(?:magnetometer|instrument|spacecraft|payload) integration|reaction wheels?|propulsion module|high-gain antenna|under construction|inspection|in process|arrives? in|planetary protection|faraday cups?|(?:wide|narrow)[- ]angle camera|magnetometer boom|first light for|telescope pointing at|(?:rising|setting) (?:behind|over) the)\b/i;
  // NASA's own photo library is mostly pictures of people, rockets and buildings taken by agency
  // photographers. One of those counts as a sky picture only when its title or opening line
  // describes a sky scene or a view from space.
  var SKY_SCENE_TITLE_RE = /\b(?:eclipse|conjunction|occultation|transit|supermoon|super moon|blue moon|blood moon|harvest moon|moonrise|moonset|moon ?rise|moon ?set|crescent|gibbous|full moon|new moon|phases|aurora|meteors?|meteor shower|comet|milky way|night sky|star ?trails?|planets? align|alignment|from (?:the )?(?:space station|ISS|orbit|space)|seen from|telescope|observatory)\b/i;
  var SKY_SCENE_RE = /\b(?:moon|sun|venus|mars|jupiter|saturn|mercury|comet|milky way|aurora|eclipse|stars?|planets?|nebula|galaxy|meteors?)\b[^.]{0,80}?\b(?:is seen|are seen|is visible|are visible|rises?|rising|sets?|setting|appears?|is pictured|are pictured|passes|transits?|shines?|glows?|hangs?|eclipsed)\b|\b(?:pictured|photographed|seen|captured|imaged) (?:from|by|aboard|as) (?:the )?(?:International Space Station|space station|ISS|orbit|space|Orion|spacecraft)|\b(?:orbiting|orbited) (?:above|over)\b/i;
  function agencyPhoto(rec) {
    if (rec.sourceId !== 'nasa-ivl') { return false; }
    var center = String(rec.center || '').toUpperCase();
    if (!rec.photographer && !EVENT_CENTERS[center]) { return false; }
    var title = rec.title || '';
    if (SKY_SCENE_TITLE_RE.test(title)) { return false; }
    return !SKY_SCENE_RE.test(title + ' \n ' + firstSentence(rec.description || ''));
  }
  var PLACE_RE = /headquarters|visitor complex|auditorium|museum|exhibit hall|press site|news center|event/i;
  var CENTER_ID_RE = /^(?:jsc|ksc|kls|afrc|grc|msfc|larc|arc|hq|nhq|gsfc|ssc|wstf|maf)[-_]?\d{2,4}[a-z]{0,2}[-_]?\d+[a-z]?$/i;
  var SKY_WORD_RE = /\b(?:telescope|nebula|galaxy|galaxies|planet|moon|comet|asteroid|stars?|sun|solar|eclipse|aurora|sky|Earth|Mars|Jupiter|Saturn|Venus|Mercury)\b/i;
  var PROMO_RE = /\b(?:briefing|press kit|logos?|mission patch|thumbnail|recap|boarding[- ]pass|send your name|poem|webinar|interview|video slate|slate image|title card|b-?roll|launch coverage|press release graphic|music|song|playlist|sonifi\w*|sounds|album|Holst|narrated|test video|this video|poster|celebrating|receives? a shipment|shipment|policy|policies|sound of|launch team|science team|mission control|control room|agreements?|accords?|memorandum|rolls? out|core stage|stacking|stacked|flight tests?|drones?|delegation|ambassador|embassy|administrator|update on (?:the )?implementation|press conference|news conference|ceremony|ribbon[- ]cutting|groundbreaking|town hall|testimony|congressional|hearing|gala|reception|award(?:s|ed)?|signing)\b/i;
  // A quoted title with a byline (“I Saw Venus At Lunchtime” by Rayme Waters) is a poem or a song.
  var QUOTED_WORK_RE = /^\s*[“"][^”"]{3,}[”"]\s*by [A-Z]/;
  var EVENT_CENTERS = { HQ: 1, KSC: 1, JSC: 1, AFRC: 1, GRC: 1, LARC: 1, MSFC: 1, SSC: 1, ARC: 1, WSTF: 1, MAF: 1 };

  // NASA's Scientific Visualization Studio renders animations; a frame from one whose caption is only
  // its title ("Fragment k impacts Jupiter") is a rendering, not an observation.
  var SVS_URL_RE = /\/(?:cds\/)?svs\//i;
  var OBSERVED_RE = /\b(?:Hubble|Webb|JWST|Juno|JunoCam|Cassini|Voyager|Galileo|New Horizons|SDO|SOHO|Chandra|Spitzer|Swift|Fermi|MESSENGER|Mariner|Pioneer|Lunar Reconnaissance|LRO|Terra|Aqua|MODIS|Landsat|VIIRS|Suomi|GOES|observ\w*|photo\w*|captured|telescope|camera|imaged)\b/i;
  function svsFrame(rec) {
    var u = rec.originalUrl || '';
    if (!SVS_URL_RE.test(u)) { return false; }
    var t = normTitle(rec.title || ''), d = normTitle(rec.description || '');
    if (d && d !== t && d.indexOf(t) !== 0) { return false; }
    return !OBSERVED_RE.test(rec.title || '');
  }
  function classify(rec) {
    var title = rec.title || '';
    var first = firstSentence(rec.description || '');
    var d508 = rec.description508 || '';
    var hay = title + ' \n ' + first + ' \n ' + d508;
    // A title that names a briefing slide, a logo or a promo is that, whatever the caption says.
    var promo = PROMO_RE.exec(title) || QUOTED_WORK_RE.exec(title);
    if (promo) { return { cls: 'event', basis: 'Title says "' + promo[0] + '": a slide, logo or promo, not a picture of the sky' }; }
    // A photographer's picture of people at an event ("... speaks during a press conference",
    // taken at NASA Headquarters) is that, whatever later wording about models or composites says.
    var where = String(rec.location || '') + ' ' + String(rec.album || '');
    var people = EVENT_RE.exec(title + ' \n ' + (rec.description || '').slice(0, 600));
    if (people && (rec.photographer || PLACE_RE.test(where))) {
      return { cls: 'event', basis: 'Source text says "' + people[0] + '": a photo of people at an event, not of the sky' };
    }
    if (PLACE_RE.test(where) && !SKY_WORD_RE.test(title + ' ' + first)) {
      return { cls: 'event', basis: 'Taken at ' + String(rec.location || rec.album).slice(0, 60) + ', with no sky object in the caption' };
    }
    if (agencyPhoto(rec)) {
      return { cls: 'event', basis: 'A NASA staff photo whose caption describes no sky scene or view from space' };
    }
    for (var i = 0; i < CLASS_RULES.length; i++) {
      var m = CLASS_RULES[i].re.exec(hay);
      if (m) {
        // A "composite" of observations that also mentions an artist's concept in a later clause stays composite.
        return { cls: CLASS_RULES[i].id, basis: 'Source text says "' + m[0].trim() + '"' };
      }
    }
    // Later sentences count only when they point at the image itself ("in this diagram", "this animation").
    var rest = (rec.description || '').slice(0, 900);
    for (var j = 0; j < SELF_RULES.length; j++) {
      var m2 = SELF_RULES[j].re.exec(rest);
      if (m2) { return { cls: SELF_RULES[j].id, basis: 'Source text says "' + m2[0].trim() + '"' }; }
    }
    if (svsFrame(rec)) { return { cls: 'simulation', basis: 'A frame from NASA\'s Scientific Visualization Studio, with no caption saying it is an observation' }; }
    // A bare NASA centre photo number ("jsc2023e010189") is a photo of people or hardware
    // unless its caption opens on something in the sky.
    if (CENTER_ID_RE.test(title.trim()) && !SKY_WORD_RE.test(first)) {
      return { cls: 'event', basis: 'A NASA centre photo number with no sky object in the caption' };
    }
    // "Nancy Grace Roman Space Telescope Launch": a rocket photo, unless the title says it shows the sky.
    var launch = /\b(?:launch(?:es|ed|ing)?|splashdown)\b/i.exec(title);
    if (launch && !/\b(?:image|view|seen|captur|photograph|spots?|glimpse|from orbit|plume over|trail)/i.test(title)) {
      return { cls: 'event', basis: 'Title says "' + launch[0] + '": a photo of a rocket launch, not of the sky' };
    }
    var hw = HARDWARE_RE.exec(title);
    if (hw) { return { cls: 'event', basis: 'Title says "' + hw[0] + '": a photo of hardware or people, not of the sky' }; }
    var ev = EVENT_RE.exec(title + ' \n ' + first);
    var center = String(rec.center || '').toUpperCase();
    if (ev && (EVENT_CENTERS[center] || rec.photographer)) {
      return { cls: 'event', basis: 'Source text says "' + ev[0] + '"' + (rec.photographer ? ', with a photographer credit' : '') };
    }
    if (EVENT_CENTERS[center] && rec.photographer && !/telescope|nebula|galaxy|planet|moon|comet|asteroid|star/i.test(title)) {
      return { cls: 'event', basis: 'Photographer credit from ' + center + ' and no sky object in the title' };
    }
    return { cls: 'unstated', basis: 'No wording about how the image was made' };
  }
  function firstSentence(s) {
    var m = /^[\s\S]{20,400}?[.!?](?:\s|$)/.exec(s);
    return m ? m[0] : s.slice(0, 400);
  }

  // Light / wavelength band, only when the words appear in the title or description.
  var BANDS = [
    { id: 'xray', name: 'X-ray', re: /\bx-?rays?\b/i },
    { id: 'gamma', name: 'Gamma ray', re: /\bgamma[- ]rays?\b/i },
    { id: 'uv', name: 'Ultraviolet', re: /\bultraviolet\b|\bUV\b/ },
    { id: 'ir', name: 'Infrared', re: /\binfrared\b|\bnear-IR\b|\bmid-IR\b/i },
    { id: 'radio', name: 'Radio or microwave', re: /\bradio (?:waves?|telescope|image|emission|light|data)\b|\bmicrowave\b|\bsubmillimet(?:er|re)\b/i },
    { id: 'visible', name: 'Visible light', re: /\bvisible[- ]light\b|\boptical light\b|\bnatural colou?r\b|\btrue colou?r\b/i }
  ];
  function bands(rec) {
    var hay = (rec.title || '') + ' \n ' + (rec.description || '').slice(0, 1200);
    var out = [];
    BANDS.forEach(function (b) { if (b.re.test(hay)) { out.push(b.id); } });
    return out;
  }
  function bandName(id) { for (var i = 0; i < BANDS.length; i++) { if (BANDS[i].id === id) { return BANDS[i].name; } } return id; }

  // Mission / telescope, from the source's keywords, centre, credit line or title.
  var MISSIONS = [
    ['JWST', 'James Webb Space Telescope', /\bJames Webb\b|\bJWST\b|\bWebb\b|\bNIRCam\b|\bMIRI\b|\bNIRSpec\b|\bNIRISS\b/],
    ['Hubble', 'Hubble Space Telescope', /\bHubble\b|\bHST\b|\bWFC3\b|\bWide Field Camera 3\b|\bACS\b/],
    ['Chandra', 'Chandra X-ray Observatory', /\bChandra\b/],
    ['Spitzer', 'Spitzer Space Telescope', /\bSpitzer\b/],
    ['Herschel', 'Herschel Space Observatory', /\bHerschel Space\b|\bESA\/Herschel\b/],
    ['Roman', 'Nancy Grace Roman Space Telescope', /\bRoman Space Telescope\b|\bNancy Grace Roman\b/],
    ['Euclid', 'Euclid', /\bEuclid\b/],
    ['Cassini', 'Cassini', /\bCassini\b(?! Division)/],
    ['Juno', 'Juno', /\bJuno(?:Cam)?\b/],
    ['Voyager', 'Voyager', /\bVoyager\b/],
    ['Galileo', 'Galileo (Jupiter orbiter)', /\bGalileo (?:spacecraft|orbiter|mission|probe|imaging)|\bNASA's Galileo\b|^Galileo$/],
    ['New Horizons', 'New Horizons', /\bNew Horizons\b/],
    ['MRO', 'Mars Reconnaissance Orbiter', /\bMars Reconnaissance Orbiter\b|\bMRO\b|\bHiRISE\b/],
    ['Perseverance', 'Perseverance rover', /\bPerseverance\b|\bMars 2020\b/],
    ['Curiosity', 'Curiosity rover', /\bCuriosity\b|\bMars Science Laboratory\b/],
    ['Dawn', 'Dawn', /\bDawn (?:spacecraft|mission|mission's|framing)\b|\bNASA's Dawn\b|^Dawn$/],
    ['OSIRIS-REx', 'OSIRIS-REx', /\bOSIRIS-REx\b|\bOSIRIS-APEX\b/],
    ['Rosetta', 'Rosetta (ESA)', /\bRosetta\b/],
    ['Kepler', 'Kepler / K2', /\bKepler (?:space telescope|mission)\b|^Kepler$|\bK2 mission\b/i],
    ['TESS', 'TESS', /\bTESS\b|\bTransiting Exoplanet Survey Satellite\b/],
    ['WISE', 'WISE / NEOWISE', /\bWISE\b|\bWide-field Infrared Survey Explorer\b/],
    ['Fermi', 'Fermi', /\bFermi\b/],
    ['GALEX', 'GALEX', /\bGALEX\b|\bGalaxy Evolution Explorer\b/],
    ['SDO', 'Solar Dynamics Observatory', /\bSolar Dynamics Observatory\b|\bSDO\b/],
    ['SOHO', 'SOHO', /\bSOHO\b/],
    ['Parker', 'Parker Solar Probe', /\bParker Solar Probe\b/],
    ['MESSENGER', 'MESSENGER', /\bMESSENGER\b/],
    ['LRO', 'Lunar Reconnaissance Orbiter', /\bLunar Reconnaissance Orbiter\b|\bLRO\b/],
    ['DART', 'DART', /\bDART\b|\bDouble Asteroid Redirection Test\b/],
    ['Lucy', 'Lucy', /\bLucy (?:spacecraft|mission)\b|\bNASA's Lucy\b/],
    ['Psyche', 'Psyche mission', /\bPsyche (?:spacecraft|mission)\b/],
    ['Europa Clipper', 'Europa Clipper', /\bEuropa Clipper\b/],
    ['EHT', 'Event Horizon Telescope', /\bEvent Horizon Telescope\b|\bEHT\b/],
    ['IXPE', 'IXPE', /\bIXPE\b/],
    ['ISS', 'International Space Station (crew photo)', /\bInternational Space Station\b|\bISS\d{3}-E-\d+|\bExpedition \d+\b/],
    ['Apollo', 'Apollo', /\bApollo \d+\b/],
    ['Mariner', 'Mariner', /\bMariner \d+\b/],
    ['Pioneer', 'Pioneer', /\bPioneer \d+\b/],
    ['Magellan', 'Magellan (Venus radar)', /\bMagellan (?:spacecraft|mission|radar)\b/],
    ['Stardust', 'Stardust', /\bStardust\b/],
    ['Deep Impact', 'Deep Impact / EPOXI', /\bDeep Impact\b|\bEPOXI\b/],
    ['SOFIA', 'SOFIA', /\bSOFIA\b/]
  ];
  function missions(rec) {
    var kw = (rec.keywords || []).join(' | ');
    var hay = [rec.title || '', kw, rec.credit || '', rec.center || '', firstSentence(rec.description || '')].join(' \n ');
    var out = [];
    MISSIONS.forEach(function (m) { if (m[2].test(hay) || m[2].test(kw)) { out.push(m[0]); } });
    // A few NASA centres are a mission in themselves.
    if (/STScI \(Webb\)/.test(rec.center || '') && out.indexOf('JWST') < 0) { out.push('JWST'); }
    return out;
  }
  function missionName(id) { for (var i = 0; i < MISSIONS.length; i++) { if (MISSIONS[i][0] === id) { return MISSIONS[i][1]; } } return id; }

  // Instruments named in the text (only reported, never guessed).
  var INSTR = ['NIRCam', 'MIRI', 'NIRSpec', 'NIRISS', 'WFC3', 'ACS', 'WFPC2', 'STIS', 'JunoCam', 'HiRISE', 'Mastcam-Z', 'Mastcam', 'LORRI', 'Ralph', 'MVIC', 'IRAC', 'MIPS', 'PACS', 'SPIRE', 'ACIS', 'HRC', 'AIA', 'HMI', 'LASCO', 'EIT', 'OSIRIS', 'PolyCam', 'MapCam', 'DRACO', 'ISS camera', 'Narrow Angle Camera', 'Wide Angle Camera', 'Imaging Science Subsystem', 'VIMS', 'CTX', 'HRSC', 'OVIRS'];
  function instruments(rec) {
    var hay = (rec.title || '') + ' \n ' + (rec.description || '').slice(0, 1500);
    var out = [];
    INSTR.forEach(function (n) { if (termRegex(n).test(hay) && out.indexOf(n) < 0) { out.push(n); } });
    return out;
  }

  /* ---------------- ranking ---------------- */
  var WEIGHTS = { relevance: 0.35, recency: 0.25, resolution: 0.20, source: 0.15, completeness: 0.05 };
  function megapixels(rec) { return rec.width && rec.height ? rec.width * rec.height / 1e6 : null; }
  function compositeScore(rec, nowYear) {
    var y = rec.sortDate ? +rec.sortDate.slice(0, 4) : null;
    var recency = y ? Math.max(0, 1 - (nowYear - y) / 30) : 0;
    var mp = megapixels(rec);
    var res = mp ? Math.min(1, Math.log(1 + mp) / Math.log(51)) : 0;
    var fields = ['description', 'credit', 'width', 'sortDate', 'center'];
    var have = 0; fields.forEach(function (f) { if (rec[f]) { have++; } });
    var tier = rec.sourceTier === 1 ? 1 : rec.sourceTier === 2 ? 0.8 : 0.5;
    return WEIGHTS.relevance * (rec.relevance || 0) + WEIGHTS.recency * recency + WEIGHTS.resolution * res +
      WEIGHTS.source * tier + WEIGHTS.completeness * (have / fields.length);
  }

  // Sorting. Items with no date always sort last for date sorts, never first.
  // Pictures of the object first; diagrams, models and maps next; weaker matches last.
  var NOT_A_PICTURE = { diagram: 1, simulation: 1, illustration: 1, event: 1 };
  function tier(r) {
    if (r.relevance != null && r.relevance < 0.9) { return 2; }
    return r.cls && NOT_A_PICTURE[r.cls] ? 1 : 0;
  }
  function sortRecords(list, mode, nowYear) {
    var arr = list.slice();
    function byDate(dir) {
      return function (a, b) {
        if (!a.sortDate && !b.sortDate) { return (megapixels(b) || 0) - (megapixels(a) || 0); }
        if (!a.sortDate) { return 1; }
        if (!b.sortDate) { return -1; }
        if (a.sortDate !== b.sortDate) { return dir * (a.sortDate < b.sortDate ? -1 : 1); }
        return ((megapixels(b) || 0) - (megapixels(a) || 0)) || ((b.relevance || 0) - (a.relevance || 0));
      };
    }
    if (mode === 'oldest') { arr.sort(byDate(1)); }
    else if (mode === 'resolution') {
      arr.sort(function (a, b) {
        var ma = megapixels(a), mb = megapixels(b);
        if (ma == null && mb == null) { return 0; }
        if (ma == null) { return 1; }
        if (mb == null) { return -1; }
        return mb - ma || byDate(-1)(a, b);
      });
    } else if (mode === 'relevance') {
      arr.forEach(function (r) { r._score = compositeScore(r, nowYear); });
      arr.sort(function (a, b) { return b._score - a._score; });
    } else if (mode === 'source') {
      arr.sort(function (a, b) { return a.sourceName.localeCompare(b.sourceName) || byDate(-1)(a, b); });
    } else {
      // Newest first, but pictures named in the title or keywords come before the weaker matches,
      // so a recent diagram that only mentions the object never tops the page.
      var newest = byDate(-1);
      arr.sort(function (a, b) {
        return tier(a) - tier(b) || newest(a, b);
      });
    }
    return arr;
  }

  /* ---------------- de-duplication ---------------- */
  function normTitle(t) { return normKey(t).replace(/\b(the|a|an|of|in|and)\b/g, '').replace(/\s+/g, ' ').trim(); }
  // Same record id -> one card. Same title + same day + same pixel size from another source -> one card with "also at".
  // Different sizes or different days stay separate: they may be different processing versions.
  // Release numbers that agencies put in titles, file names and links. The same number from two
  // sources means the same picture, even when the titles are written differently.
  var RELEASE_ID = /\b(PIA\d{5}|SVS\d{4,5}|STScI-01[0-9A-Z]{24}|(?:heic|weic|potw|eso|noirlab|noao|opo|ann|sci|esa)\d{4,}[a-z]?|jsc\d{4}e\d{5,}|GSFC_\d{8}_[A-Za-z0-9_]+|iss\d{3}e\d{5,})\b/gi;
  function releaseIds(r) {
    var text = [r.title, r.sourceRecordId, r.originalUrl, r.sourceUrl].concat((r.otherPages || []).map(function (p) { return p.url; })).join(' ');
    var out = {}, m;
    RELEASE_ID.lastIndex = 0;
    while ((m = RELEASE_ID.exec(text))) { out[m[1].toLowerCase()] = 1; }
    // Flickr photo numbers that Commons keeps in file names: "(55477481847)" and "(55477481847) (90° rotate)" are one photo.
    var fl = /\((5\d{10})\)/.exec(r.title || '');
    if (fl) { out['flickr-' + fl[1]] = 1; }
    if (r.apodDate) { out['apod-' + r.apodDate] = 1; }
    if (r.sourceId === 'apod' && r.sortDate) { out['apod-' + r.sortDate] = 1; }
    return Object.keys(out);
  }
  // Which copy to keep when two sources hold the same picture: the agency's own record first.
  var KEEP_ORDER = { 'nasa-science': 1, 'esa-webb': 1, eso: 1, noirlab: 1, 'nasa-ivl': 2, apod: 3, commons: 4 };
  function dedupe(records) {
    var byKey = {}, out = [];
    function better(a, b) { // true if a should replace b
      var pa = KEEP_ORDER[a.sourceId] || 9, pb = KEEP_ORDER[b.sourceId] || 9;
      if (pa !== pb) { return pa < pb; }
      return (megapixels(a) || 0) > (megapixels(b) || 0);
    }
    function also(keep, drop) {
      keep.alsoAt = keep.alsoAt || [];
      if (!keep.alsoAt.some(function (x) { return x.url === drop.sourceUrl; })) { keep.alsoAt.push({ name: drop.sourceName, url: drop.sourceUrl }); }
      (drop.alsoAt || []).forEach(function (x) { if (!keep.alsoAt.some(function (y) { return y.url === x.url; })) { keep.alsoAt.push(x); } });
      // Keep the earliest date either copy gives, so a re-upload never makes an old picture look new.
      if (drop.sortDate && keep.sortDate && drop.sortDate.length === 10 && keep.sortDate.length === 10 && drop.sortDate < keep.sortDate && drop.sourceId !== 'commons') {
        keep.sortDate = drop.sortDate; keep.sortDateLabel = drop.sortDateLabel + ' (' + drop.sourceShort + ')';
      }
    }
    records.forEach(function (r) {
      var k1 = r.sourceId + ':' + r.sourceRecordId;
      if (byKey[k1]) { return; }
      var keys = [k1, 't:' + normTitle(r.title) + '|' + (r.sortDate || '').slice(0, 10) + '|' + (r.width || '') + 'x' + (r.height || '')];
      releaseIds(r).forEach(function (id) { keys.push('id:' + id); });
      var hit = null;
      for (var i = 1; i < keys.length && !hit; i++) {
        var h = byKey[keys[i]];
        // Commons often holds several crops or sizes of one agency release (ESA523338 - 15, - 25...): keep one.
        if (h && (h.sourceId !== r.sourceId || (r.sourceId === 'commons' && keys[i].indexOf('id:') === 0))) { hit = h; }
      }
      if (hit) {
        if (hit.sourceId === r.sourceId) {
          if ((megapixels(r) || 0) > (megapixels(hit) || 0)) {
            out[out.indexOf(hit)] = r;
            Object.keys(byKey).forEach(function (k) { if (byKey[k] === hit) { byKey[k] = r; } });
          } else { r = hit; }
        } else if (better(r, hit)) {
          also(r, hit);
          out[out.indexOf(hit)] = r;
          Object.keys(byKey).forEach(function (k) { if (byKey[k] === hit) { byKey[k] = r; } });
        } else { also(hit, r); r = hit; }
      } else { out.push(r); }
      keys.forEach(function (k) { if (!byKey[k]) { byKey[k] = r; } });
    });
    out = nearDuplicates(out, better, also);
    // "X (layer 2)", "X (layer 3)"... are parts of one layered graphic: keep the first.
    var layers = {};
    out = out.filter(function (r) {
      if (!LAYER_RE.test(r.title || '')) { return true; }
      var k = normTitle(String(r.title).replace(LAYER_RE, ''));
      if (layers[k]) { return false; }
      layers[k] = 1;
      return true;
    });
    // "X – Mobile Wallpaper" and "X – Desktop Wallpaper" are crops of X: keep one picture.
    var seen = {};
    out.forEach(function (r) { if (!WALLPAPER_RE.test(r.title || '')) { seen[normTitle(r.title)] = 1; } });
    return out.filter(function (r) {
      if (!WALLPAPER_RE.test(r.title || '')) { return true; }
      var base = normTitle(String(r.title).replace(WALLPAPER_RE, ''));
      if (seen[base]) { return false; }
      seen[base] = 1;
      return true;
    });
  }
  // The same release copied to another archive often gets a slightly different title
  // ("APOD: 2025 May 3 – M16" against "Eagle Nebula M16", or a "(ESA/Webb)" tag added). Two cards from
  // different sources count as one picture when their titles share nearly all their words, they were
  // dated within about a month of each other, and the pictures have the same shape.
  var GENERIC_WORD = { image: 1, images: 1, picture: 1, photo: 1, view: 1, nasa: 1, esa: 1, eso: 1, csa: 1, webb: 1, hubble: 1, telescope: 1, space: 1, new: 1, apod: 1, file: 1, jpg: 1, png: 1, tif: 1, with: 1, from: 1, for: 1, its: 1 };
  function titleWords(t) {
    var s = String(t || '').replace(/^APOD:\s*\d{4}\s+\w+\s+\d{1,2}\s*[–—-]\s*/i, '').replace(/\((?:[^)]*\b(?:ESA|NASA|ESO|NOIRLab|Webb|Hubble|cropped|version|annotated|labell?ed)\b[^)]*)\)/gi, ' ');
    var out = {};
    normTitle(s).split(' ').forEach(function (w) { if (w.length >= 2 && !GENERIC_WORD[w]) { out[w] = 1; } });
    return out;
  }
  function overlap(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length < 2 || kb.length < 2) { return 0; }
    var both = 0;
    ka.forEach(function (w) { if (b[w]) { both++; } });
    return both / (ka.length + kb.length - both);
  }
  function dayNumber(d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : null; }
  var SAME_SOURCE_BURST = { 'nasa-science': 1, 'nasa-ivl': 1, commons: 1 };
  function nearDuplicates(list, better, also) {
    var keep = list.slice(), gone = {};
    var info = keep.map(function (r) { return { w: titleWords(r.title), d: dayNumber(r.sortDate), a: r.width && r.height ? r.width / r.height : null }; });
    // Compare only cards dated within the same few weeks, so this stays fast on long lists.
    var byMonth = {};
    info.forEach(function (x, i) { if (x.d != null) { var b = Math.floor(x.d / 30); (byMonth[b] = byMonth[b] || []).push(i); } });
    info.forEach(function (x, i) {
      if (gone[i] || x.d == null) { return; }
      var b = Math.floor(x.d / 30), cand = [].concat(byMonth[b - 1] || [], byMonth[b] || [], byMonth[b + 1] || []);
      cand.forEach(function (j) {
        if (j <= i || gone[j] || gone[i]) { return; }
        var y = info[j], ri = keep[i], rj = keep[j];
        // The same library often holds a burst of frames, or a page re-filed a day apart, under one title: show one.
        if (ri.sourceId === rj.sourceId) {
          if (SAME_SOURCE_BURST[ri.sourceId] && Math.abs(x.d - y.d) <= 3 && normTitle(ri.title) === normTitle(rj.title)) {
            if ((megapixels(rj) || 0) > (megapixels(ri) || 0)) { gone[i] = 1; } else { gone[j] = 1; }
          }
          return;
        }
        if (Math.abs(x.d - y.d) > 31) { return; }
        if (x.a && y.a && Math.abs(x.a / y.a - 1) > 0.02) { return; }
        var need = x.a && y.a ? 0.75 : 0.9;
        if (overlap(x.w, y.w) < need) { return; }
        if (better(rj, ri)) { also(rj, ri); gone[i] = 1; } else { also(ri, rj); gone[j] = 1; }
      });
    });
    return keep.filter(function (r, i) { return !gone[i]; });
  }
  var LAYER_RE = /\s*\(layer \d+[^)]*\)\s*$/i;
  var WALLPAPER_RE = /\s*[–—-]\s*(?:mobile|desktop|phone|tablet|zoom|4k)?\s*(?:wallpaper|background)s?\s*$/i;

  root.AK_CORE = {
    normKey: normKey, termRegex: termRegex, resolve: resolve, suggest: suggest, freeTextObject: freeTextObject,
    relevance: relevance, notSky: notSky, classify: classify, CLASS_LABEL: CLASS_LABEL, CLASS_HELP: CLASS_HELP,
    bands: bands, bandName: bandName, missions: missions, missionName: missionName, instruments: instruments,
    sortRecords: sortRecords, sortTier: tier, compositeScore: compositeScore, WEIGHTS: WEIGHTS, dedupe: dedupe, megapixels: megapixels, releaseIds: releaseIds
  };
})(typeof window !== 'undefined' ? window : globalThis);
