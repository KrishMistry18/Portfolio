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

1. **Unverified Metric Withheld:** `scripts/evaluation_results.json#L41` cites `"Precision@500 to 74.6% vs 74.0% baseline"` for FlyRank without supporting evidence in repo code/certs. Excluded from `data/profile.json` and `v2/`.
2. **Legacy `data/krish-knowledge.json` Drift:** Still retains `"ImpactGlobe"` with `HemiSphere`'s description and `"krish-mistry"` LinkedIn slug so root `scripts/test_agent.py` stays intact until P2 cutover. In `v2/`, `v2/src/features/assistant/knowledgeAdapter.ts` and `v2/src/hooks/useDocumentMetadata.ts` derive strictly from `data/profile.json`.
3. **App Count Calculation:** `index.html` hardcodes `8 production apps`, whereas `data/profile.json` tracks `11` completed projects (`NIGHTWATCH`, `ImpactGlobe`, `HemiSphere`, plus 8 shipped apps) and `1` `in-development` (`Symphonix`). V2 calculates counts dynamically via `getCompletedProjectCount()` and `getInDevelopmentProjectCount()`.
4. **Résumé & Certificate Date Variances:** Original `Krish_Mistry_Resume.pdf` lists `OVA` as `Jul 2026 – present` and `GSA` as `May 2026 – Present` (written Oct 2026) and `flyrank-internship-offer-letter.pdf` states end date `September 23, 2026` (vs completion certs `Sept 3` / `Sept 13, 2026`). Canonical dates in `data/profile.json` reflect the completion/owner-confirmed dates.
5. **External Service Failures Investigated:**
   - `github-readme-activity-graph.vercel.app`: **HTTP 402** (`Payment required / DEPLOYMENT_DISABLED`).
   - `cdnjs.cloudflare.com/ajax/libs/lenis/1.1.13/lenis.min.js`: **HTTP 404** (`text/plain` body blocked by Chrome `ERR_BLOCKED_BY_ORB`).
   - `api.visitorbadge.io`: Intermittent **HTTP 400** in automated browser runs (returned `200` `image/svg+xml` on standalone probe).
   - **P2 Plan:** Replace external graph image with GitHub API data + fallback UI; bundle audited `lenis` npm package (or use CSS smooth scroll) with reduced-motion guard; replace/gracefully hide unstable visitor badge.
