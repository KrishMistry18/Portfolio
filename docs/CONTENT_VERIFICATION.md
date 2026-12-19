# Content Verification & Reconciliation Report (P1 Final Closure)

- **Canonical Dataset:** `data/profile.json`
- **Validated By:** `v2/src/schemas/profileSchema.ts` + `v2/tests/profile.test.mjs` + `v2/tests/schema.test.mjs`
- **Branch:** `feat/portfolio-v2`

---

## 1. Reconciled Canonical Corrections Applied in `data/profile.json`

| Field / Entity | Prior / Legacy Variance | Canonical Value in `data/profile.json` |
|---|---|---|
| Professional Title | `"Full Stack Developer & AI Builder"` (`krish-knowledge.json`) / `"Full Stack Developer"` (`index.html`) | `"AI/ML Developer & Full-Stack Engineer"` |
| Education | `"2023 - 2027"`, `"9.2 CGPA"` | `"St. Francis Institute of Technology"`, `"B.E. Information Technology"`, `2023`–`2027`, `9.2 / 10` CGPA |
| Canonical LinkedIn URL | `https://www.linkedin.com/in/krish-mistry/` (`profile.json`, `krish-knowledge.json`) vs `https://linkedin.com/in/krishmistry18` (`index.html`) | `"https://linkedin.com/in/krishmistry18"` (owner-confirmed canonical URL) |
| Cipher Monks Start Date | `"June 2026 – Present"` (`index.html#L3596,L3603`, initial `profile.json`) | `"2025-06"` (`end: null`, `status: "active"` — owner-confirmed June 2025) |
| Internship vs Training Distinction | All 4 entries grouped flat under `experience` | Added `programType`: `"internship"` (`OVA × ORELSE`, `FlyRank ML`, `InAmigos Foundation`) vs `"training"` (`FlyRank AI Fluency`) |
| OVA × ORELSE | `"Software Engineering Intern"` without dates (`krish-knowledge.json`) | `"AI/ML Developer Intern"`, `"internship"`, `2026-07-20` to `2026-10-19`, `"completed"` |
| FlyRank Machine Learning | Dates omitted (`krish-knowledge.json`) | `"Machine Learning Intern"`, `"internship"`, `2026-07-01` to `2026-09-03`, `"completed"` |
| FlyRank AI Fluency | Dates omitted (`krish-knowledge.json`) | `"AI Fluency"`, `"training"`, `2026-07-01` to `2026-09-13`, `"completed"` |
| InAmigos Foundation | `"June – July 2026"` (`index.html`) | `"Web Development Intern"`, `"internship"`, `2026-06-03` to `2026-06-18`, `"completed"` |
| Google Student Ambassador | `"May 2026 – November 2026"` (`index.html`) | `leadership`: `"Google Student Ambassador"`, `2026-05` to `2026-12`, `"completed"` |
| `NIGHTWATCH` | Previously withheld pending owner review | Added as `completed` (`2026-12`), sanitized architectural summary (see §2) |
| `ImpactGlobe` | Swapped with `HemiSphere` (`Flutter`/`MobileNetV3`) in `data/krish-knowledge.json` | `"Real-time geopolitical and financial intelligence dashboard with a 3D globe."` |
| `HemiSphere` | Missing in `data/krish-knowledge.json` | `"Community safety and incident reporting mobile application."` (`Flutter`, `TensorFlow`, `MobileNetV3`, `Firebase`, `Python`) |
| `Symphonix` | Not yet in `index.html` or `data/krish-knowledge.json` | `"Intelligent GPU inference scheduling and governance stack."`, `status: "in-development"` |
| Public Résumé Path | Original `Krish_Mistry_Resume.pdf` exposed personal phone number | `"assets/docs/Krish_Mistry_Resume_Public.pdf"` (permanently redacted public copy) |

---

## 2. NIGHTWATCH Verification & Confidentiality Review

- **Repository Verified:** `https://github.com/KrishMistry18/DigiPlus` (`HTTP 200`, `private: False`, `pushed_at: 2026-12-14T08:44:39Z`).
- **Stack Verified in `frontend/package.json`, `backend/`, `Dockerfile`:** `Python`, `FastAPI`, `React`, `TypeScript`, `SQLite`, `Tailwind CSS`, `Recharts`, `Docker`.
- **Benchmarks & Milestones Verified Against Repo (`README.md` & `docs/FINAL_COMPLIANCE_AUDIT.md`, dated `2026-12-14`):**
  - `~273k` cleaned KPI records (`273,094` clean rows in WAL-mode SQLite): **Verified** in `FINAL_COMPLIANCE_AUDIT.md`.
  - Single-worker ingestion benchmark `> 44,000 rows/s`: **Verified** (`4.761s` / `58,514.3 rows/s` in Phase 8 CLI benchmark on an isolated temporary DB; earlier Phase 1 benchmark recorded `39,044.0 rows/s` and doc-gen recorded `30,590.9 rows/s`).
  - `14` REST API endpoints (`backend/routes.py`): **Verified** (`14/14` documented and `/openapi.json` live).
  - `12/12` independent verification checks (`scripts/verify_independent.py`): **Verified**.
  - Automated tests: `FINAL_COMPLIANCE_AUDIT.md` and `README.md` document **`25` passed pytest tests** (rather than `27`). Because `27` could not be independently confirmed in the audited docs, `27` is **excluded** from `data/profile.json`.
- **Live Render Deployment Check (`https://nightwatch-5cpu.onrender.com/`):**
  - Frontend HTML (`HTTP 200`) and FastAPI OpenAPI (`/docs`, `/openapi.json`, `HTTP 200`) are reachable.
  - `/api/health` returned `HTTP 200` with `{"status":"degraded","database_available":false,"db_path":"/tmp/night_shift.db","clean_readings":0}` — meaning the hosted backend is currently in a **degraded** state without a populated database. Therefore, `data/profile.json` links the URL without claiming live operational telemetry.
- **Confidentiality / Assessment Exposure Flag:**
  - `KrishMistry18/DigiPlus` `README.md` currently begins with an assessment submission receipt token and publishes assessment-specific answers (`a1..a7`), requirement labels (`R1`–`R7`), and cell IDs. All assessment receipts, answers, and site/cell identifiers are **strictly excluded** from `data/profile.json` and `v2/`. **Owner action recommended:** sanitize or privatize `KrishMistry18/DigiPlus` if assessment terms restrict public distribution.

---

## 3. Remaining Discrepancies & Cleanup Items

1. **Unverified FlyRank Claims Removed from V2 (`profile.json`):**
   - `scripts/evaluation_results.json#L41` (`"Precision@500 to 74.6% vs 74.0% baseline"`): excluded from P1 onward.
   - `~79M rows` / `DuckDB` / `Hugging Face datasets` in FlyRank (`krish-knowledge.json#L33`): **removed** from V2 `about`, `experience`, `skills`, `journey`, SEO metadata, and assistant context in P5 because no completion certificate, recommendation letter, or `Krish_Mistry_Resume_Public.pdf` entry supports those figures or technologies. (Independently verified `Hugging Face Spaces` usage in `CrowdPulse` remains untouched.)
2. **Verified FlyRank Combined & Track-Attributed Records (P5):**
   - Combined FlyRank program (`2026-07-01` – `2026-09-13`, `recommendation-letter.pdf`, kept private): **`36` practical assignments**, **`183+` documented hours**, and **CEO-issued recommendation** — presented once in `experiencePrograms` without double-counting across tracks.
   - **ML Intern track** (`2026-07-01` – `2026-09-03`): accepted `"Google Search Ranking & Discoverability Capstone"`, Python, Jupyter, Refresh / Content Opportunity Scoring.
   - **AI Fluency track** (`2026-07-01` – `2026-09-13`, classified `training`, NOT `internship`): **`6` verified Anthropic Academy courses** documented in the program record (distinct from the broader `13` Anthropic/Claude standalone certificates catalogued for **P6**).
3. **Skill Evidence Verification (P5):**
   - `Dart` **verified** via public `KrishMistry18/Hemisphere` `pubspec.yaml` (`sdk: '>=3.11.1 <4.0.0'`) and `lib/main.dart` (`HTTP 200`, `1,591 B`).
   - Legacy-only / unbacked claims (`Angular`, `Angular.js`, `AWS`, `Spring Boot`) withheld from V2 public presentation pending verifiable project/repo proof.
4. **Legacy `data/krish-knowledge.json` Drift:** Retains legacy swapped `ImpactGlobe`/`HemiSphere`, `~79M rows`, and `"krish-mistry"` LinkedIn slug so root `scripts/test_agent.py` stays intact until P7/P11 cutover. In `v2/`, `v2/src/features/assistant/knowledgeAdapter.ts` and `v2/src/hooks/useDocumentMetadata.ts` derive strictly from validated `data/profile.json`.
5. **App Count Calculation:** `index.html` hardcodes `8 production apps`, whereas `data/profile.json` tracks `11` completed projects and `1` `in-development` (`Symphonix`). V2 calculates counts dynamically.
6. **Approved Public Résumé InAmigos Date Discrepancy (Tracked for P8):** `v2/public/assets/docs/Krish_Mistry_Resume_Public.pdf` lists InAmigos Foundation as `Jun 2026 – Jul 2026`, whereas the reconciled canonical dates are `2026-06-03` – `2026-06-18` (`3–18 June 2026`). Per P5 scope, the approved public résumé PDF is left untouched during P5 and flagged for resolution in **P8** after owner review.
7. **External Service Failures Investigated:**
   - `github-readme-activity-graph.vercel.app`: **HTTP 402** (`Payment required / DEPLOYMENT_DISABLED`).
   - `cdnjs.cloudflare.com/ajax/libs/lenis/1.1.13/lenis.min.js`: **HTTP 404** (`text/plain` body blocked by Chrome `ERR_BLOCKED_BY_ORB`).
   - `api.visitorbadge.io`: Intermittent **HTTP 400** in automated browser runs (returned `200` `image/svg+xml` on standalone probe).
   - **P2 Plan:** Replace external graph image with GitHub API data + fallback UI; bundle audited `lenis` npm package (or use CSS smooth scroll) with reduced-motion guard; replace/gracefully hide unstable visitor badge.
