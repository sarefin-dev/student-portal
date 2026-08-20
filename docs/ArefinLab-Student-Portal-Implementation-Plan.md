# ArefinLab Student Portal — Implementation Plan

| | |
|---|---|
| **Product** | ArefinLab Student Portal |
| **Document** | Implementation Plan — sequenced build, from init to production |
| **Version** | v0.1 |
| **Companions** | `CLAUDE.md`, BRD/PRD v0.1, App Flow v0.1, Tech Stack v0.3, Design System v0.1, Backend Schema v0.1 |
| **Audience** | Claude Code (primary executor), Sadot (approver at every phase gate) |

> **Agent instruction:** This is the sixth and final document in the set. It tells you the *order* to build in and the *process* to build with — the other five tell you *what* to build. Read `CLAUDE.md` first; it now includes the decision-escalation rule (§4) as a binding golden rule, not just a suggestion in this document.

---

## 0. Flagged assumptions (confirm or override)

Three decisions had no default in the prior Q&A round and were made here rather than left blocking:

| Decision | What was assumed | Override by |
|---|---|---|
| Domain | `portal.arefinlab.com` (subdomain, not a new domain) | Telling me the domain you actually want — changes §3 and Phase 1's DNS step |
| Vercel tier | **Hobby (free)** — accepted knowingly: Hobby's terms technically prohibit commercial use, but Vercel here is a low-traffic test/preview target, not the production deployment, and you've chosen to accept that risk to keep this at zero cost | Switching to Pro ($20/mo) if the risk becomes a real concern later |
| Partner involvement | Solo (you testing both admin and instructor) until later | Telling me your partner is testing hands-on from an earlier phase — this would move real instructor-invite flows earlier in the sequence |

---

## 1. Phase −1: Prerequisites (human-only, no code)

Claude Code cannot create third-party accounts — these require a human, billing details, and email/business verification. **Nothing in Phase 1 can start until this is done.**

- [ ] GitHub: private repo created
- [ ] Supabase: org account + two projects (`arefinlab-portal-staging` free tier, `arefinlab-portal-production` Pro tier), region Singapore if available
- [ ] AWS Amplify: new app created within the existing AWS account
- [ ] Vercel: account created (Hobby / free tier, per §0)
- [ ] Azure: free trial / pay-as-you-go account, ready for an App Service later
- [ ] Bunny.net: account + a Stream library + pull zone
- [ ] Resend: confirmed reused from the existing setup
- [ ] Cloudflare: confirmed reused; DNS record for `portal.arefinlab.com` planned (not yet pointed anywhere)
- [ ] Google AI Studio / Google Cloud: Gemini API key, billing enabled
- [ ] DeepSeek Platform: API key
- [ ] Google Cloud Console: a **separate** OAuth 2.0 client for "Sign in with Google" (distinct from the Gemini key)
- [ ] Sentry: free-tier project created
- [ ] A dedicated Android phone + SIM, with the personal bKash/Nagad numbers, running the SMS-forwarder app, kept powered on

Local machine: Node 22 (`nvm install 22`), Docker Desktop running, Supabase CLI installed (`npm install -g supabase` or the platform binary), `gh` CLI authenticated.

**Definition of done for this phase:** every credential above exists and is recorded somewhere Claude Code can be given access to (a password manager, or directly into `.env.local` / each platform's secret store) — not committed to git.

---

## 2. Process conventions (apply for the rest of the build)

### 2.1 Git strategy
- **Two long-lived branches:** `main` (auto-deploys to **Amplify staging**, tracks the staging Supabase project) and `production` (auto-deploys to **Amplify production**, tracks the production Supabase project). `production` only moves when explicitly promoted — never auto-merged.
- **One branch per phase:** `phase/1-foundation`, `phase/2-courses`, etc. Claude Code works on the phase branch, opens a PR into `main` when the phase's E2E gate (§2.3) passes locally.
- **Commit messages reference IDs**, matching the convention already used across the document set: `feat(courses): implement content_blocks CRUD (FR-CRS-3, INS-02)`.
- **Promotion to production is a separate, deliberate act** — `git merge main → production && git push`, done by Sadot, only when a phase's changes are meant to go live (see §5's per-phase promotion note).
- Azure gets a manual `git push azure-remote main` (or equivalent) periodically, as a portability check — not part of the automatic pipeline.

### 2.2 CI (GitHub Actions)
On every PR into `main`: `npm ci` → `npm run typecheck` → `npm run lint` → `npm run test` → spin up Supabase locally (`supabase start`, supported in CI) → apply all migrations + seed → `npm run build` → `npm run test:e2e` against the built app. **All of it must pass before merge is allowed** — a failing E2E test blocks the PR, it doesn't just get noted.

### 2.3 The per-phase E2E gate
Every phase ends with a Playwright spec file (`tests/e2e/phase-N-*.spec.ts`) that exercises that phase's defining **cross-role journey** — not isolated unit interactions. Each one maps to a specific journey already defined in the App Flow document (§7, `J1`–`J9`) wherever one exists. A phase is not "done" until this spec passes against a freshly reset, freshly seeded database (`supabase db reset`, §2.4) — not against whatever state happens to be lying around locally.

### 2.4 Seed data — built once, used everywhere
A single `supabase/seed.sql`, run automatically by `supabase db reset` (local dev) and by CI before the E2E suite, creates a **fixed fixture set covering all three roles from Phase 1 onward** — this is what makes "roles built in parallel" actually testable, not just architecturally true:

| Fixture | Purpose |
|---|---|
| 1 admin | `admin@fixtures.local` |
| 2 instructors | Tests co-instructor assignment |
| 5 students, deliberately varied | One fresh/no enrollment, one mid-progress, one with a completed course + certificate, one banned from a specific course, one with a suspended account — these are the exact edge-case states the App Flow's empty/error/read-only patterns need to be tested against |
| 2 sample courses, varied lifecycle | One `active` with a full module/lesson/content-block tree incl. a preview lesson and a live session; one `draft`; one `archived` |
| Sample orders/payments, varied states | One `completed`, one `pending` (mid-verification), one with an `overdue` installment — feeds `STU-03` and `ADM-02` testing without needing a live bKash transaction |

Seeding is idempotent — safe to re-run without manual cleanup.

### 2.5 The decision-escalation rule (also now in `CLAUDE.md`)
> If a build step requires a decision not already answered by the PRD, App Flow, Tech Stack, Design System, or Backend Schema — **stop and ask Sadot.** Do not assume a default, do not silently apply "the most common convention." State the specific ambiguity and the options. This applies especially to schema changes: **the backend schema is already complete** (§6 of this document) — if a phase seems to need a new table or column, that's a signal to ask, not to `ALTER TABLE`.

---

## 3. Environment & deployment ladder

```
local (Docker + Supabase CLI)
   → PR opened → Vercel preview deploy (automatic per-PR)
      → merged to main → Amplify STAGING (staging Supabase project) — continuous
         → deliberate promotion → Amplify PRODUCTION (production Supabase project, portal.arefinlab.com)
Azure: periodic manual deploy from main, portability check only
```

- **Staging is continuously live** from the end of Phase 1 onward — every merged phase ships to staging automatically. This is where you review real, working software each phase, not a demo video.
- **Production cutover happens once, at the PRD's own stated MVP bar** — "clean build + leads reaching inbox + site deployed to domain + payment instructions visible" — which lands at the end of **Phase 3** (payments working). Before that, there is no reason to point `portal.arefinlab.com` at anything.
- **After the Phase 3 cutover, every subsequent phase promotes to production incrementally** as it completes and is approved — the site keeps expanding live rather than batching everything into one big-bang launch at the end.

---

## 4. Database workflow

Unlike the UI/feature work, **the schema is not built phase-by-phase — it's already fully designed and tested as one unit** (Backend Schema v0.1, §9–10 of that document: 39 tables, 85 RLS policies, verified against a real Postgres instance). Splitting an already-interdependent, already-tested schema across multiple phases would just reintroduce the risk that was specifically eliminated by testing it whole.

**So:** all 9 migrations apply in **Phase 1**, in full, in order. Later phases build features against an already-complete database — they don't extend it. Concretely:

| Step | Command | When |
|---|---|---|
| Link the local project | `supabase link --project-ref <staging-ref>` | Phase 1 |
| Apply migrations locally | `supabase db reset` (applies all of `supabase/migrations/` + `seed.sql`) | Every local dev session, and in CI before E2E |
| Push to staging | `supabase db push` (against the staging project) | End of Phase 1, then only if a migration file genuinely changes (should be rare — see §2.5) |
| Push to production | `supabase db push` (against the production project) | Once, at the Phase 3 production cutover |

---

## 5. The phased build

Each phase below lists: what it builds, which `FR-*`/screen IDs it covers, its E2E gate, and its deploy checkpoint. Every phase's scope deliberately spans **all three roles** where the feature touches them — per your confirmed reading of "parallel roles," no phase is "the instructor phase" or "the student phase."

### Phase 1 — Foundation: infrastructure, complete database, global shell, auth
**Builds:** repo scaffold per Tech Stack §10; all 9 migrations applied (§4); the global navigation shell (Design System §10 templates — sidebar/topbar, the permanently-navy chrome, role-based route guards); `AUTH-01`–`AUTH-05`; minimal dashboard **stubs** for `STU-01`/`INS-01`/`ADM-01` (just correct routing + "logged in as X" — full dashboards are Phase 7); the seed script (§2.4).
**Covers:** `FR-ACC-*`.
**E2E gate:** register and log in as each seeded role; confirm each lands on its correct dashboard stub; confirm RLS actually blocks cross-role access (a student session cannot read admin-only rows) — this is the first proof that "all roles in parallel" is real, not aspirational.
**Deploy:** first push to Amplify staging.

### Phase 2 — Courses & content
**Builds:** instructor course builder (`INS-02`) — modules/submodules/lessons/content blocks, drip config, preview-lesson flags; admin course lifecycle basics (create/archive/deactivate, `FR-CRS-9/10`); Bunny video upload + playback + resume position (`FR-PRG-1/2`); public catalog + course detail with free preview (`PUB-01/02`); classroom (`CLS-01/02`); progress tracking (`block_progress`, the completion-percent trigger already in the schema).
**Covers:** `FR-CRS-*`, `FR-PRG-*` (enrollment here is admin-manual, `FR-ACC-3` — self-service payment doesn't exist until Phase 3).
**E2E gate:** instructor builds a course with a mixed lesson (video + text + preview flag) → admin manually enrolls a fixture student → student watches, resumes correctly, completion percent updates. Roughly App Flow `J1` minus its payment leg.
**Deploy:** staging.

### Phase 3 — Payments, verification, self-service enrollment
**Builds:** the checkout wizard (`PAY-01`–`PAY-06`); the SMS webhook route + `match_pending_verification` wiring (already-tested function, §6 of Backend Schema — this phase wires the route and cron sweep around it, not the matching logic itself); the admin verification queue (`ADM-02`), manual ledger entry (`ADM-03`), reconciliation (`ADM-04`); installments; refunds; My Payments (`STU-03`).
**Covers:** `FR-PAY-*`, `FR-VER-*`.
**E2E gate:** full checkout → simulated SMS webhook POST → auto-verified → student auto-enrolled, mirroring App Flow `J1`/`J3` end to end; separately, an amount-mismatch case correctly lands in the manual-review queue and an admin resolves it.
**Deploy → PRODUCTION CUTOVER:** this is the phase that hits the PRD's stated MVP bar. `portal.arefinlab.com` goes live here, soft-launched — this is the first production promotion (§3).

### Phase 4 — Assessments, AI grading, certificates
**Builds:** MCQ + short-answer questions (`INS-02` extension); the AI grading route (Gemini primary, DeepSeek fallback, per Tech Stack §7); instructor override (`INS-04`); the AI-generated-content indicator states (Design System §9.7); certificate auto-issuance (already a tested trigger) + PDF generation route + the certificate visual spec (Design System §9.9).
**Covers:** `FR-ASM-*`, `FR-CERT-*`.
**E2E gate:** student submits a short-answer response → AI grades it → indicator shows "AI feedback" → instructor overrides → indicator flips to "Instructor-reviewed" → completing the course issues a certificate with a working public verify link.
**Deploy:** production (incremental, per §3).

### Phase 5 — Live cohorts & enrollment lifecycle
**Builds:** live session scheduling, the routine/calendar view (`CLS-04`), instructor attendance marking (`INS-03`); ban-from-course and account suspension flows (`ADM-05`), reversible; the read-only banner for deactivated courses (`P-READONLY`).
**Covers:** `FR-LIVE-*`, `FR-ENR-*`.
**E2E gate:** a session is scheduled and attended, registering progress; a student is banned from one course, confirmed to lose access to *that course only* with progress preserved, then unbanned and access returns.
**Deploy:** production.

### Phase 6 — Storefront & promotions
**Builds:** standalone resources with signed/watermarked/limited downloads (`STU-04`); bundles with auto-enroll; coupons (redemption cap already tested); referrals; waitlist.
**Covers:** `FR-RES-*`, `FR-PRO-*`.
**E2E gate:** buying a bundle auto-enrolls every included course in one step; a coupon at its redemption cap is correctly rejected on the second attempt (mirrors the cap-enforcement test already run against the schema directly).
**Deploy:** production.

### Phase 7 — Full dashboards, notifications, testimonials, polish
**Builds:** the complete `STU-01`–`05`, `INS-01/05/06`, `ADM-01/10/11/12` dashboards with real data and the Design System's charts (§9.6 — completion rings, revenue/attendance trends); the in-app notification center + email log; testimonial submit/approve; the remaining `SYS-*` screens (Help/FAQ, support fallback, 404, offline, PWA install).
**E2E gate:** each role's dashboard reflects real fixture data correctly (not placeholder text); a testimonial goes from submitted → approved → visible; a notification fires and appears both in-app and in the email log.
**Deploy:** production.

### Phase 8 — Production readiness & launch hardening
**Builds:** an accessibility pass against Design System §12 (contrast, focus-visible, touch targets); a performance pass; a security re-review (RLS policies re-audited against the current RBAC matrix, secrets confirmed server-only); the full regression E2E suite run together, not just per-phase.
**E2E gate:** the entire Playwright suite (all phases' specs) green in one run.
**Deploy:** final production promotion; this is the actual "launch" moment in the sense of the product being fully feature-complete live — Phase 3's cutover was the *first* production traffic, this is *feature-complete* production.

---

## 6. Rollback procedure

- **App code:** Amplify retains previous deploys — a bad promotion to `production` is reverted by redeploying the prior commit (`git revert` on `production`, or Amplify console's redeploy-previous-build action).
- **Database:** Supabase migrations are forward-only by convention here (no down-migrations were written, matching the "no premature scaling" ethos) — a bad migration is fixed by a new corrective migration, not by reversing history. This is why Phase 1's full-schema apply is tested as thoroughly as it is (Backend Schema §9–10): the goal is to never need a database rollback in the first place.
- **Payments/verification:** never rolled back silently — any correction here goes through the admin ledger with an audit-logged reason, per the schema's own immutability design (§2, Backend Schema).

---

## 7. Open items

- Exact Playwright spec filenames/count per phase will land as each phase is actually built — this document specifies the *scenario* each gate must cover, not the literal test code.
- The Azure portability check's cadence (weekly? per production promotion?) isn't fixed here — pick a rhythm once Phase 3 is live and adjust if it becomes either ignored or burdensome.
- If your partner does start testing hands-on earlier than assumed (§0), the instructor-invite flow (currently just "admin creates an instructor account," `FR-ACC-2`) may need to move earlier than Phase 1 — flag it and I'll adjust the sequence.

---

*End of Implementation Plan v0.1.*
