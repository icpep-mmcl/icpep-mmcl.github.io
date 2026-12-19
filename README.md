# ICpEP-MMCL

A full-screen, responsive photo collage for ICpEP-MMCL, built with TypeScript and Vite.

## Gallery images

Add your photos to `src/assets/gallery/` (create the folder if needed). The gallery automatically discovers images in that folder when Vite builds or serves the site. Supported formats are `.avif`, `.gif`, `.jpeg`, `.jpg`, `.png`, and `.webp`.

On each page load, the gallery shuffles the available photos into six edge-to-edge marquee rows inside a slightly tilted, overscanned field. Rows move continuously in alternating directions and at different speeds, behind centered organization text. Images repeat as needed to fill the screen; with more than twenty-four images, a random selection is shown. Marquee motion respects reduced-motion preferences.

The fixed top navigation places the home logo on the left and social links on the right. The collage remains fixed as the page background while content scrolls over it with a gradual fade. Below the hero, a gapless, responsive gallery displays recent posts from the ICpEP-MMCL Facebook page. A scheduled GitHub Actions workflow fetches posts every six hours and publishes them with the site.

To enable the Facebook feed, add the `FACEBOOK_PAGE_ACCESS_TOKEN` Actions secret and the `FACEBOOK_PAGE_ID` and `FACEBOOK_GRAPH_API_VERSION` Actions variables in the repository settings. The token must have permission to read the Page's published posts. The workflow keeps the token server-side and publishes only post captions, links, and image URLs. Never put the access token in the frontend or commit it to the repository.

Adjust the gradient overlay's opacity by changing `--gradient-overlay-opacity` in `src/style.css` (from `0` for transparent to `1` for fully opaque).

### Converting local photos

Put original `.png`, `.jpg`, `.jpeg` photos or camera RAW files in `src/assets/raw_gallery/`. This folder is local-only and ignored by Git (except its `.gitkeep` placeholder); the script does not modify or delete originals. Conversion is non-recursive and writes WebP files directly to `src/assets/gallery/`. PNG transparency is preserved in the generated WebP.

The script uses Pillow for `.png`, `.jpg`, and `.jpeg` images and rawpy/LibRaw for `.3fr`, `.ari`, `.arw`, `.bay`, `.cap`, `.cr2`, `.cr3`, `.crw`, `.dcs`, `.dcr`, `.dng`, `.drf`, `.eip`, `.erf`, `.fff`, `.gpr`, `.iiq`, `.k25`, `.kdc`, `.mdc`, `.mef`, `.mos`, `.mrw`, `.nef`, `.nrw`, `.obm`, `.orf`, `.pef`, `.ptx`, `.pxn`, `.raf`, `.raw`, `.rwl`, `.rw2`, `.rwz`, `.sr2`, `.srf`, `.srw`, and `.x3f` camera RAW files. Files that cannot be decoded are reported as failures.

Install the conversion dependencies and run the converter from the repository root:

```sh
python -m pip install -r requirements-gallery.txt
python scripts/convert_gallery.py
```

Up-to-date outputs are skipped; a newer source refreshes its WebP. If source files share a name, the script adds an extension-based suffix to avoid output collisions. Commit the generated WebPs in `src/assets/gallery/` so they are included in GitHub Pages builds; do not commit the raw originals.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`.
