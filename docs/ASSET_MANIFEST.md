# Asset Preservation & Document Privacy Manifest (P1 Final Closure)

- **Audit Date:** 2026-12-18
- **Root Original Assets:** Preserved intact under `assets/` and `api/` (96 files total, with `OrElse_Completion_certificate.jpg` relocated to `assets/experience/OrElse_Completion_certificate.jpg` as approved).
- **V2 Public Bundle (`v2/public/assets/`):** Contains **only** privacy-cleared assets:
  - 1 original profile portrait (`My_profile_picture.jpeg` + `.webp`)
  - 10 genuine project screenshots (`assets/projects/*.png` + `.webp`)
  - 5 organization logos (`gsa.jpeg`, `inamigos.png`, `flyrank.png`, `ova.png`, `cipher-monks-logo.png` + `.webp`)
  - 15 clean zero-signature/zero-QR certificate `.webp` previews
  - 1 permanently redacted & metadata-scrubbed public résumé PDF (`v2/public/assets/docs/Krish_Mistry_Resume_Public.pdf`)

> [!WARNING]
> **Git History Exposure Notice:** All withheld original files (including `google-student-ambassador-contract.pdf` containing Aadhaar/PAN/home addresses, `ova-internship-offer-letter.pdf`, `inamigos-foundation-offer-letter.pdf`, unredacted `Krish_Mistry_Resume.pdf` containing `[personal phone number]`, and `assets/profile/signature.jpeg`) are **already committed and publicly accessible on `main` and in GitHub history**. Excluding them from `v2/public/` prevents them from shipping in the V2 build, but **does not remove them from Git history** (history is intentionally preserved per safety rules).

---

## Document-by-Document Privacy Review (Contracts, Letters, Résumé & Certificates)

| Original Path | Category | Privacy Review Result | Permission Status | Redaction Requirements | Approved Public Variant Path | Remaining Blocker |
|---|---|---|---|---|---|---|
| `assets/docs/Krish_Mistry_Resume.pdf` | Résumé (PDF, Oct 16 2026, latest) | Exposes personal phone `[personal phone number]` + author metadata (`Un-named`) | **Approved w/ Redaction** | True content-stream redaction of phone number + metadata scrub | `v2/public/assets/docs/Krish_Mistry_Resume_Public.pdf` | None (verified phone digits absent) |
| `assets/docs/Krish_Mistry_Resume.docx` | Résumé (Editable DOCX) | Exposes `[personal phone number]` + editable source | **Withheld** | Do not publish editable source | None (excluded from `v2/public/`) | Editable source withheld |
| `assets/profile/signature.jpeg` | Standalone Signature | Personal handwritten signature PII (`738×268`) | **Withheld** | Never publish | None (excluded from `v2/public/`) | Personal signature |
| `assets/experience/google-student-ambassador-contract.pdf` | Contract (4 pp.) | Exposes **Aadhaar No., PAN No., current & permanent home addresses, father's name, signatures, IP/confidentiality clauses, stipend terms** | **Withheld** | Cannot safely publish bilateral legal contract | None (excluded from `v2/public/`) | PII + confidentiality clauses; already in `main` Git history |
| `assets/experience/ova-internship-offer-letter.pdf` | Offer Letter (3 pp.) | Exposes **father's name, Non-disclosure, Confidentiality, Non-compete, IP, Notice period, ₹1000 contribution clauses** | **Withheld** | Cannot safely publish bilateral NDA/non-compete agreement | None (excluded from `v2/public/`) | Confidentiality/non-compete clauses; already in `main` Git history |
| `assets/experience/inamigos-foundation-offer-letter.pdf` | Offer Letter (2 pp.) | Exposes **Confidentiality clause, 20% fundraising stipend terms, HR email/signature** | **Withheld** | Confidentiality clause & compensation terms | None (excluded from `v2/public/`) | Confidentiality clause; already in `main` Git history |
| `assets/experience/flyrank-internship-offer-letter.pdf` | Confirmation Letter (1 p.) | Contains `verify@internship.flyrank.ai`, email, `FlyRank Corp.` metadata, end-date mismatch (`Sep 23` vs `Sep 3/13`) | **Withheld** | Superseded by completion records; metadata/date mismatch | None (excluded from `v2/public/`) | Employer permission / superseded date |
| `assets/experience/recommendation-letter.pdf` | LOR (2 pp.) | Contains **CEO signature, corporate phone number, Wyoming address, verification ID** | **Withheld** | Requires third-party signatory/phone redaction or permission | None (excluded from `v2/public/`) | Third-party signature & corporate contact |
| `assets/experience/completion-machine-learning.pdf` | Internship Completion | Contains **CEO signature, FlyRank verification ID, verify URL, `FlyRank Corp.` metadata** | **Pending Redaction / Approval** | Redact signature/ID (`Exp_FlyRank_ML_Completion.webp` redacted in V2) | `v2/public/assets/certificates/Exp_FlyRank_ML_Completion*.webp` | Unredacted source PDF withheld |
| `assets/experience/completion-ai-fluency.pdf` | Training Completion | Contains **CEO signature, FlyRank verification ID, verify URL, `FlyRank Corp.` metadata** | **Pending Redaction / Approval** | Redact signature/ID (`Exp_FlyRank_AIFluency_Completion.webp` redacted in V2) | `v2/public/assets/certificates/Exp_FlyRank_AIFluency_Completion*.webp` | Unredacted source PDF withheld |
| `assets/experience/inamigos-internship-completion-certificate.png` | Internship Completion | `5.93 MB` (`2444×1728`), contains **HR Operations Lead signature & registration numbers** | **Pending Redaction / Approval** | Downscale + WebP + redact signature/IDs (`Exp_InAmigos_Completion.webp` in V2) | `v2/public/assets/certificates/Exp_InAmigos_Completion*.webp` | Unredacted source PNG withheld |
| `assets/experience/OrElse_Completion_certificate.jpg` & `assets/certificates/OrElse Completion certificate.pdf` | Internship Completion | Relocated JPG (`261,198 B`, SHA-256 verified); contains **QR code ("Scan to verify") + CEO signature + NGO Darpan ID + PDF author metadata** | **Pending Redaction / Approval** | Redact QR, NGO ID & CEO signature (`Exp_OVA_ORELSE_Completion.webp` in V2) | `v2/public/assets/certificates/Exp_OVA_ORELSE_Completion*.webp` | Unredacted source files withheld |
| `assets/certificates/GSA_Certificate_Krish.jpg` & `.pdf` | Program Certificate | Contains **QR code + 3 third-party signatures** | **Pending Redaction / Approval** | Redact QR code & 3 signatures (`GSA_Semester_1.webp` in V2) | `v2/public/assets/certificates/GSA_Semester_1.webp` | Unredacted source files withheld |
| `assets/certificates/NSS_Volunteer.jpg` & `NSS Volunteer .pdf` | NSS Certificate | Exposes **mother/family full name, certificate serial number, and 5 official signatures** | **Withheld / Redaction Needed** | Redact serial number, family name, and signatures (`NSS_Volunteer_SFIT.webp` in V2) | `v2/public/assets/certificates/NSS_Volunteer_SFIT.webp` | Unredacted source files withheld |
| `assets/certificates/NSS_HEAD_Certificate.jpg` | NSS Appreciation | Exposes **3 college official signatures** | **Pending Approval** | Redact signatures (`NSS_Head_SFIT.webp` in V2) | `v2/public/assets/certificates/NSS_Head_SFIT*.webp` | Unredacted source file withheld |
| `assets/certificates/Colloquium_certificate.jpg` & `Colloquium_2026_certificate.jpg` & `Volunteering_Colloquium_certificate.jpg` | Competition / Volunteering | Exposes **3 SFIT signatures** (`Colloquium_2026` is `2.64 MB` `6575×4650`) | **Pending Approval** | Resize + redact signatures in V2 WebPs | `v2/public/assets/certificates/Colloquium_*` | Unredacted source files withheld |
| `assets/certificates/Samadhan_Organizer.jpg` & `.pdf` | Leadership Cert | Exposes **2 SFIT signatures** | **Pending Approval** | Redact signatures (`Samadhan_2026_Organizer.webp` in V2) | `v2/public/assets/certificates/Samadhan_2026_Organizer.webp` | Unredacted source files withheld |
| `assets/certificates/Prayas_certificate.jpg` | Exhibition Cert | Exposes **3 SFIT signatures** | **Pending Approval** | Redact signatures (`Prayas_2024.webp` in V2) | `v2/public/assets/certificates/Prayas_2024*.webp` | Unredacted source file withheld |
| `assets/certificates/ICCC_Autumn_2026_Certificate.jpg` & `.pdf` | Chess Competition | Contains **ICCC certificate ID + stylized signatory names** | **Pending Approval** | Redact certificate ID & signatory names (`ICCC_Autumn_2026.webp` in V2) | `v2/public/assets/certificates/ICCC_Autumn_2026.webp` | Unredacted source files withheld |
| `assets/certificates/Devtown_*.{jpg,png,pdf}` (9 files) | Bootcamp Certs | Contain **QR verification codes, verification URLs, and founder signature** | **Pending Approval** | Redact QR/verify URL & signature (`Devtown_*.webp` in V2) | `v2/public/assets/certificates/Devtown_*.webp` | Unredacted source files withheld |
| `assets/certificates/WebAuth_*.jpg` (3 files) | Bootcamp Certs | Contain **QR codes, verify URLs, and founder signature** (`862KB–1.06MB`) | **Pending Approval** | Redact QR/verify URL & signature (`WebAuth_*.webp` in V2) | `v2/public/assets/certificates/WebAuth_*.webp` | Unredacted source files withheld |
| `assets/certificates/BotCampusAI_certificate.jpg` | Workshop Cert | Contains **EXIF tag + founder signature** | **Pending Approval** | Strip EXIF + redact signature (`BotCampusAI_Workshop.webp` in V2) | `v2/public/assets/certificates/BotCampusAI_Workshop*.webp` | Unredacted source file withheld |
| `assets/certificates/NoviTech Data Analytics certificate.pdf` & `.jpg` | Bootcamp Cert | Contains **NoviTech certificate ID + signatures** | **Pending Approval** | Redact certificate ID & signatures (`NoviTech_Data_Analytics.webp` in V2) | `v2/public/assets/certificates/NoviTech_Data_Analytics.webp` | Unredacted source files withheld |
| `assets/certificates/Data Labeling.pdf` | Simulation Cert | Contains **Forage Enrolment & User Verification Codes + signature** | **Pending Approval** | Redact verification codes & signature (`Forage_Data_Labeling.webp` in V2) | `v2/public/assets/certificates/Forage_Data_Labeling.webp` | Unredacted source file withheld |
| `assets/certificates/AIquiz_student_ambassador_certificate.jpg` & `gemini_game_night_certificate.jpg` | GSA Event Certs | Contain **third-party student ambassador names / signature** | **Withheld** | Excluded from public gallery | None (excluded from `v2/public/`) | Third-party names/signature |
| 13 Anthropic/Claude JPG previews (`Claude_101.jpg`, `AI_Fluency_*.jpg`, `Building_with_the_Claude_API.jpg`, `Teaching_AI_Fluency.jpg`, `Introduction to Claude Cowork.jpg`, `AI_Capabilities_and_Limitations.jpg`) | Course Completion | Clean visual cards (`Krish Mistry` + course title only; 0 QR, 0 signatures, 0 EXIF) | **Approved Public** | Pixel-reencoded metadata-free WebP (`10–36 KB`) | `v2/public/assets/certificates/*.webp` (13 files) | None |
| `assets/certificates/ISRO_BAH.jpg` & `Google cloud GEN AI .jpg` | Hackathon / Cloud Cert | Clean visual cards (`Krish Mistry` + event + public cert ID; 0 QR, 0 signatures, 0 EXIF) | **Approved Public** | Pixel-reencoded metadata-free WebP (`24–28 KB`) | `v2/public/assets/certificates/ISRO_BAH.webp`, `Google_cloud_GEN_AI.webp` | None |

*(Note: Corresponding raw `.pdf` files for the 13 Anthropic/Claude, ISRO BAH, and Google Cloud Gen AI certificates remain outside `v2/public/` because their PDF metadata exposes creation timestamps/authors.)*

---

## Visual Assets Migrated to `v2/public/assets/` (Summary)

| Original Path | Category | Feature | Size (B) | WebP Size (B) | Destination in `v2/public/` |
|---|---|---|---:|---:|---|
| `assets/profile/My_profile_picture.jpeg` | Profile Photo | Hero Portrait | 83,034 | 71,004 | `assets/profile/My_profile_picture.{jpeg,webp}` |
| `assets/projects/AyurWell.png` | Screenshot | AyurWell | 612,888 | 30,004 | `assets/projects/AyurWell.{png,webp}` |
| `assets/projects/CrowdPulse.png` | Screenshot | CrowdPulse | 486,425 | 48,310 | `assets/projects/CrowdPulse.{png,webp}` |
| `assets/projects/EduCycle.png` | Screenshot | EduCycle | 530,620 | 49,526 | `assets/projects/EduCycle.{png,webp}` |
| `assets/projects/Nexus.png` | Screenshot | Nexus Financial | 566,458 | 26,826 | `assets/projects/Nexus.{png,webp}` |
| `assets/projects/TransitOps.png` | Screenshot | TransitOps | 162,239 | 57,794 | `assets/projects/TransitOps.{png,webp}` |
| `assets/projects/WatchParty.png` | Screenshot | WatchParty | 339,209 | 14,464 | `assets/projects/WatchParty.{png,webp}` |
| `assets/projects/chessanalyzer.png` | Screenshot | ChessAnalyzer | 155,769 | 34,274 | `assets/projects/chessanalyzer.{png,webp}` |
| `assets/projects/hemisphere.png` | Screenshot | HemiSphere | 460,327 | 67,790 | `assets/projects/hemisphere.{png,webp}` |
| `assets/projects/heritageguide.png` | Screenshot | HeritageGuide | 812,496 | 71,274 | `assets/projects/heritageguide.{png,webp}` |
| `assets/projects/impactglobe.png` | Screenshot | ImpactGlobe | 1,055,275 | 93,880 | `assets/projects/impactglobe.{png,webp}` |
| `assets/experience/gsa.jpeg` | Org Logo | GSA | 26,748 | 11,256 | `assets/experience/gsa.{jpeg,webp}` |
| `assets/experience/inamigos.png` | Org Logo | InAmigos | 32,635 | 3,574 | `assets/experience/inamigos.{png,webp}` |
| `assets/experience/flyrank.png` | Org Logo | FlyRank AI | 264,022 | 12,720 | `assets/experience/flyrank.{png,webp}` |
| `assets/experience/ova.png` | Org Logo | OVA × ORELSE | 11,492 | 1,448 | `assets/experience/ova.{png,webp}` |
| `assets/experience/cipher-monks-logo.png` | Org Logo | Cipher Monks | 240,899 | 21,702 | `assets/experience/cipher-monks-logo.{png,webp}` |

---

## P6 Credential Redaction & Public Preview Ledger

- **Script:** `v2/scripts/prepare-credentials.py` (reads original `assets/certificates/` and `assets/experience/` non-destructively; outputs metadata-stripped WebPs in `v2/public/assets/certificates/` with permanent neutral `#181C28` pixel redaction).
- **Total Files Audited:** `63` files in `assets/certificates/` + `4` completion certificates in `assets/experience/` (`OrElse_Completion_certificate.jpg`, `inamigos-internship-completion-certificate.png`, `completion-machine-learning.pdf`, `completion-ai-fluency.pdf`) + other withheld experience files (`contracts`, `offer-letters`, `recommendation-letter.pdf`).
- **Deduplication & Representation Totals:**
  - `67` original certificate/document files across `assets/certificates/` and `assets/experience/` completion records
  - **Group C Withheld (`2` files):** `AIquiz_student_ambassador_certificate.jpg`, `gemini_game_night_certificate.jpg` (omitted from public gallery; originals preserved)
  - **Raw PDF / JPG / PNG Originals Excluded from `v2/public/`:** `100%` (only metadata-free `.webp` previews reside in `v2/public/assets/certificates/`)
  - **Co-Issuer Bootcamp Variants Grouped (`9` files -> `3` programs):** DevTown ML (`GDG`, `MSC GNIT`, `DevTown`), DevTown NoSQL (`GDG`, `MSC MSIT`, `DevTown`), WebAuth Intensive (`GDG`, `MSC MSIT`, `DevTown`)
  - **Final Public Inventory:** **`35`** canonical unique credentials (`41` grouped co-issuer documents) -> **`41`** base gallery thumbnails (`10,086 B`–`44,454 B`, `1,260,584 B` combined, all `<= 45,000 B`) + **`14`** `-view.webp` high-readability modal variants (`1,280,154 B` combined, loaded strictly on demand) -> **`55`** total `.webp` files (`2,540,738 B` combined, `0` EXIF/XMP/metadata keys).
- **Updated P1 Previews:** Re-sanitized `ISRO_BAH.webp` and `Google_cloud_GEN_AI.webp` to permanently redact their printed `Certificate ID` values under P6 privacy rules.
- **Additional Redactions Verified Visually:** Signatures, QR verification codes, third-party verification URLs, enrolment/verification codes, `ICCC` certificate ID & signatories, `NoviTech` certificate ID, corporate/NGO registration IDs, certificate `Sr. No`, and family full name (`NSS_Volunteer.jpg`).
