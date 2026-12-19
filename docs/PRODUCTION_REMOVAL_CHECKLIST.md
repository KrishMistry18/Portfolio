# Portfolio V2 — Production Removal & Cutover Checklist

**Mandatory Rule:** Every development-only phase label, legacy source reference, boundary container, and preview notice listed below **MUST be removed or replaced** once its target phase reaches verified parity, **before** the P11 production release (`main` cutover). Do not claim unmigrated modules are live in React until their phase closes.

---

## Inventory of Public-Facing Development References

| UI Location | Current Development-Preview Text / Artifact | Scheduled Closure Phase | Required Pre-Release Action |
|---|---|---|---|
| [Footer.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/components/layout/Footer.tsx#L14-L16) | `"Portfolio V2 Development Preview — Root legacy portfolio remains preserved in the repository until feature parity is complete."` | **P11** | Replace with final copyright/portfolio footer text (`© Krish Hitendra Mistry · krish.dev`). |
| [FlagshipShowcase.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/components/projects/FlagshipShowcase.tsx) | Unavailable repository & demo availability notices (`Source code currently unavailable.`, `Live demo temporarily unavailable.`) | **P3+ / Pre-Release** | Re-enable repository and live demo CTAs only once owner verification and hosted DB health checks pass. |
| [CaseStudyView.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/components/projects/CaseStudyView.tsx) | Hash-based routes (`#/work/:slug`) noted as development preview routing | **P10 / P11** | Add clean-path `/work/:slug` rewrites (`vercel.json`) and per-project static/meta indexing upon cutover. |
| [AssistantBoundary.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/features/assistant/AssistantBoundary.tsx#L16-L23) | Title `"Ask Krish AI (Canonical Integration Boundary)"`, badge `"Scheduled for P7"`, serialized byte length developer note | **P7** | Replace with interactive `AssistantWidget` + `/api/chat` canonical integration (resolve legacy `data/krish-knowledge.json` drift). |
| [Krish_Mistry_Resume_Public.pdf](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/public/assets/docs/Krish_Mistry_Resume_Public.pdf) | Older `InAmigos` date range (`Jun – Jul 2026` vs canonical `3–18 June 2026`) | **P8** | Reconcile public résumé PDF dates with canonical `data/profile.json` after owner review. |
| [LeadershipSection.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/LeadershipSection.tsx#L18-L20) | Eyebrow `"/ LEADERSHIP & COMMUNITY · PENDING P6 REDESIGN"`, subtitle referencing Phase P6 | **P6** | Integrate into Leadership/Experience/Trophy Room parity without phase labels. |
| [CredentialsSummary.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/CredentialsSummary.tsx#L17-L19) | Eyebrow `"/ TROPHY ROOM & CREDENTIALS · PENDING P6 REDESIGN"`, subtitle referencing `v2/public` & Phase P6 | **P6** | Replace with interactive Trophy Room & certificate gallery; remove internal `v2/public` path note. |
| [ActivityBoundary.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/ActivityBoundary.tsx#L12-L54) | Eyebrow `"/ CODING ACTIVITY · PENDING P8 MIGRATION"`, `"Scheduled for P8"` badges, `"HTTP 402 endpoints"` technical explanation | **P8** | Replace with resilient GitHub & LeetCode telemetry dashboard + fallback states. |
| [ContactSection.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/ContactSection.tsx#L15-L17) | Eyebrow `"/ CONTACT · PENDING P8 REDESIGN"`, subtitle referencing Phase P8 | **P8** | Replace with final Contact form/channels and résumé preview experience. |

---

## Deferred Verification Items (Tracked for P10 & Pre-Release)

1. **Mobile Lighthouse Performance Variance:** Mobile Lighthouse performance score shifted from `97` (`50 ms` TBT) to `92` (`250 ms` TBT) in simulated runs; repeat performance & TBT measurements under identical controlled conditions during **P10**.
2. **Mobile DOM vs. Visual Order Audit:** Verify compact mobile hero CSS `order` against DOM reading order and keyboard Tab focus order during **P9/P10** accessibility sweeps.
3. **Removed Unverified FlyRank `~79M rows` Claim:** Removed from V2 `data/profile.json` (`about`, `experience`, `skills`, `journey`, SEO, and assistant context) in P5; legacy `data/krish-knowledge.json` remains untouched until **P7/P11** cutover.
4. **Public Résumé Date Alignment (`P8`):** Align InAmigos date range (`Jun – Jul 2026` -> `3–18 June 2026`) in `Krish_Mistry_Resume_Public.pdf` during **P8** after owner review.
5. **Development-Preview Terminology Removal:** Remove all `P3`–`P8` phase labels, boundary notices, and legacy source line-number references listed in the table above prior to **P11** production release.
6. **SEO & `robots.txt`:** Add `robots.txt`, address mobile LCP (`3.232s`) & remaining technical SEO audits, and run P4 5-cycle instrumented resource-cleanup + real-GPU initialization profiling during **P10**.
7. **P3 Mobile Performance Baseline & P4 Interactive 3D Constraints:** P3 established a mobile Lighthouse median of `90` (`LCP ~2.377s`, `TBT ~292ms`, main entry JS `~99.07KB` gzip). **P4 must NOT eagerly bundle Three.js or 3D game engines into the homepage entry chunk**; enforce code splitting / lazy loading, visibility-aware rendering (`IntersectionObserver` / pause when hidden), strict WebGL geometry/material/renderer disposal, and measured mobile performance budgets before P4 closure.
