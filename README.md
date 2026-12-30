# Qalam (قلم) — Offline Arabic & English Word Processor

An offline-first word processor built with **React, Vite, TypeScript, and Tailwind CSS**, wrapped with **Capacitor** for Android so you can compile `app-debug.apk` directly on GitHub Actions without needing Android Studio on a desktop PC.

## Key Features

- **Full Bilingual Support**: Complete Arabic (**RTL**) and English (**LTR**) interface switching, independent document reading direction, and per-paragraph RTL/LTR control.
- **Offline Document Library**: Create, rename, duplicate, search, sort, delete, and back up/restore documents as JSON using browser/WebView `localStorage`.
- **Word-Style Tabbed Toolbar**:
  - **Home**: Undo/redo, expanded offline Arabic & calligraphy font library plus classic Word-compatible font slots, custom `.ttf`/`.otf`/`.woff2` font import (saved offline in IndexedDB), font size, bold/italic/underline/strikethrough, superscript/subscript, change case, format painter, text & highlight colors, headings, quote block, bullet/numbered lists, alignment, indent/outdent, paragraph spacing/borders/shading, paragraph direction, clear formatting, and Find & Replace.
  - **Insert**: Interactive table builder (with contextual add/delete row & column bar), offline Base64 image upload and URL insert with **8-handle direct touch resize**, **crop/wrap/border controls**, and **1-finger Free/Floating drag-to-move** anywhere on the page with center/margin snap guides (persisted in JSON backups & HTML/Print exports), page breaks, horizontal dividers, callout boxes, links, localized date/time stamps, and Arabic Tashkeel (diacritics) picker.
  - **Layout**: A4 / Letter size, Portrait / Landscape orientation, margin presets, full 4-side **Page Borders** (style, width, color, padding), line spacing, persisted zoom presets (100% default on mobile), paper tone toggle, editable header & footer with `{page}` and `{date}` tokens, and A4 Print Preview mode.
- **Offline Fonts & Compatibility Note**: Bundles 11 open-source Arabic, editorial, and calligraphy fonts locally via `@fontsource` (`Noto Sans Arabic`, `Noto Naskh Arabic`, `Cairo`, `Tajawal`, `Amiri`, `IBM Plex Sans Arabic`, `Lateef`, `Markazi Text`, `Aref Ruqaa`, `Reem Kufi`, `Scheherazade New`) so the Android APK renders crisp typography with zero internet access. Proprietary Microsoft fonts (`Calibri`, `Arial`, `Times New Roman`, `Georgia`, `Tahoma`, `Verdana`, `Courier New`, `Cambria`, `Consolas`, `Trebuchet MS`, `Garamond`) are mapped to compatible open-source equivalents unless you import your own licensed `.ttf`/`.otf`/`.woff2` files via the font picker.
- **Exports**: Standalone `.html`, Microsoft Word-compatible `.doc`, UTF-8 BOM `.txt`, A4 PDF/Print (`window.print()`), and full library `.json` backup.
- **Auto-Save & Themes**: Debounced auto-save to local storage plus synced Light / Dark mode.
- **Optional Writing Assistant**: Server-side Gemini endpoint (`/api/ai/assist`) for proofreading, formal rewrite, summarization, EN↔AR translation, Arabic Tashkeel, and expansion when connected. Offline editing works completely without it.

## Project Structure

```text
├── .github/workflows/build-apk.yml   # Builds app-debug.apk in GitHub Actions
├── android-template/                 # Android manifest, strings, styles, network config
├── scripts/
│   ├── setup-android.mjs             # Applies Android template overrides after cap add
│   └── setup-android.sh              # Convenience shell script for local builds
├── capacitor.config.ts               # Capacitor Android configuration
├── server.ts                         # Express server + Vite dev middleware + /api/ai/assist
├── index.html                        # Web entry point & metadata
├── package.json                      # Dependencies & Capacitor scripts
└── src/
    ├── App.tsx                       # Root state, navigation, theme, i18n, auto-save
    ├── index.css                     # Tailwind v4, bundled @fontsource fonts, aliases, A4 print & editor styles
    ├── types.ts                      # Document, font library & editor types
    ├── data/
    │   ├── i18n.ts                   # Complete EN/AR UI strings
    │   └── templates.ts              # Bilingual templates & seeded starter documents
    ├── utils/
    │   ├── customFonts.ts            # IndexedDB + FontFace offline importer (.ttf/.otf/.woff2)
    │   ├── storage.ts                # localStorage CRUD, zoom persistence, backup export/import
    │   ├── export.ts                 # HTML, DOC, TXT, and Print/PDF exporters
    │   └── text.ts                   # Word count, reading time, relative timestamps
    └── components/
        ├── HomeScreen.tsx            # Document library, search, templates, actions
        ├── EditorScreen.tsx          # Editor shell, header bar, status bar, print preview
        ├── EditorToolbar.tsx         # Tabbed Home / Insert / Layout ribbon & grouped font picker
        ├── DocumentCanvas.tsx        # A4 contentEditable canvas, 8-handle resize & free drag-to-move
        ├── AiAssistantPanel.tsx      # Optional Gemini writing assistant drawer
        ├── ExportDialog.tsx          # Export modal (HTML / DOC / TXT / PDF-Print)
        └── ConfirmDialog.tsx         # Custom rename/delete/input modals (no window.alert)
```

## Build the Android APK via GitHub Actions (No PC Needed)

1. Create a new repository on GitHub and push all files from this project.
2. Open the **Actions** tab in your repository on GitHub.
3. Select **Build Android APK** and click **Run workflow** (it also runs automatically on every push to `main`).
4. Wait ~3–6 minutes for the workflow to finish.
5. Under **Artifacts**, download **`qalam-app-debug-apk`**, unzip it, and install `app-debug.apk` on your Android device.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional Gemini Assistant

Copy `.env.example` to `.env` and set `GEMINI_API_KEY` on your server host (never commit `.env` or embed keys in client-side APK builds). If you package only the static `dist/` folder into an offline Android APK, all document editing, storage, templates, and exports continue to work offline.

### Local Capacitor Android Build (if you have Android Studio)

```bash
npm run cap:add:android
npm run cap:sync
npm run cap:build:apk
```

The generated APK will be at `android/app/build/outputs/apk/debug/app-debug.apk`.
