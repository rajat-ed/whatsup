# What's up?

*Aakash ma K chha?* ("What is in the sky?" in Nepali)

A search site for real astronomy images. Type a planet, moon, star, galaxy, nebula, comet or
constellation and it shows images from NASA, ESA, ESO, NOIRLab and other observatories, merged
from several public archives, newest first, with the source, date, credit and image type for each one.

Designed by Rajat.

It is a plain static site (HTML, CSS and JavaScript, no build step, no server), so it runs on
GitHub Pages or any web host, and also straight from a folder on a computer with internet access.

## What it does

- **Search with a built-in index** of 294 objects in 12 kinds (planets, dwarf planets, moons,
  Sun and stars, asteroids, comets, galaxies, nebulae, star clusters, black holes, exoplanets,
  constellations). It understands other names and catalogue numbers: "M31", "Messier 31",
  "NGC 224" and "Andromeda Galaxy" all reach the same page, "Saptarishi" finds Ursa Major,
  and small typos are forgiven. When a name could mean two things ("Andromeda", "M87") it asks
  which one.
- **Made for teaching.** Object pages carry **quick facts** (a few rounded numbers for 87 well-known
  objects), a **Think about it** list of three questions that can be answered by looking closely at the
  pictures. All of this text
  is in `js/learn.js` and can be edited without touching the rest of the site.
- **Read more links.** Every object page links to the object's Wikipedia article, and to its own
  page on NASA Science where NASA has one (170 of 294 objects; NASA has no page of its own for most
  named stars, constellations and some nebulae, so those show Wikipedia only). The links are stored in
  `js/refs.js`. Each one was found through Wikipedia's and NASA Science's own APIs, never typed from
  memory, and `tests/refcheck.html` checks them all again (see Running the tests). For a name that is
  not in the index, the page asks both sites live and shows a link only when the site confirms that the
  page exists.
- **Browse and Index pages**, a "Worth a look today" section that changes daily, and a
  "Look for" line on every object saying what to notice in its images.
- **Only images that are really about the object.** Each result is scored on where the name
  appears (title, keywords, description). Weak mentions are hidden by default, with a button
  to show them.
- **Image types are labelled, never guessed silently.** Artist illustrations are hidden by
  default and always carry an amber "Artist illustration" badge when shown. Simulations,
  diagrams and charts are badged too. Photos of people, rockets and buildings are hidden by
  default.
- **Several sources, newest first.** NASA Science (the newest Webb, Hubble and APOD releases),
  the NASA Image and Video Library, and Wikimedia Commons (open-licence releases of ESA, ESA/Hubble,
  ESA/Webb, ESO, NOIRLab and others) are searched at the same time, with the ESA/Webb, ESO and
  NOIRLab archives themselves, sky maps in visible, ultraviolet, infrared and X-ray light, and live
  cameras for the Sun (GOES SUVI, SOHO), Earth (GOES, EPIC) and Mars (Perseverance, Curiosity).
  The same picture from two sources is shown once, and every card shows its source and credit line.
- **Dates are kept apart.** The viewer shows the date the source gives under the source's own
  name ("Published on NASA Science", "Date created (NASA library)", "Featured on APOD" or
  "Date, as written on Commons"). The date of the observation itself says "Not provided by
  source" when the source does not give it.
- **Filters** for source, image type, mission, light (visible, infrared and so on), NASA
  centre, file format, minimum size and years. Filters combine, and every choice is kept in
  the address, so a filtered page can be bookmarked or shared.
- **Sorting**: newest first (default), best match, largest image, oldest first, by source.
- **Full-screen viewer** with zoom and pan (mouse wheel, drag, pinch, double tap, keyboard),
  previous and next, full details, open the source page, open the original file, download and
  copy link. The viewer loads the full-size original when it is a normal image file of 40 MB
  or less.
- **When a source fails**, the other results still show, the failing source is named with the
  reason, and there is a Try again button.
- Works on phones, tablets and computers in current Chrome, Safari, Firefox and Edge. It
  respects "reduce motion" and can be used with the keyboard alone.

## Where the images come from

| Source | How it is used | Key needed |
|---|---|---|
| [NASA Science](https://science.nasa.gov) (`science.nasa.gov/wp-json/wp/v2/media`) | Newest 100 images for each name of the object; includes new Webb and Hubble releases and every APOD | No |
| [NASA Image and Video Library](https://images.nasa.gov) (`images-api.nasa.gov`) | Searched year by year, newest years first, back to 1920 | No |
| [Wikimedia Commons](https://commons.wikimedia.org) (`commons.wikimedia.org/w/api.php`) | Newest and best-matching files; only files credited to an agency, observatory or mission are kept | No |
| [Astronomy Picture of the Day](https://science.nasa.gov/apod/) service (`api.nasa.gov/planetary/apod`) | Reads the last 365 days and keeps entries that name the object | Yes, `DEMO_KEY` works for light use |
| ESA/Webb, ESO, NOIRLab image archives (RSS feed and archive search) | Newest 25 releases, plus the archive's own search sorted newest first; undated finds are placed by their position in that list | No |
| ESA/Hubble website | Linked from every results page under "Look further" | No |

All sources are asked at the same time and merged into one list, sorted by each image's own
date. A picture that two sources share (same release number, such as `PIA26276`, `heic2501a`
or `eso2401a`, or the same title, date and size) is shown once, from the agency's own copy, with
the other copies under "Also available from".

Nothing in the interface is made up. If a source has no value for a field, the site says
"Not provided by source". `docs/SOURCES.md` has the details of what was checked.

**Known limits**

- ESA/Hubble has no search that another web page may call, so its pictures come through
  Wikimedia Commons and NASA, and each results page links to its own search.
- NASA Science moved its media library in 2026, so its "published" day is often the move, not
  the release. The site uses the year in the file's folder, or the release day from the NASA
  library for photojournal (PIA) pictures, when those are older. A picture with neither keeps the
  published day.
- Webb, ESO and NOIRLab archive searches often give no date. Such a picture is placed by its
  position in the archive's newest-first list, and its details say the date range it falls in.
- MAST holds science data files, not finished pictures, so it is not used.
- NASA Science's search was read and tested on 15 December 2026, but whether it allows reads from
  another website could not be measured from the testing machine. If it does not, the site lists
  it as failed and shows the other sources.
- On 14 December 2026 the APOD service (`api.nasa.gov`) did not answer. APOD pictures still
  appear, because they also come through NASA Science.
- No source gives the date of the observation, exposure details or exact sky position, so the
  site does not show those.

## Putting it on GitHub Pages

1. Create a new repository on GitHub, for example `whatsup`. Public is needed for
   free GitHub Pages.
2. Upload everything in this folder to the repository's main branch, keeping the folders as
   they are. `index.html` must be at the top level. Keep the empty `.nojekyll` file too.
   (On github.com: **Add file → Upload files**, then drag in the folder's contents.)
3. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**,
   pick `main` and `/ (root)`, and press **Save**.
4. After a minute or two the site is at `https://<your-username>.github.io/whatsup/`.

The `tests` and `docs` folders are not needed by the site. They can be uploaded or left out.

## How fresh the pictures are

Anything that can hold a picture released today is asked again after 5 minutes: the first page
of each search, the observatory feeds, NASA's library for this year, APOD's last week, and the live
Sun, Earth and Mars cameras (GOES, SOHO, EPIC, Perseverance, Curiosity). Older years are kept for
hours, since they do not change, which keeps a whole class well inside each service's limits.
See `docs/SOURCES.md` for the details.

## NASA API key (for Astronomy Picture of the Day)

Only the APOD service needs a key; NASA Science, the NASA library and Commons need none. The site asks the APOD service directly only when you add your own key, because APOD posts also come through NASA Science. `DEMO_KEY` is the default, which allows about 30 requests
an hour and 50 a day for each internet address. A whole school on one connection shares that.
A free personal key from <https://api.nasa.gov> allows about 1,000 an hour.

There are two places to put a key:

- **On the site's About page**, under "NASA API key". The key is kept only in that
  browser (`localStorage`) and is never written into the site's files. This is the better
  choice for a personal key.
- **In `js/config.js`**, by replacing `'DEMO_KEY'`. Every visitor then uses that key. On a
  static site anyone can read it, so only do this with a free NASA key you are happy to share.

## Running the tests

The unit tests need only Node.js:

```
node tests/unit.test.js
```

The browser tests use Playwright and a Chromium browser. They replace NASA's servers with
recorded real answers from 14 December 2026 (`tests/fixtures/nasa-recorded.js`), so they do not
need the internet. The recorded files are test data only; the site never uses them.

```
npx http-server . -p 8765 -s
node tests/e2e.js          # in another terminal; set CHROME=/path/to/chrome if needed
```

They check search, the chooser, autocomplete, the viewer (zoom, pan, details, Escape), the
filters and the address, sorting, automatic loading of older years, the nothing-found page,
the browse and index pages, and a 375-pixel phone screen with the filter drawer and viewer.

A third check asks the real sources for a few objects and opens every source-page link the site
would show. It needs the internet, so it is not part of the normal run:

```
node tests/links.live.js
```

To check the Read more links, open `tests/refcheck.html` on the published site (or any web server
with internet access). It asks Wikipedia whether each stored title is an article under that exact
name (not a redirect or a disambiguation page) and asks NASA Science whether each stored path is a
published page. It must end with PASS. `tests/refcheck.html?find&json` lists the candidates found
through both APIs, for adding new objects.

## The engineering brief and this site

The longer brief (v2) describes a server version with Next.js, Postgres, Redis and Docker.
GitHub Pages cannot run a server, so this site keeps the parts that work without one:

- Kept: checked sources only, separate dates, "Not provided by source", processing labels,
  illustrations hidden by default with one-click show and always labelled, latest first by
  default, combined filters kept in the address, results that keep showing when one source
  fails, no secrets in the code.
- Changed: ESA/Webb, ESO and NOIRLab are read from their own feeds and archive search pages, and
  ESA/Hubble through Wikimedia Commons, instead of a crawler.
- Left out: server-side caching and database, a crawler for sites that have no browser API,
  accounts, and saved searches across devices.

## Files

```
index.html            the whole page
css/style.css         layout and colours
js/config.js          settings you may change (NASA key)
js/catalog.js         the object index: names, other names, descriptions, what to look for
js/learn.js           quick facts and "Think about it" questions
js/refs.js            checked NASA Science and Wikipedia links for every object
js/core.js            name matching, relevance, image-type labels, sorting, duplicates
js/sources.js         NASA Science, NASA library, Commons and APOD requests, with timeouts and retries
js/viewer.js          the full-screen viewer and details panel
js/app.js             pages, search, filters and the address
img/                  icons and the link-preview cover (cover.png, made from tests/cover.html)
docs/SOURCES.md       what was checked for each source
tests/                unit and browser tests (not needed by the site)
```

Images belong to the owners named in each credit line. NASA images are generally free to use
for education, but check the credit line: some images in NASA's library come from partners
with their own terms.

The link-preview cover (`img/cover.png`) uses the Pillars of Creation from the James Webb Space
Telescope. Credit: NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI).
Licence: CC BY 4.0 (esawebb.org/copyright), cropped and darkened.
