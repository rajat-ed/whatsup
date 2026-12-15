/*
  TEST FIXTURES ONLY. Never loaded by the site.
  Real answers recorded on 15 Dec 2026 from:
    https://science.nasa.gov/wp-json/wp/v2/image-article?search=andromeda...
    https://science.nasa.gov/wp-json/wp/v2/media?search=andromeda...
    https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=Andromeda%20Galaxy...
  Long texts are shortened with "[...]" and unused fields are left out. media_details keeps only the fields the site reads.
*/
var SCI = 'https://assets.science.nasa.gov/dynamicimage/assets/science/';
module.exports = {
  // https://science.nasa.gov/wp-json/wp/v2/image-article?search=andromeda&_fields=link,featured_media (first three, 15 Dec 2026)
  scienceArticles: {
    andromeda: [
      { link: 'https://science.nasa.gov/image-article/apod-2026-december-7-deep-andromeda/', featured_media: 1532275 },
      { link: 'https://science.nasa.gov/image-article/apod-2026-december-6-parker-sounds-of-the-solar-wind/', featured_media: 1532302 },
      { link: 'https://science.nasa.gov/image-article/apod-2026-november-13-ngc-206-and-the-star-clouds-of-andromeda/', featured_media: 1510729 }
    ]
  },
  science: {
    andromeda: [
      { id: 1532275, date_gmt: '2026-12-04T20:11:39', link: 'https://science.nasa.gov/image-detail/amf-5c777ff7-892b-4a30-a5dc-d80b93bd7c38/',
        title: { rendered: 'APOD: 2026 December 7 &#8211; Deep Andromeda' },
        caption: { rendered: '<p>What are those clouds surrounding the Andromeda galaxy? This galaxy is often imaged by planet Earth-based astronomers because it is the nearest large spiral galaxy. To many, M31 is a familiar sight [&hellip;]</p>\n' },
        alt_text: '', credits: '', mime_type: 'image/jpeg', media_details: { width: 1824, height: 1216, filesize: 912000 },
        source_url: SCI + 'cds/apod/apod/2026/december/M31Deep_Kayali_1824.jpg' },
      { id: 1511806, date_gmt: '2026-11-16T16:38:55', link: 'https://science.nasa.gov/image-detail/amf-84fb2695-d9cb-4a9b-8b2b-64889f787b38/',
        title: { rendered: 'Andromeda Star Merger (Artist&#8217;s Concept)' },
        caption: { rendered: '<p>Top to bottom, left to right: In this artist&rsquo;s concept, the stars are surrounded by a dust shell pre-merger [...]</p>\n' },
        alt_text: '', credits: 'Illustration: NASA, ESA, CSA, STScI, Ralf Crawford (STScI)', mime_type: 'image/jpeg', media_details: { width: 3840, height: 2160, filesize: 2400000 },
        source_url: SCI + 'missions/webb/science/2026/11/STScI-01M75P16KDJ20MN2N5YEWFC18H.jpg' },
      { id: 1511804, date_gmt: '2026-11-16T16:38:28', link: 'https://science.nasa.gov/image-detail/amf-05638bb2-dc23-4c37-9f56-9ef1a773379c/',
        title: { rendered: 'AT 2025abao in the Andromeda Galaxy' },
        caption: { rendered: '<p>In December 2025, observations from NASA&rsquo;s James Webb Space Telescope provided the final evidence that allowed researchers to fully reconstruct what happened before, during, and after the merger of a binary star system nicknamed Bao in the Andromeda galaxy.</p>\n' },
        alt_text: 'About half of the Andromeda galaxy takes up most of the view. [...]',
        credits: 'Image: NASA, ESA, CSA, STScI, Viraj Karambelkar (Columbia), Kishalay De (Columbia); Image Processing: Alyssa Pagan (STScI); Acknowledgment: DSS, Robert Gendler',
        mime_type: 'image/jpeg', media_details: { width: 3819, height: 2571, filesize: 3124941 },
        original_date: { stamp: 0, display: '' },
        source_url: SCI + 'missions/webb/science/2026/11/STScI-01M6GTRN4J7R6FEJ4AJXM567QT.jpg' }
    ]
  },
  commons: {
    'andromeda galaxy': {
      batchcomplete: '',
      query: { pages: {
        204740211: { pageid: 204740211, ns: 6, title: 'File:Cool Andromeda ESA147197.jpg', imageinfo: [{
          timestamp: '2026-12-13T11:37:07Z', size: 1493423, width: 2711, height: 2920,
          thumburl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Cool_Andromeda_ESA147197.jpg/960px-Cool_Andromeda_ESA147197.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail',
          responsiveUrls: { 2: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Cool_Andromeda_ESA147197.jpg/1280px-Cool_Andromeda_ESA147197.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail' },
          url: 'https://upload.wikimedia.org/wikipedia/commons/b/ba/Cool_Andromeda_ESA147197.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original',
          descriptionurl: 'https://commons.wikimedia.org/wiki/File:Cool_Andromeda_ESA147197.jpg', mime: 'image/jpeg',
          extmetadata: {
            ObjectName: { value: 'Cool Andromeda ESA147197' },
            ImageDescription: { value: 'ESA Herschel space observatory image of Andromeda (M31) using both PACS and SPIRE instruments to observe at infrared wavelengths of 70 um (blue), 100 um (green) and 160 um and 250 um combined (red).<br>This image was featured as space science image of the week on 28 January 2013.' },
            DateTimeOriginal: { value: '28 January 2013 (upload date)' },
            Credit: { value: '<a rel="nofollow" class="external text" href="https://www.esa.int/media/cool-andromeda-en-374938">Cool Andromeda</a>' },
            Artist: { value: 'ESA/Herschel/PACS &amp; SPIRE Consortium, O. Krause, HSC, H. Linz' },
            LicenseShortName: { value: 'CC BY-SA 3.0 igo' },
            LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/3.0/igo/deed.en' } } }] },
        204727154: { pageid: 204727154, ns: 6, title: "File:Flyeye's view of the Andromeda galaxy ESA288365.png", imageinfo: [{
          timestamp: '2026-12-13T03:33:23Z', size: 10935974, width: 4096, height: 4112,
          thumburl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/Flyeye%27s_view_of_the_Andromeda_galaxy_ESA288365.png/960px-Flyeye%27s_view_of_the_Andromeda_galaxy_ESA288365.png?utm_source=commons.wikimedia.org',
          url: 'https://upload.wikimedia.org/wikipedia/commons/a/a7/Flyeye%27s_view_of_the_Andromeda_galaxy_ESA288365.png?utm_source=commons.wikimedia.org',
          descriptionurl: "https://commons.wikimedia.org/wiki/File:Flyeye%27s_view_of_the_Andromeda_galaxy_ESA288365.png", mime: 'image/png',
          extmetadata: {
            ObjectName: { value: "Flyeye's view of the Andromeda galaxy ESA288365" },
            ImageDescription: { value: 'Observations of our neighbouring galaxy, Andromeda, made using ESA’s Flyeye telescope. [...]' },
            DateTimeOriginal: { value: '5 June 2025 (upload date)' },
            Credit: { value: '<a rel="nofollow" class="external text" href="https://www.esa.int/media/flyeye-s-view-of-the-andromeda-galaxy">Flyeye\'s view of the Andromeda galaxy</a>' },
            Artist: { value: 'European Space Agency' },
            LicenseShortName: { value: 'CC BY-SA 3.0 igo' },
            LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/3.0/igo/deed.en' } } }] },
        204556073: { pageid: 204556073, ns: 6, title: 'File:NGC 891 (55697778859).jpg', imageinfo: [{
          timestamp: '2026-12-09T16:04:07Z', size: 346083, width: 1023, height: 1023,
          thumburl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/NGC_891_%2855697778859%29.jpg/960px-NGC_891_%2855697778859%29.jpg',
          url: 'https://upload.wikimedia.org/wikipedia/commons/3/38/NGC_891_%2855697778859%29.jpg',
          descriptionurl: 'https://commons.wikimedia.org/wiki/File:NGC_891_(55697778859).jpg', mime: 'image/jpeg',
          extmetadata: {
            ObjectName: { value: 'NGC 891 (55697778859)' },
            ImageDescription: { value: 'NGC 891\n<p>Credit: Giuseppe Donatiello\n</p><p>NGC 891 is an edge-on unbarred spiral galaxy at about 30 million light-years in Andromeda.</p>' },
            DateTimeOriginal: { value: '2026-12-08 19:16:04' },
            Credit: { value: '<a rel="nofollow" class="external free" href="https://www.flickr.com/photos/133259498@N05/55697778859/">https://www.flickr.com/photos/133259498@N05/55697778859/</a>' },
            Artist: { value: 'gjdonatiello' },
            LicenseShortName: { value: 'CC0' } } }] },
        204657409: { pageid: 204657409, ns: 6, title: 'File:Perseus befreit Andromeda, Inventarnummer F-215,2.jpg', imageinfo: [{
          timestamp: '2026-12-11T15:50:06Z', size: 280872, width: 1146, height: 975,
          thumburl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ef/Perseus_befreit_Andromeda%2C_Inventarnummer_F-215%2C2.jpg/960px-Perseus_befreit_Andromeda%2C_Inventarnummer_F-215%2C2.jpg',
          url: 'https://upload.wikimedia.org/wikipedia/commons/e/ef/Perseus_befreit_Andromeda%2C_Inventarnummer_F-215%2C2.jpg',
          descriptionurl: 'https://commons.wikimedia.org/wiki/File:Perseus_befreit_Andromeda,_Inventarnummer_F-215,2.jpg', mime: 'image/jpeg',
          extmetadata: {
            ObjectName: { value: 'Perseus befreit Andromeda, Inventarnummer F-215,2' },
            ImageDescription: { value: '<br>Perseus befreit Andromeda<br><br>Druckgraphik<br>' },
            DateTimeOriginal: { value: '17<sup>th</sup> century<div style="display: none;">date QS:P,+1650-00-00T00:00:00Z/7</div>' },
            Artist: { value: 'Gérard de Lairesse' },
            LicenseShortName: { value: 'Public domain' } } }] },
        204554162: { pageid: 204554162, ns: 6, title: 'File:The LOFAR sky from the Andromeda Galaxy (M31) to NGC 315 and NGC 383.jpg', imageinfo: [{
          timestamp: '2026-12-09T15:18:15Z', size: 62988574, width: 8094, height: 8094,
          thumburl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/The_LOFAR_sky_from_the_Andromeda_Galaxy_%28M31%29_to_NGC_315_and_NGC_383.jpg/960px-The_LOFAR_sky_from_the_Andromeda_Galaxy_%28M31%29_to_NGC_315_and_NGC_383.jpg',
          url: 'https://upload.wikimedia.org/wikipedia/commons/f/f2/The_LOFAR_sky_from_the_Andromeda_Galaxy_%28M31%29_to_NGC_315_and_NGC_383.jpg',
          descriptionurl: 'https://commons.wikimedia.org/wiki/File:The_LOFAR_sky_from_the_Andromeda_Galaxy_(M31)_to_NGC_315_and_NGC_383.jpg', mime: 'image/jpeg',
          extmetadata: {
            ObjectName: { value: 'The LOFAR sky from the Andromeda Galaxy (M31) to NGC 315 and NGC 383' },
            ImageDescription: { value: "The LOFAR sky from the Andromeda Galaxy (M31) to NGC 315 and NGC 383. This image spans part of the constellations of Andromeda and Pisces, covering about 15 degrees square –roughly the span of an outstretched hand at arm's length." },
            DateTimeOriginal: { value: '2026-12-08' },
            Credit: { value: '<a rel="nofollow" class="external free" href="https://lofar-surveys.org/gallery.html?file=static/gallery/LoTSS_DR3_M31_NGC315_3C31_300dpi.jpg">https://lofar-surveys.org/gallery.html</a>' },
            Artist: { value: 'LOFAR surveys collaboration' },
            LicenseShortName: { value: 'CC BY 3.0' },
            LicenseUrl: { value: 'https://creativecommons.org/licenses/by/3.0' } } }] }
      } }
    }
  }
};
