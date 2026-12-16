/* Asks candidate image sources whether a web page on another site may read them (CORS), and shows the start of each answer. */
(function () {
  'use strict';
  var today = new Date().toISOString().slice(0, 10);
  var U = [
    'https://esahubble.org/images/feed/',
    'https://esahubble.org/images/?search=jupiter&sort=-release_date',
    'https://www.spacetelescope.org/images/feed/',
    'https://www.iau.org/public/images/feed/',
    'https://chandra.harvard.edu/photo/chandra.rss',
    'https://chandra.si.edu/photo/chandra.rss',
    'https://chandra.harvard.edu/resources/podcasts/podcasts.xml',
    'https://api.helioviewer.org/v2/getClosestImage/?date=' + today + 'T00:00:00Z&sourceId=13',
    'https://api.helioviewer.org/v2/getDataSources/?verbose=true',
    'https://svs.gsfc.nasa.gov/api/dialamoon/' + today + 'T12:00',
    'https://svs.gsfc.nasa.gov/api/search/?search=jupiter',
    'https://mars.nasa.gov/api/v1/raw_image_items/?order=sol%20desc,instrument_sort%20asc,sample_type_sort%20asc,%20date_taken%20desc&per_page=5&page=0&condition_1=msl:mission',
    'https://mars.nasa.gov/rss/api/?feed=raw_images&category=msl&feedtype=json&num=5',
    'https://www.uahirise.org/rss/',
    'https://www.uahirise.org/rss/hipod.xml',
    'https://hubblesite.org/api/v3/images?page=1',
    'https://webbtelescope.org/contents/media/images?Type=Observations&itemsPerPage=5',
    'https://www.esa.int/rssfeed/Our_Activities/Space_Science',
    'https://www.esa.int/rssfeed/Images',
    'https://rubinobservatory.org/news/rss',
    'https://mast.stsci.edu/api/v0/invoke?request=' + encodeURIComponent(JSON.stringify({ service: 'Mast.Name.Lookup', params: { input: 'M51', format: 'json' } })),
    'https://alasky.cds.unistra.fr/MocServer/query?expr=ID%3D*Euclid*%7C%7CID%3D*JWST*%7C%7CID%3D*eROSITA*%7C%7CID%3D*Chandra*%7C%7CID%3D*GALEX*%7C%7CID%3D*WISE*%7C%7CID%3D*Spitzer*%7C%7CID%3D*Herschel*&get=id&fmt=json',
    'https://www.jpl.nasa.gov/api/v2/images?page=1',
    'https://images-api.nasa.gov/search?q=jupiter&media_type=image&year_start=2026',
    'https://lroc.im-ldi.com/api/images?page=1',
    'https://www.lpi.usra.edu/resources/',
    'https://junocam.pictures/feed',
    'https://www.missionjuno.swri.edu/junocam/processing',
    'https://planetary.s3.amazonaws.com/web/assets/pictures/',
    'https://archive.stsci.edu/missions-and-data/jwst',
    'https://noirlab.edu/public/images/?search=rubin&sort=-release_date',
    'https://almaobservatory.org/en/feed/',
    'https://www.cfa.harvard.edu/news/rss.xml',
    'https://subarutelescope.org/en/rss.xml',
    'https://keckobservatory.org/feed/',
    'https://www.gemini.edu/rss.xml',
    'https://public.nrao.edu/feed/',
    'https://science.nasa.gov/wp-json/wp/v2/types'
  ];
  var out = document.getElementById('out'), st = document.getElementById('state'), rows = [];
  var i = 0, done = 0;
  function one(u) {
    return fetch(u).then(function (r) {
      return r.text().then(function (t) { return r.status + ' ' + (r.headers.get('content-type') || '') + ' | ' + t.slice(0, 260).replace(/\s+/g, ' '); });
    }, function (e) { return 'BLOCKED ' + e; }).then(function (s) { rows.push(u + '\n   ' + s); });
  }
  function next() { if (i >= U.length) { return; } var u = U[i++]; one(u).then(function () { done++; st.textContent = done + '/' + U.length; out.textContent = rows.join('\n'); if (done === U.length) { st.textContent = 'Done'; } next(); }); }
  for (var k = 0; k < 4; k++) { next(); }
})();
