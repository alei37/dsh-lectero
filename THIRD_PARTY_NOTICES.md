# Third-party notices

## PDF.js

This plugin ships a prebuilt PDF.js bundle at `client.pdf.js` (and
`vendor/client.pdf.js` as the build input), extracted from the DeepSeek Harness
`@deepseek-ai/dsh-client-ui-sidebar-documentpreview` package so that the reader
works offline with the same PDF engine as the DSH document preview.

- Project: PDF.js (https://github.com/mozilla/pdf.js)
- Version in the extracted bundle: 6.3.289
- License: Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0)
- Modifications: the plugin wrapper registers the bundle as the
  `dsh-lectero` client chunk and exposes `openPdf`; the wrapper also forwards
  bundled CMap / standard-font URLs to `getDocument` via
  `globalThis.__lecteroPdfResources`. PDF.js itself is not modified.

The bundle embeds the PDF.js worker and is loaded lazily only when a paper with
a PDF is opened.

## PDF.js data files (CMaps and standard fonts)

`assets/pdfjs/cmaps/` and `assets/pdfjs/standard_fonts/` are copied verbatim
from the `pdfjs-dist@6.3.289` npm package so that CJK character maps and the 14
standard PDF fonts work offline:

- Project: PDF.js (https://github.com/mozilla/pdf.js)
- License: Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0)
- Files are served read-only by the plugin Host route
  `/lectero/api/assets/pdfjs/<kind>/<file>`; no modifications are made.
