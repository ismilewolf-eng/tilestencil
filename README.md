# TileStencil 🎨✂️

> **Free, browser-local image tiling and multi-page poster printer.** Turn any JPG or PNG into an accurately sized, assemble-ready multi-page PDF for standard A4, A3, or US Letter paper — at 100% actual physical size with zero cloud uploads.

[![Live Web App](https://img.shields.io/badge/Live%20App-tilestencil.com-orange?style=for-the-badge&logo=google-chrome&logoColor=white)](https://tilestencil.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![Client Side](https://img.shields.io/badge/Privacy-100%25%20Client--Side-brightgreen?style=for-the-badge)](https://tilestencil.com/privacy)

🌐 **Live Website**: [https://tilestencil.com](https://tilestencil.com)  
🇨🇳 **中文版**: [https://tilestencil.com/zh](https://tilestencil.com/zh)

---

## 🌟 Overview

**TileStencil** is built for makers, crafters, educators, woodworkers, and artists who need to output large-scale designs using standard home or office desktop printers. 

Unlike traditional poster tools that force halftone rasterization (like The Rasterbator) or compress artwork, TileStencil preserves original pixel clarity and enforces **exact physical dimensions (in centimeters or inches)** using millimeter-level geometric slicing and jsPDF vector export.

---

## ✨ Key Features

- 🔒 **100% In-Browser Privacy**: Images are read into client-side memory using the HTML5 FileReader & Canvas APIs. Zero image data, filenames, or dimensions are ever sent to a server.
- 📏 **True 1:1 Physical Scale**: Specify target output width and height in `cm` or `in`. Enforces 100% Actual Size printing without distortion.
- 📄 **Standard Paper & Orientations**: Supports **A4** (210×297mm), **A3** (297×420mm), and **US Letter** (8.5×11in) in both Portrait and Landscape orientations.
- 📐 **Overlap & Margin Control**: Configurable printable margins (min 5mm) and tile overlap strips (e.g. 5–10mm) for seamless seam joining.
- 🎯 **Assembly Marks & Coordinate Tags**: Every sheet includes corner crosshair registration marks, grid labels (e.g., `A1`, `A2`, `B1`), page counters, and adjacent overlap indicators.
- 🎨 **3 Render Modes**:
  - **Original**: Full-color high-resolution tiling for posters and photos.
  - **Grayscale**: Clean monochrome rendering to conserve ink.
  - **Black & White Template**: High-contrast outline filter optimized for wood routing, mural transfers, and stencil cutting.
- 🚀 **One-Click Sample Presets**: Instant testing with built-in presets (Art Poster, Blueprint Pattern, Event Banner).

---

## 📐 Geometric Tiling Algorithm

TileStencil uses a deterministic millimeter calculation to eliminate floating-point edge distortion and scaling bugs:

```text
 ┌─────────────────────────────────────────────────────────────┐
 │                      Target Artwork                         │
 │                                                             │
 │   ┌───────────────┬─┬───────────────┬─┬────────────────┐    │
 │   │   Tile A1     │O│   Tile A2     │O│    Tile A3     │    │
 │   │               │v│               │v│   (Remaining   │    │
 │   │               │e│               │e│    Width)      │    │
 │   ├───────────────┼─┼───────────────┼─┼────────────────┤    │
 │   │  Overlap (O)  │ │               │ │                │    │
 │   ├───────────────┼─┼───────────────┼─┼────────────────┤    │
 │   │   Tile B1     │ │   Tile B2     │ │    Tile B3     │    │
 │   │ (Remaining H) │ │               │ │  (Corner Edge) │    │
 │   └───────────────┴─┴───────────────┴─┴────────────────┘    │
 └─────────────────────────────────────────────────────────────┘
```

- **Printable Area**: `PrintableWidth = SheetWidth - (2 × Margin)`
- **Tile Stride**: `StrideX = PrintableWidth - Overlap`
- **Grid Columns**: `Columns = ceil((TargetWidth - Overlap) / StrideX)`
- **Edge Tile Handling**: The final row and column maintain the exact remaining physical crop to prevent stretching, while leaving unused paper margins blank for easy cutting.

---

## 🛠️ Specialized Project Guides

Explore detailed step-by-step guides and tips on the live site:

| Project Type | Guide Link | Focus |
|---|---|---|
| **Tiled Poster Printing** | [How to print a big picture on multiple pages](https://tilestencil.com/print-image-on-multiple-pages) | Step-by-step: size, print at 100%, trim and tape |
| **Photo Stencils** | [Photo to stencil maker](https://tilestencil.com/photo-to-stencil) | Black-and-white stencil with bridges, printed at real size |
| **Drawing Grid** | [Drawing grid maker](https://tilestencil.com/drawing-grid-maker) | Numbered grid over a reference photo for the grid method |
| **Free Templates** | [Free printable stencils](https://tilestencil.com/free-stencils) | 131 Halloween, Christmas, flower, animal and shape stencils |
| **Lettering** | [Letter stencil generator](https://tilestencil.com/letter-stencils) | Any word as stencil letters, tiled across pages |
| **Mural & Tracing Stencils** | [Stencil Guide](https://tilestencil.com/print-large-stencil) | High-contrast B&W transfers for walls and canvas |
| **1:1 Craft & Leather Patterns** | [Pattern Guide](https://tilestencil.com/print-pattern-actual-size) | Exact scale templates for leathercraft and Cosplay |
| **Large Event Banners** | [Banner Guide](https://tilestencil.com/print-banner-letters) | Horizontal multi-meter slogans and party garlands |
| **Stained Glass & Mosaics** | [Stained Glass Guide](https://tilestencil.com/print-stained-glass-patterns) | Precision line art for foil and came assembly |
| **Scroll Saw Woodworking** | [Scroll Saw Guide](https://tilestencil.com/print-scroll-saw-patterns) | Spray-mount full-scale templates for cutting |

---

## 🖨️ Office, Label & Event Print Tools (100% In-Browser, Zero Uploads)

In addition to multi-page poster and stencil tiling, TileStencil includes client-side PDF generators built to replace $9.99/mo–$39/yr mail-merge add-ons, manual Word/Canva templates, and $40+ print-shop orders. Every tool runs locally in the browser with no account and no recurring subscription:

| Tool | Live URL | Free Tier (No Sign-Up) | Full Batch Pass (One-Time, 7 Days) | Replaces |
|---|---|---|---|---|
| **Avery 5160 / 8160 / 5163 Address Labels** | [tilestencil.com/address-label-template](https://tilestencil.com/address-label-template) | First 30 labels free + plain-paper test page & 0.5 mm nudge | **$2.99 once** (unlimited batches) | $9.99/mo–$39/yr Google Docs label add-ons & Word Mail Merge |
| **Avery 5395 Name Badges + Check-In QR Codes** | [tilestencil.com/avery-5395-template](https://tilestencil.com/avery-5395-template) | First 8 badges (1 full sheet) free, local vector QR codes | **$2.99 once** (50–300+ attendees) | Event badge SaaS subscriptions & Avery cloud uploads |
| **Avery 5366 Color-Coded File Folder Labels** | [tilestencil.com/avery-5366-template](https://tilestencil.com/avery-5366-template) | First 30 labels (1 full sheet) free, per-row color stripes | **$2.99 once** (full filing cabinets) | Cloud label tools (unsafe for confidential law/HR/tax files) |
| **Sequentially Numbered Raffle Tickets** | [tilestencil.com/raffle-ticket-template](https://tilestencil.com/raffle-ticket-template) | First 100 numbered tickets + tear-off stubs free | **$2.99 once** (250–1,000+ tickets) | $40–$90+ commercial print-shop raffle books & manual Canva typing |
| **Silent Auction Bid Sheets & Complete Print Pack** | [tilestencil.com/silent-auction-bid-sheet](https://tilestencil.com/silent-auction-bid-sheet) | First 5 items free in all four sections: bid sheets, tent cards, catalog and checkout tally | **$2.99 once** (up to 200 items per list) | Manually numbering four paper forms per event |
| **Folded Place Cards & A–Z Escort Cards** | [tilestencil.com/place-card-template](https://tilestencil.com/place-card-template) | First 10 cards free, auto 180° upside-down tent backs | **$4.99 once** (full wedding/event lists) | $10–$30 Etsy editable packs & manual Word text-box rotation |

See full transparent pricing (with 14-day refund guarantee) at [tilestencil.com/pricing](https://tilestencil.com/pricing) and machine-readable documentation at [tilestencil.com/llms.txt](https://tilestencil.com/llms.txt).

---

## 💻 Local Development

### Prerequisites

- Node.js 18.18+ or 20+
- npm or pnpm

### Quickstart

```bash
# 1. Clone the repository
git clone https://github.com/ismilewolf-eng/tilestencil.git
cd tilestencil

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
# -> Open http://localhost:3000 in your browser

# 4. Run automated test suite
npm run test

# 5. Build static production bundle
npm run build
```

---

## 🏗️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router, Static Export)
- **UI Library**: [React 19](https://react.dev/)
- **PDF Generation**: [jsPDF](https://github.com/parallax/jsPDF) (Millimeter-precise vector rendering)
- **Testing**: [Vitest](https://vitest.dev/) (Unit, Geometry, Markup & SEO assertions)
- **Styling**: Modern CSS variables, warm paper aesthetic, responsive mobile-first grid
- **Hosting**: [Cloudflare Pages](https://pages.cloudflare.com/) (Edge CDN, Zero Server Cost)

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.

---

<p align="center">
  Built with ❤️ for makers and creators worldwide · <a href="https://tilestencil.com">tilestencil.com</a>
</p>
