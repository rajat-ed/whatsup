# Sources checked for What's up? (Aakash ma K chha?)

Checked on 14 December 2026, and again on 15 December 2026 when NASA Science and
Wikimedia Commons were added.

The site has no server. It can only use sources whose search answers a request from another
web page (cross-origin access, "CORS"). Each source below was opened and its answers read.

## How the sources are combined

- Every source is asked at the same time. Results arrive one source at a time and join one list.
- The same picture from two sources is shown once. Two records count as the same picture when
  they share a release number (for example `PIA26276`, `STScI-01M6...`, `heic2501a`, `potw2449a`,
  `eso2401a`, `noirlab2501a`, an ESA number such as `ESA147197`, or the same APOD day), or the
  same title, date and pixel size. The agency's own copy is kept, in this order: NASA Science,
  NASA library, APOD service, Commons. The others are listed under "Also available from".
- The list is sorted by each image's own date, newest first. Each card shows the source and the
  credit line. A source that fails is listed with its error and a Try again button, and the
  others still show.

## NASA Science (science.nasa.gov): used, working (added 15 Dec 2026)

- Search: `https://science.nasa.gov/wp-json/wp/v2/media?search=<name>&media_type=image&orderby=date&order=desc&per_page=50&page=<n>`
  (the site's WordPress media library). No key.
- Holds the images released with NASA's science news, including the newest Webb and Hubble
  releases, and every Astronomy Picture of the Day since APOD moved to this site. On 15 Dec 2026
  a search for "andromeda" returned "APOD: 2026 December 7 – Deep Andromeda" and Webb's
  "AT 2025abao in the Andromeda Galaxy" (16 Nov 2026) at the top.
- The site asks for the newest 100 images for each of the object's first two names.
- Fields used: `id`, `date_gmt`, `link` (the image page), `title`, `caption`, `alt_text`,
  `credits`, `media_details` (width, height, file size), `source_url`, `mime_type`,
  `original_date`. Files are on `assets.science.nasa.gov`, which resizes them on request
  (`?w=480&h=480&fit=clip`).
- Titles that start "APOD: 2026 December 7 – " are shown as APOD pictures, with the day featured.
  Other images are dated by the day they were published on NASA Science, shown under that name.
- Checked 16 Dec 2026: NASA Science moved its whole media library to a new site in 2026, so many
  old pictures carry a 2026 "published" day (for example a 1999 APOD of NGC 3603 shows 30 June 2026,
  and `original_date` is empty). The site therefore reads the year, and month where given, from the
  file's own folder (`/apod/apod/1999/october/`, `/images/2023/04/`) and uses it when it is more than
  two months older than the published day ("Filed on NASA's site", or "Featured on APOD" for APOD
  folders). For photojournal pictures (a `PIA` number in the file name) published in the last two
  years, it asks the NASA Image and Video Library for that number
  (`images-api.nasa.gov/search?nasa_id=PIA19048`, up to 16 at once) and uses its `date_created`
  when it is older (PIA19048, "Europa's Stunning Surface": published 9 Dec 2026, released 21 Nov 2014).
- On every source, a release year written in the title as "(2006)" or "| 2005 |" wins over a later
  copy or site-move date ("Orion Nebula from Hubble (2006)" sorts as 2006, not October 2026).
- Cross-origin access: WordPress sends `Access-Control-Allow-Origin` on its REST answers by
  default. This could not be measured from the testing machine, so it is the one source here
  that is assumed to work from a browser rather than confirmed. If it does not, the site lists
  NASA Science as failed and shows the others.
- Terms: NASA's media guidelines. Many images include work by ESA, CSA, STScI or the APOD
  photographer; the credit line is kept word for word.

## Wikimedia Commons: used, working (added 15 Dec 2026)

- Search: `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch="<name>" filetype:bitmap&gsrlimit=50&prop=imageinfo&iiprop=url|size|mime|timestamp|extmetadata&iiurlwidth=640&origin=*&format=json`
- No key. `origin=*` is MediaWiki's documented way to allow any web page to read the answer.
- ESA, ESA/Hubble, ESA/Webb, ESO, NOIRLab and many observatories release images under open
  licences (mostly Creative Commons Attribution), and copies are kept on Commons with the
  original credit, licence and release page. This is how the site reaches those agencies'
  images, since their own websites cannot be searched from a browser.
- For the main name the site asks for the 50 newest files and the 50 best matches; for a second
  name, the 50 best matches.
- Anyone can upload to Commons, so the site keeps only files whose author, credit or description
  names a space agency, observatory, mission or survey. On 15 Dec 2026 this kept ESA's Herschel
  and Flyeye images of Andromeda and the LOFAR survey image, and left out a personal photo of
  NGC 891 and a 17th-century print of Perseus and Andromeda.
- Fields used from `extmetadata`: `ObjectName`, `ImageDescription`, `Artist`, `Credit` (often a
  link to the original release page, offered as "Original release page"), `DateTimeOriginal`,
  `LicenseShortName`, `LicenseUrl`. The date is shown as "Date, as written on Commons";
  "(upload date)" there means the day the agency put the image online. When no date is written,
  the copy date is used and labelled "Copied to Commons".
- Terms: the licence named on each file, shown in the details with a link.

## NASA Image and Video Library: used, working

- Search: `https://images-api.nasa.gov/search?q=<name>&media_type=image&year_start=<y>&year_end=<y>&page=<n>&page_size=100`
- No key. A browser page can call it directly (it sends `Access-Control-Allow-Origin: *`).
- No sort option, and a search returns at most 10,000 items. To show newest first, the site asks
  for year ranges from the current year backwards (2024–2026, then 2020–2023, then 2014–2019 and
  so on) and splits a range in two when it holds more than 250 results. With "Newest first" it keeps
  loading the next range while that range could still hold pictures newer than the 24th real
  picture on screen, so newer NASA pictures are not held back by older ones from other sources.
- Fields used from each item's `data[0]`: `nasa_id`, `title`, `description`, `description_508`,
  `keywords`, `center`, `date_created`, `secondary_creator`, `photographer`, `album`.
- Image files come from `links` (`~thumb`, `~small`, `~medium`, `~large`, `~orig`) with width,
  height and file size. Files are on `images-assets.nasa.gov`.
- Source page for an item: `https://images.nasa.gov/details/<nasa_id>`.
- JPL items (PIA numbers) end their description with a Photojournal address; the site removes
  it from the text and offers it as a "JPL Photojournal" link.
- `date_created` is the only date. It is shown as "Date created (NASA library)". The library
  gives no separate observation date, exposure time or sky position.

Sample real results (recorded for the tests):

| Search | Years | Results |
|---|---|---|
| Europa | 2024–2026 | 289 (mostly Europa Clipper illustrations and diagrams) |
| Andromeda Galaxy | 2024–2026 | 1 (PIA26276, Spitzer infrared) |
| Orion Nebula | 2024–2026 | 0 |
| Orion Nebula | 2020–2023 | 2 (PIA25434, and a school mural photo that the site hides) |

## Astronomy Picture of the Day service: used, not answering during testing

- `https://api.nasa.gov/planetary/apod?api_key=<key>&start_date=<date>&end_date=<date>&thumbs=true`
- Needs a key; `DEMO_KEY` works for light use.
- On 14 December 2026 three tries each returned "upstream connect error ... connection timeout".
  The site treats this as a source error: other results still show, APOD is listed with the
  error, and Try again is offered.
- APOD's pages have moved to `https://science.nasa.gov/apod/`; old `apod.nasa.gov` page addresses
  redirect. The site links each APOD result to its image file and to the APOD archive.
- APOD gives `date` (the day it was published), `title`, `explanation`, `copyright`, `url`,
  `hdurl` and `media_type`. The date is shown as "Published on APOD".
- Since 15 Dec 2026 the site also gets APOD pictures through NASA Science, which needs no key,
  so APOD still appears on the home page and in results when this service does not answer.

## Added 15 Dec 2026 (second round)

Each was read from the published site in a browser before it was added.

- **ESA/Webb, ESO and NOIRLab image archives** (`esawebb.org/images/`, `www.eso.org/public/images/`,
  `noirlab.edu/public/images/`): the RSS feed of their newest 25 images plus their own archive search
  (`?search=` with the object's name and catalogue number), which reaches every release back to the
  1990s. Both are open to other web pages. Since 16 Dec 2026 the archive search is asked sorted
  newest first (`&sort=-release_date`, checked on all three archives that day) for each name, plus
  once in the archive's own ranking for the main name. Many search results carry no date (for
  example `jupiter-auroras1` on ESA/Webb). The site places such a picture by its position in the
  newest-first list, between the dated pictures above and below it, sorts it by the older of the two,
  and says so in its details ("Between 2023 and 2026"). With no dated picture below it, it gets no
  sort date and goes after the dated ones. Where the list is out of order around it (an older date
  above a newer one, seen on NOIRLab's M31 results), it places nothing. The search page carries its results as a list of id, title,
  size and picture address; the site keeps only results whose own title names the object. The date is
  the day the archive gives, or the month or year coded in the release number (for example `potm2501`
  is January 2025, `eso1723` is 2017, `annee26076a` is 2026). NOIRLab's night-sky charts ("as seen
  from Tucson at 1:00 a.m.") are labelled as charts, so they come after real pictures. The screen-size image is shown; the `large` image is the
  download. Licence CC BY 4.0.
- **Sky maps, through CDS Strasbourg** (`alasky.cds.unistra.fr/hips-image-services/hips2fits`):
  for every star, nebula, galaxy, cluster and constellation, the object's patch of sky cut from
  the Hubble picture map (HST/EPO, small objects only), the DESI Legacy Imaging Surveys DR10 (sharp,
  2014 to 2021, galaxies only, since it has no data along the Milky Way), Digitized Sky Survey 2 (visible, 1983 to 1999), Pan-STARRS1 (visible, 2010 to 2014,
  north of declination -29°), 2MASS (near-infrared, 1997 to 2001) or Mellinger's Milky Way panorama
  (wide fields). The position comes from the catalogue or from the CDS name resolver (Sesame), asked
  in Strasbourg and at its Harvard mirror at the same time; the first answer is used.
  The Hubble map and the Legacy Surveys cover only parts of the sky; where they have no data the
  service returns a plain white picture, and the page checks each preview and drops blank ones.
- **SOHO real-time images** (`soho.nascom.nasa.gov/data/realtime/`): the Sun in extreme ultraviolet
  and the two coronagraphs. The time is printed on the image; the server does not allow other pages
  to read it, so the card says "Latest image".
- Any picture whose preview fails to load, from any source, is taken out of the results and the
  source counts, so no grey boxes are left in the grid.
- The three home page picks try NASA Library, NASA Science, Commons and the sky maps in turn and
  show the first picture that loads and is not blank. If none does, the pick is swapped for another
  object visible tonight. `tests/imgcheck.html` loads every preview for a category and lists the
  ones that fail or come back blank.
- **NASA EPIC** (`epic.gsfc.nasa.gov/api/natural`): about six whole-Earth pictures from the newest day.
- **Perseverance raw images** (`mars.nasa.gov/rss/api/?feed=raw_images&category=mars2020`): the
  rover's newest full-size frames, colour mast cameras first.

## Added 16 Dec 2026 (freshness and more sources)

- **How fresh results are.** Anything that can hold a picture released today is asked again after
  5 minutes: the first page of each NASA Science search, the NASA library's window that includes
  this year (later pages of it after 30 minutes), Commons, the ESA/Webb, ESO and NOIRLab feeds and
  archive searches, APOD's last week, EPIC, both rovers and the GOES Sun pictures. Older NASA
  library windows are kept for 6 hours and APOD days older than a week for a day, since they do not
  change. Answers are kept per browser tab, so a new visit always asks again. The trade-off: a
  picture shows within about 5 minutes of a source listing it, while a class clicking around the
  same objects does not resend the same requests every few seconds and run into rate limits.
- **GOES-19 SUVI** (`services.swpc.noaa.gov/products/animations/suvi-primary-{304,171,195}.json`,
  open to browsers): NOAA lists the last day of Solar Ultraviolet Imager frames; the newest of each
  band is a few minutes old, with its exact time in the file name. Public domain (NOAA).
- **GOES-19 and GOES-18 full-disk GeoColor** (`cdn.star.nesdis.noaa.gov/GOES1{9,8}/ABI/FD/GEOCOLOR/`):
  a picture of the whole Earth every 10 minutes. The folder listing is 1.6 MB, so the site names
  the picture from the clock (40 to 50 minutes back, always published by then) instead of reading
  it. Images only, so no cross-origin access is needed. Public domain (NOAA).
- **Curiosity raw images** (`mars.nasa.gov/rss/api/?feed=raw_images&category=msl`, open to
  browsers): the same service as Perseverance's. Mastcam, MAHLI, ChemCam and navigation frames;
  hazard-camera frames are left out. Each card links to Curiosity's raw-image gallery, since the old
  per-image pages now return "not found".
- **More sky maps** through the same CDS cut-out service: GALEX (ultraviolet, 2003 to 2013),
  AllWISE (mid-infrared, 2010 to 2011) for galaxies, nebulae and clusters, and ESA's XMM-Newton
  X-ray map (`ESDC/P/XMM/EPIC-RGB`, released 23 Nov 2026) for galaxies, nebulae and black holes.
  GALEX and XMM cover only parts of the sky; blank cut-outs are dropped as before. IDs and release
  dates were read from the CDS MocServer.
- Checked and not usable from a web page on 16 Dec 2026: SDO's latest-image folders, the STScI HST
  search, the SDSS cut-out service and Flickr's feed did not allow cross-origin reads. The Las Cumbres
  Observatory archive does, but its public frames are science files, not pictures.

## Linked only

- ESA/Hubble (`esahubble.org`): no feed or data API that another web page may read. Its releases
  reach the site through Commons, and each results page links to its search.
- NASA Scientific Visualization Studio and the Aladin sky atlas are linked from each results page.

- Read more links (added 16 Dec 2026): each object page links to its English Wikipedia article and,
  where one exists, its own NASA Science page. Wikipedia titles were found with the MediaWiki API
  (`en.wikipedia.org/w/api.php`, which allows browser requests with `origin=*`), skipping missing and
  disambiguation pages. NASA pages were found by asking the NASA Science WordPress API for exact page
  addresses (`science.nasa.gov/wp-json/wp/v2/<type>?slug=...`) among planet and moon pages, the
  exoplanet and star catalogues, and Hubble's Messier and Caldwell pages. Pages about missions,
  picture articles and children's pages were not used. `tests/refcheck.html` re-checks every stored
  link. For names outside the index the page makes the same two lookups live, so
  `https://en.wikipedia.org` was added to the page's allowed connections.

## Not used, and why

- MAST (the Hubble and Webb data archive): serves scientific data files (FITS) and previews,
  not finished press images. Turning those into pictures needs processing the site does not do.
- JPL Photojournal: now part of science.nasa.gov, and its PIA images are already in the NASA
  library and NASA Science.
- Chandra, webbtelescope.org and HubbleSite: no public image search API (the old HubbleSite API
  has been retired).
- Helioviewer, SDO's own image pages, SIMBAD's query service and the NASA Exoplanet Archive: they
  did not allow reads from another web page when tested on 15 Dec 2026.
- Copying the pages of sites without an API (scraping) was not done: it breaks when they change
  and their terms do not invite it.

## What could not be checked here

- Whether science.nasa.gov allows cross-origin reads (see above). Commons and the NASA library
  were confirmed.

- A live run of the finished site in a browser against NASA's servers. The testing machine
  could not reach NASA from its own browser, so the browser tests used recorded real NASA
  answers. NASA's library was read directly in a separate browser to confirm the fields and the
  cross-origin header.
