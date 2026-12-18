# PDFNest

Free online PDF tools with browser-based processing.

## Features
- Merge PDF files
- Split and extract selected pages
- Lossless PDF structural optimization (may not reduce every file)
- JPG/PNG to PDF
- PDF pages to JPG
- Rotate PDF pages

## Compression behavior
The Compress PDF tool only attempts lossless structural optimization with pdf-lib object streams. It does not downsample images, lower image quality, or rasterize pages. If optimization would not produce a smaller file, the original PDF is offered unchanged. A smaller output is not guaranteed.

## Privacy
The app processes selected documents in the browser and does not upload them to a PDFNest backend. Third-party CDN libraries are loaded for PDF operations.

## Deploy
Enable GitHub Pages from **Settings → Pages → Deploy from a branch → main → /(root)**.

## Important
PDF-to-JPG rendering and PDF editing require a modern browser. Always keep a copy of important original documents and verify processed files.