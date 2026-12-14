<div align="center">

# CultureLens
### *A Cultural Field Journal & Living Atlas of India*

[![React](https://img.shields.io/badge/React-18.3-24382F?style=flat-square&logo=react&logoColor=F7F2E8)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-24382F?style=flat-square&logo=typescript&logoColor=F7F2E8)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.3-A84A32?style=flat-square&logo=vite&logoColor=F7F2E8)](https://vitejs.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20pgvector-24382F?style=flat-square&logo=supabase&logoColor=F7F2E8)](https://supabase.com/)
[![Vitest](https://img.shields.io/badge/Tests-29%20Passing-C4923E?style=flat-square&logo=vitest&logoColor=2A231D)](#testing--evaluation)

> **CultureLens is a digital gateway to India’s living heritage — connecting travelers, students, researchers, and local communities with lesser-known regional festivals, sacred groves, folk art forms, and oral histories through interactive cartography, astronomical Panchang date prediction, Indian-language AI, and community preservation.**

</div>

---

## Table of Contents
1. [About the Project](#about-the-project)
2. [How CultureLens Works](#how-culturelens-works)
3. [Detailed Feature Overview](#detailed-feature-overview)
4. [Algorithms & Engineering Architecture](#algorithms--engineering-architecture)
5. [Design Identity](#design-identity)
6. [Tech Stack & Project Structure](#tech-stack--project-structure)
7. [Getting Started](#getting-started)
8. [Testing & Evaluation](#testing--evaluation)
9. [Deployment & Security](#deployment--security)

---

## About the Project

### The Problem It Solves
India is home to thousands of hyper-local regional festivals, sacred-grove rituals, pastoral fairs, folk dances, and oral traditions that rarely appear on mainstream travel websites. Much of this cultural knowledge is scattered across regional dialects, undocumented in structured digital archives, or at risk of disappearing as oral transmission declines.

### The CultureLens Solution
Unlike generic tourism directories that only list sightseeing spots, **CultureLens** explains *why* a tradition matters, *how* it is practiced, *when* it falls across lunar and solar calendars, and *what* visitors should know before participating — combining:
- **Interactive Geospatial Discovery** across India’s cultural corridors
- **Astronomical Panchang & Multi-Year Festival Date Prediction**
- **Indian-Language NLP, Speech-to-Text, Translation & Audio Narration**
- **Grounded Retrieval-Augmented Generation (RAG)** with strict source citations
- **Community-Led Preservation & Evidence-Aware Authentication**

### Who It Is Built For
- **Travelers & Cultural Explorers** seeking authentic, respectful local experiences beyond mainstream tourist circuits.
- **Local Communities & Tradition Holders** preserving oral histories, village rituals, photographs, and regional dialects for future generations.
- **Researchers, Historians & Students** studying Indian folklore, lunisolar calendars, and regional heritage.
- **Artists & Cultural Institutions** documenting endangered folk performances and craft traditions.

---

## How CultureLens Works

1. **Discover** — Explore curated field dispatches, search in English or Indic scripts (`बिहू`, `दुर्गा पूजा`, `Theyyam`), locate nearby traditions on the Heritage Atlas, or flip through the 12-month Ritu & Panchang Desk Almanac.
2. **Experience** — Listen to local voice narrations, learn authentic regional greetings with phonetic pronunciation, read visitor etiquette guidelines, and ask the source-grounded Cultural Field Guide in 10 Indian languages.
3. **Preserve** — Record regional-language audio stories, upload festival photographs, archive written chronicles, and participate in transparent community verification.

---

## Detailed Feature Overview

### 1. Editorial Field Diary (`Diary`)
- **Archival Field Spread**: Cotton-paper journal layout featuring a rotating **Archival Field Plate** showcase, omni-search supporting Indic scripts and transliterations, and regional telemetry.
- **Regional Field Notebooks**: 4-column regional entry grid filterable by zone (`Northeast`, `North`, `West`, `South`, `Central`, `East`) with one-click **Audio Note** playback, **Guide** Q&A, **Map** jump, and full **Living Story** modal.
- **Inline Seasonal Almanac**: Quick month-by-month festival theme preview synced to the current system year and month, with instant year switching (`2025–2030`) and theme filters (`Harvest`, `Nature`, `Folk Dance`, `Temple`, `Craft Fairs`).

### 2. Interactive Heritage Atlas (`Atlas`)
- **4 Watermark-Free Cartographic Styles**:
  - *Heritage Atlas* (`Esri World_Topo_Map` warm sepia editorial styling)
  - *Parchment* (`OpenStreetMap` archival paper tone)
  - *Terrain* (`Esri NatGeo_World_Map`)
  - *Satellite* (`Esri World_Imagery`)
- **Focused Split-Workspace Sidebar**: Clicking any SVG teardrop pin or selecting a location from search smoothly minimizes the map side-by-side next to a dockable (`Dock Left` / `Dock Right`) location detail panel featuring community ratings, Base32 Geohash, regional phrases, audio narration, Google Maps directions, and the 3 nearest cultural sites.
- **Geospatial Proximity Engine**: Supports browser GPS (`Near Me`), reference hub selection (`Jaipur`, `New Delhi`, `Guwahati`, `Mumbai`, `Kochi`, `Bhopal`), great-circle **Haversine** distance computation, radius filtering (`250 km` / `500 km` / `800 km`), and geofence corridor alerts.

### 3. Astronomical Cultural Calendar & Date Predictor (`Calendar`)
- **Realistic 3D Flipping Spiral Desk Almanac**: Twin-wire brass spiral rings, 12 seasonal *Ritu* & Hindu lunar *Masa* visual palettes, custom SVG cultural motifs per month, and uniform 6×7 (42-cell) sheets across all months and years.
- **Real-Date Clock & Daily Panchang**: Automatically opens to today’s month and year, highlights **TODAY** on the grid, and displays the current astronomical **Tithi**, **Paksha**, and **Moon Illumination %**.
- **Multi-Year Astronomical Date Prediction Engine** (`src/utils/calendarEngine.ts`):
  - Computes exact Gregorian calendar geometry (including leap years such as Feb 2028 = 29 days) and monthly **Purnima (Full Moon)** & **Amavasya (New Moon)** dates via Meeus solar/lunar ecliptic longitudes and Lahiri Ayanamsa.
  - Handles **Sankranti-anchored Amanta lunar months** with automatic **Adhika Masa** (intercalary leap month) detection for Hindu & Buddhist lunisolar festivals (`Durga Puja`, `Ganesh Chaturthi`, `Rath Yatra`, `Chhath Puja`, `Pushkar Camel Fair`, `Sonepur Mela`, `Hola Mohalla`, `Mewar Festival`, `Hemis`, `Losar`).
  - Computes **Malayalam Nakshatra** dates (`Onam` / Thiruvonam in Chingam), **Gregorian Easter Computus** (`Goa Carnival / Intruz`), and fixed solar/regional schedules (`Pongal`, `Bihu`, `Baisakhi`, `Hornbill`, `Konark`, `Khajuraho`, `Ziro`, `Wangala`).
  - Shows a clickable **3-Year Predicted Upcoming Dates** outlook, transparent `Verified` vs. `Predicted` badges, **Add to Google Calendar** deep links, and RFC 5545 **`.ics`** downloads (single festival or entire month).

### 4. Contributor Studio, Local Archives & Community Profiles (`Contribute`)
- **Multimodal Contribution Studio (`Add Contribution`)**:
  - **Voice Story**: Browser `MediaRecorder` microphone capture + persistent local Recording Database + **Sarvam Saaras v4** (`saaras:v4`) speech-to-text transcription (`<=30s` sync REST / `>30s` async Batch API) with editable transcripts before submission.
  - **Photograph**: Multi-photo upload with automatic canvas compression, custom captions, and a persistent User Photograph Archive attached directly to contributions.
  - **Written Chronicle**: Searchable local Written Chronicles database (`Load into Editor` & `Save Draft`) with instant IndicNLP Language ID and LibIndic Soundex key preview.
- **Contributors Directory (`Contributors`)**: Instagram-style custodian profile views showing bio, field check-in, `Followers` / `Following` / `Media` / `Field Days` stats, recorded stories, and field logs.
- **Evidence-Aware Public Verification (`VerificationDashboard`)**: Community voting & vouching threads paired with contributor consent checks, source citation tracking, and trigram + phonetic duplicate detection.

### 5. Full-Site Indian Language Translation (10 Languages) & Indic NLP
- **Whole-Site Multilingual Switcher**: Switch the entire interface across **all tabs** (`Diary`, `Atlas`, `Calendar`, `Contribute`, `Festival Detail`, `Sign In`, `Field Guide`) instantaneously between **English**, **हिन्दी (Hindi)**, **বাংলা (Bengali)**, **தமிழ் (Tamil)**, **తెలుగు (Telugu)**, **मराठी (Marathi)**, **ગુજરાતી (Gujarati)**, **ಕನ್ನಡ (Kannada)**, **മലയാളം (Malayalam)**, and **ਪੰਜਾਬੀ (Punjabi)**.
- **Pure-TypeScript Indian NLP Modules** (`src/services/ai/indicNlp/`):
  - **LibIndic Soundex** (`indicSoundex.ts`): Cross-script phonetic matching across Indic Unicode scripts and Latin spellings (e.g., `बोहग बिहु` ↔ `Bohag Bihu`, `Vaisakhi` ↔ `Baisakhi`).
  - **IndicNLP & iNLTK-Inspired Processor** (`indicNlpProcessor.ts`): Unicode NFC normalization, danda (`।` / `॥`) sentence splitting, Indic tokenization, romanization, and Hinglish/Tanglish/Manglish code-mixed language detection.

### 6. Grounded Cultural Field Guide & Story Narration (`RealtimeCulturalAgent` & `FestivalDetail`)
- **Retrieval-Augmented Generation (RAG)**: Hybrid BM25 + `pgvector` semantic retrieval (`Reciprocal Rank Fusion`), strict `[CL-id]` citation validation, and explicit `evidence_status` (`evidence_sufficient`, `partial_evidence`, `conflicting_sources`, `insufficient_evidence`).
- **Voice & Translation**: **Sarvam Bulbul v4 Flash** (`bulbul:v4-flash`) text-to-speech narration with Web Speech API fallback, and **Sarvam Translate (`sarvam-translate:v1`)** with cultural glossary preservation so regional terms are never distorted.

### 7. Account Sign-In (`AuthModal`)
- Supports **Google Sign-In** (`signInWithPopup`) and **Phone SMS OTP** (`RecaptchaVerifier` + `signInWithPhoneNumber`) via Firebase Authentication, with server-side ID token verification (`api/auth/login.ts`) and Supabase `community_profiles` synchronization.

---

## Algorithms & Engineering Architecture

| System | Algorithms & Techniques | Module |
|---|---|---|
| **Geospatial Discovery** | Haversine great-circle distance, Base32 Geohash spatial bucketing, radius filtering, geofencing | `src/utils/algorithms.ts` |
| **Cultural Knowledge Graph** | Breadth-First Search (BFS) across shared region, category, and ritual connections | `src/utils/algorithms.ts` |
| **Astronomical Calendar** | Meeus solar/lunar ecliptic longitude, Lahiri Ayanamsa, Sankranti Amanta lunar months, Adhika Masa detection, Nakshatra solver, Easter Computus, RFC 5545 `.ics` | `src/utils/calendarEngine.ts` |
| **Hybrid Search & Ranking** | Field-weighted BM25 + semantic embeddings (`BAAI/bge-m3` / `1024-d`) + Reciprocal Rank Fusion + cultural synonym expansion | `src/services/ai/retrieval/` |
| **Indian Language NLP** | LibIndic Soundex phonetic hashing, IndicNLP normalization/tokenization/romanization, code-mixed LID | `src/services/ai/indicNlp/` |
| **Verification & Trust** | Trigram + Soundex duplicate detection, weighted evidence scoring, community quorum & consent guardrails | `src/utils/algorithms.ts`, `VerificationDashboard.tsx` |
| **Speech & Translation** | Sarvam `saaras:v4` ASR, `sarvam-translate:v1`, `bulbul:v4-flash` TTS via server-side Supabase Edge Functions | `supabase/functions/`, `src/services/ai/` |

---

## Design Identity

- **Palette**: Ivory Paper `#F6F1E7` · Archival Page `#FBF8F2` · Sandstone `#EFE7D8` · Forest Green `#24382F` · Terracotta `#A84A32` · Harvest Gold `#C4923E` · Midnight Indigo `#23293A`
- **Typography**: `PeanutButter2` display headings · `MilkyMatcha` handwritten margin script · `Cormorant Garamond` wordmark · `Playfair Display` editorial titles · `Lora` body text · `Space Mono` archival metadata

---

## Tech Stack & Project Structure

```text
cultureLens/
├── api/auth/login.ts              # Serverless Firebase ID token verification -> Supabase profile sync
├── docs/                          # AI_UPGRADE_AUDIT.md, AI_ARCHITECTURE.md, DATABASE_SCHEMA.md,
│                                  # API_DOCUMENTATION.md, SECURITY.md, EVALUATION_METHODOLOGY.md
├── public/                        # avatars/, fonts/ (PeanutButter2, MilkyMatcha), stickers/
├── research/evaluation/           # Cultural IR query benchmark & ASR WER/CER evaluation utilities
├── supabase/
│   ├── functions/                 # cultural-narrator, transcribe-audio, translate-content,
│   │                              # semantic-search, index-cultural-content, synthesize-speech
│   ├── migrations/                # Versioned PostgreSQL schema, pgvector RPC & RLS policies
│   └── tests/                     # SQL RLS & trigger verification tests
└── src/
    ├── components/                # Hero, MapDiscovery, CalendarView, ContributorUpload, FestivalDetail,
    │                              # VerificationDashboard, RealtimeCulturalAgent, AuthModal, Navigation
    ├── context/                   # LanguageContext.tsx & siteTranslations.ts (10 languages)
    ├── data/                      # mockData.ts (25 verified Indian cultural traditions & submissions)
    ├── hooks/                     # useCulturalSearch.ts, useTranscription.ts, useTranslation.ts
    ├── lib/                       # firebase.ts
    ├── services/
    │   ├── ai/                    # indicNlp/, retrieval/, transcription/, translation/, __tests__/
    │   └── authService.ts         # Firebase Google & Phone OTP auth client
    ├── styles/                    # atlas.css, globals.css
    ├── types/                     # index.ts, ai.ts
    └── utils/                     # calendarEngine.ts, algorithms.ts, mediaArchiveDB.ts, sarvamVoice.ts
```

---

## Getting Started

### Prerequisites
- **Node.js 18+** and **npm**

### 1. Clone & Run Locally
```bash
git clone https://github.com/sumedha0915/cultureLens.git
cd cultureLens
npm install
npm run dev
```
Open **[http://localhost:3000/](http://localhost:3000/)** in your browser.

### 2. Environment Variables (Public Client Config Only)
Copy `.env.example` to `.env` and populate only **public/publishable** keys (all AI API keys remain server-side in Supabase Edge Functions):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-supabase-publishable-key>

# Optional: Firebase Web App config for Google & Phone OTP sign-in
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

---

## Testing & Evaluation

Run the full automated Vitest suite (**5 test suites, 29 passing tests** covering Astronomical Calendar Prediction, Indian NLP / LibIndic Soundex, Hybrid RAG & Citation Validation, IR/ASR Evaluation Harness, and Firebase Auth):

```bash
npx vitest run
```

Build the production bundle:

```bash
npm run build
```

---

## Deployment & Security

### Supabase Edge Functions & Database
```bash
supabase link --project-ref <PROJECT_REF>
supabase db push
supabase secrets set SARVAM_API_KEY=... GEMINI_API_KEY=... EMBEDDING_PROVIDER_API_KEY=...
supabase functions deploy cultural-narrator transcribe-audio translate-content semantic-search index-cultural-content synthesize-speech
```

### Vercel Deployment
1. Import `sumedha0915/cultureLens` into Vercel (`vercel.json` runs `npm run build` → `build/` and serves `api/auth/login.ts` at `/api/auth/login`).
2. Configure public `VITE_*` variables and server-side secrets (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`) in Vercel Project Settings.
3. In **Firebase Console → Authentication → Settings → Authorized domains**, add `localhost` and your `<your-app>.vercel.app` domain.

### Security Principles
- **Zero browser AI secrets**: Sarvam AI, Gemini, and embedding keys never ship in client bundles or `localStorage`.
- **Row Level Security**: Public reads are restricted to published records; contributors cannot self-approve submissions or modify audit fields.
- **Grounded Cultural Integrity**: AI-generated responses cite verified `[CL-id]` records and never invent historical claims or present confidence scores as proof of cultural authenticity.
