# Portfolio V2 — Production Removal & Cutover Checklist

**Mandatory Rule:** Every development-only phase label, legacy source reference, boundary container, and preview notice listed below **MUST be removed or replaced** once its target phase reaches verified parity, **before** the P11 production release (`main` cutover). Do not claim unmigrated modules are live in React until their phase closes.

---

## Inventory of Public-Facing Development References

| UI Location | Current Development-Preview Text / Artifact | Scheduled Closure Phase | Required Pre-Release Action |
|---|---|---|---|
| [Footer.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/components/layout/Footer.tsx#L14-L16) | `"Portfolio V2 Development Preview — Root legacy portfolio remains preserved in the repository until feature parity is complete."` | **P11** | Replace with final copyright/portfolio footer text (`© Krish Hitendra Mistry · krish.dev`). |
| [FlagshipShowcase.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/components/projects/FlagshipShowcase.tsx) | Unavailable repository & demo availability notices (`Source code currently unavailable.`, `Live demo temporarily unavailable.`) | **P3+ / Pre-Release** | Re-enable repository and live demo CTAs only once owner verification and hosted DB health checks pass. |
| [CaseStudyView.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/components/projects/CaseStudyView.tsx) | Hash-based routes (`#/work/:slug`) noted as development preview routing | **P10 / P11** | Add clean-path `/work/:slug` rewrites (`vercel.json`) and per-project static/meta indexing upon cutover. |
| [InteractiveLabSection.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/InteractiveLabSection.tsx#L13-L35) | Subtitle `"Full playable Three.js scenes remain live in the root legacy application until Phase P4 and P7 parity."`, `legacySource="index.html#L5785-L6139"`, `legacySource="index.html#L5588-L5783"` | **P4 / P7** | Replace reserved slots with playable `ChessArena` & `RubiksCube` (`P4`) and remove `legacySource` line-number props. |
| [ThreeBoundary.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/features/three/ThreeBoundary.tsx#L30-L60) | Eyebrow `"Interactive 3D Preservation Slot"`, badge `"Scheduled for P4"`, canvas text `"3D WebGL Canvas Slot · Pending P4 Migration"`, `"Legacy Source"` row | **P4** | Retire `ThreeBoundary.tsx` once interactive 3D Chess & Rubik's Cube components reach verified parity. |
| [AssistantBoundary.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/features/assistant/AssistantBoundary.tsx#L16-L23) | Title `"Ask Krish AI (Canonical Integration Boundary)"`, badge `"Scheduled for P7"`, serialized byte length developer note | **P7** | Replace with interactive `AssistantWidget` + `/api/chat` canonical integration. |
| [ExperienceFoundation.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/ExperienceFoundation.tsx#L18-L20) | Eyebrow `"/ EXPERIENCE · PENDING P5 REDESIGN"`, subtitle referencing Phase P5 | **P5** | Replace with interactive Experience flip cards & credential modal/links. |
| [SkillsSection.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/SkillsSection.tsx#L14-L16) | Eyebrow `"/ TECHNICAL TOOLKIT · PENDING P5 REDESIGN"`, subtitle referencing Phase P5 | **P5** | Replace with final Skills & Capabilities section. |
| [LeadershipSection.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/LeadershipSection.tsx#L18-L20) | Eyebrow `"/ LEADERSHIP & COMMUNITY · PENDING P6 REDESIGN"`, subtitle referencing Phase P6 | **P6** | Integrate into Leadership/Experience/Trophy Room parity without phase labels. |
| [CredentialsSummary.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/CredentialsSummary.tsx#L17-L19) | Eyebrow `"/ TROPHY ROOM & CREDENTIALS · PENDING P6 REDESIGN"`, subtitle referencing `v2/public` & Phase P6 | **P6** | Replace with interactive Trophy Room & certificate gallery; remove internal `v2/public` path note. |
| [ActivityBoundary.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/ActivityBoundary.tsx#L12-L54) | Eyebrow `"/ CODING ACTIVITY · PENDING P8 MIGRATION"`, `"Scheduled for P8"` badges, `"HTTP 402 endpoints"` technical explanation | **P8** | Replace with resilient GitHub & LeetCode telemetry dashboard + fallback states. |
| [ContactSection.tsx](file:///c:/Users/Admin/Desktop/Krish/Portfolio/v2/src/sections/ContactSection.tsx#L15-L17) | Eyebrow `"/ CONTACT · PENDING P8 REDESIGN"`, subtitle referencing Phase P8 | **P8** | Replace with final Contact form/channels and résumé preview experience. |

---

## Deferred Verification Items (Tracked for P10 & Pre-Release)

1. **Mobile Lighthouse Performance Variance:** Mobile Lighthouse performance score shifted from `97` (`50 ms` TBT) to `92` (`250 ms` TBT) in simulated runs; repeat performance & TBT measurements under identical controlled conditions during **P10**.
2. **Mobile DOM vs. Visual Order Audit:** Verify compact mobile hero CSS `order` against DOM reading order and keyboard Tab focus order during **P9/P10** accessibility sweeps.
3. **FlyRank `~79M rows` Claim Evidence:** Independently verify the approximately `79 million` rows figure in [profile.json](file:///c:/Users/Admin/Desktop/Krish/Portfolio/data/profile.json) against FlyRank project/internship evidence.
4. **Symphonix Capability Classification:** Retain conservative prototype vs. in-development vs. planned classifications until public repository source and benchmark verification is available.
5. **Development-Preview Terminology Removal:** Remove all `P3`–`P8` phase labels, boundary notices, and legacy source line-number references listed in the table above prior to **P11** production release.
6. **SEO & `robots.txt`:** Add `robots.txt` and complete remaining technical SEO audits during **P10**.
7. **P3 Mobile Performance Baseline & P4 Interactive 3D Constraints:** P3 established a mobile Lighthouse median of `90` (`LCP ~2.377s`, `TBT ~292ms`, main entry JS `~99.07KB` gzip). **P4 must NOT eagerly bundle Three.js or 3D game engines into the homepage entry chunk**; enforce code splitting / lazy loading, visibility-aware rendering (`IntersectionObserver` / pause when hidden), strict WebGL geometry/material/renderer disposal, and measured mobile performance budgets before P4 closure.
