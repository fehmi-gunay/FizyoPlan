# FizyoPlan — Work package board

İP = *iş paketi* = work package (the prefix is kept because `design/`, KAPSAM and code comments cite it).
Status: ⬜ waiting · 🟨 in progress · ✅ done. One package = one branch = one session.
Product scope (rules K-1…K-28, screen codes, field limits): `docs/KAPSAM.md`. Project rules and stack: `CLAUDE.md`.
Next job: the first ⬜ package whose "Önce" (before) packages are all ✅.
Created and changed with the `is-plani` skill; 🟨 / ✅ and the branch are set by the session doing the package.

## How this plan works

**Order:** design language → core page designs and panel patterns → skeleton → shared foundation → vertical slices →
private test server → before-release packages → release.

- **Design first.** No page is coded without an approved design (or the panel pattern it uses) in `design/`. A page
  that needs a new colour, style or component gets it added to the design language first, then the page is designed,
  then coded. On a conflict the design wins and changes only with Fehmi's approval.
- **Core pages first.** The core design package designs only the pages of the main flow (survey → plan → today's
  exercise), at phone (375 px) and desktop (1280 px) width. Panel pages follow one pattern each (list, form, detail).
  Every other page is designed in the design package of the prototype that needs it.
- **Vertical slices.** After the skeleton and the shared foundation, code is written end to end per slice and each
  prototype ends with a working app that the next one builds on. A slice builds only the tables, endpoints, rules and
  components it needs. A slice touching `server/` and `web/` is split by folder: `a` server, `b` page; `a` starts by
  fixing the API contract (zod schemas + example responses) so `b` can run at the same time.
  **Slice recipe in this app:** Drizzle schema + migration → pure rule function + test (if the slice has a rule) →
  zod contract → Express route + supertest → page (TanStack Query, react-hook-form) → tried in the browser at 375 px
  and desktop.
- **Cross-cutting work last.** Password reset and emails, the admin panel, profile / data / account deletion, the SUS
  survey and statistics, the landing page and legal texts come right before release. Exceptions (Fehmi, 2026-12-06):
  sign-in, roles and the KVKK consent checkbox come in Phase 1 (every page depends on them); the AI comes as an
  interface with a fake provider in Prototype 1 and as a real provider in Prototype 4 (the AI choice is the heart of
  the product); the expert panel comes in Prototype 2 (the exercise library must be filled early).
  There are no push or browser notifications (KAPSAM § 5), payments or analytics (KAPSAM § 2).
- **Content track.** The specialist-approved lists, the exercise library (≥ 100) and the animated videos are work
  without code; their packages run beside the code from Prototype 2 on.
- **Numbers** are not reused. A split package gets a letter (İP-12a, İP-12b); a new package gets the next free number;
  a dropped package stays as a struck-through row.
- **Parallel work.** The "Paralel" column names packages that can run at the same time, each by its own agent in its
  own git worktree and branch. They do not edit the same files; shared parts (tokens, strings file, router, API client,
  Drizzle schema index and migrations) are owned by the earlier package. Design and content packages touch no code:
  they may run beside any code package and list their parallel packages only on their own row. When parallel branches
  meet in `main`, the later one merges `main` first and runs the checks again. Before parallel agents start, `main` is
  pushed (worktrees start from it).
- **Most parallel work (Fehmi, 2026-12-10).** Stage 7 runs as an orchestra: one builder agent per ready package, no
  cap. Phase 1b makes this possible: İP-43a/b give every area its own files (strings, route module, server router,
  schema file, `ERR_` code list), İP-46/47 fix the API contract of every remaining slice, so each page package builds
  against its contract with mock data (`VITE_API_MOCK=1`) while its `a` package is built. From Phase 1b on the
  "Paralel" column says **any ready**: a package may run beside every other package whose "Önce" is done; "Önce"
  names the only real dependencies (the same file or a table it needs). Server packages that each add a migration
  run side by side: one migration file per package, and the later branch merges `main` and regenerates its own.
  Trial packages (İP-13, İP-18, İP-26, İP-29) never sit in another package's "Önce"; their findings become fix
  packages (next free number, same phase) that only İP-38 waits for.

**Design files** (`design/`, Turkish, they hold the approved UI copy):

| File | Content |
|------|---------|
| `tasarim-dili.md` | Design language: colours (light, dark, high contrast), type and font-size steps, sizes, components, mapping to CSS tokens. The single source of values. |
| `tasarim-dili.html` | The same language as a visual sample in the browser. On a conflict `.md` wins. |
| `ekranlar.md` | Every page and panel pattern: layout at phone and desktop width, states (loading, empty, error), all Turkish texts. Split into `ekranlar-<area>.md` only if it gets too long. |
| `ekranlar.html` | **One file for all pages**, never split: a "Tüm ekranlar" (all pages) view with clickable pages, a width switcher (375 / 768 / 1280) and a "Tıklanabilirler" (show clickable areas) button. No flow map. On a conflict `.md` wins. |

**Data model:** each table arrives with the migration of the package that needs it.
`ErrorLog` → İP-05 · `User`, `LoginLog` → İP-07a · `Exercise`, `ClinicalRule`, chronic-condition and red-flag lists →
İP-09 · `HealthSurvey` → İP-10a · `ExercisePlan`, `PlanExercise` → İP-11a · `PlanReview` → İP-17a ·
`ProgressRecord`, `Feedback` → İP-23a · `PasswordResetCode` → İP-33a · `SusResponse`, `SusSnooze` → İP-36a.

## Done before this plan (stages 1–4)

| Stage | Output | Where |
|-------|--------|-------|
| 1–2 Project documents | Proposal, requirements spec (GŞÖA), 2209-A form, preliminary design | `docs/sources/` |
| 3 Scope | `docs/KAPSAM.md` | — |
| 4 Project setup | `CLAUDE.md`, `README.md`, `.gitignore`, public GitHub repo with a protected `main` | `main` (c8fde8b) |
| 5 Work plan | this file (replaces the October 2026 roadmap, see tag `prototype-2026-10`) | fehmi/work-plan |

## Phase 0 — Design language, core pages and panel patterns (stage 6) (all ✅)

| No | Work package | Branch |
|----|--------------|--------|
| İP-01 | Design language (`design/tasarim-dili.md` + `.html`) | fehmi/design-language |
| İP-02 | Core page designs (`design/ekranlar.md` + `ekranlar.html`) | fehmi/core-screens |
| İP-03 | Panel patterns (list, form, detail) on the exercise pages | fehmi/panel-patterns |

Hand-off notes: `git show 5e4670e:docs/PLAN.md`.

## Phase 1 — Skeleton, shared foundation and sign-in (all ✅)

| No | Work package | Branch |
|----|--------------|--------|
| İP-04 | Skeleton: `server/`, `web/`, Docker Compose, test database, CI | fehmi/skeleton |
| İP-05 | Server foundation: `ERR_` codes, error handler, validation, `ErrorLog`, logger (K-26), rate limit | fehmi/server-foundation |
| İP-06 | Web shared foundation: tokens, base components, shells, router, API client, strings, GE-1 / GE-2 | fehmi/web-foundation |
| İP-07a | Sign-in server: `User`, sign-up, sign-in / sign-out, roles, `LoginLog`, session version, seed accounts | fehmi/auth-server |
| İP-07b | **AU-1 Sign up**, **AU-2 Sign in**, web session, route guards | fehmi/auth-pages |
| İP-08 | Clinical core as pure functions (K-4, K-7, K-8, K-10, K-13, K-14, K-15) | fehmi/clinical-core |

Hand-off notes: `git show 5e4670e:docs/PLAN.md`. The notes for later packages moved to their phases.

## Phase 1b — Parallel foundation and API contracts

Added for the orchestra (Fehmi, 2026-12-10): every page design is approved, so the code plan is rebuilt for the most
parallel work ("How this plan works" › Most parallel work). Areas, used for file names on both sides: `survey`,
`plan`, `today`, `exercise-day` (marking), `reassessment`, `progress`, `password-reset`, `profile`, `sus`,
`panel-exercises`, `panel-rules`, `panel-review`, `admin`, `statistics`, `landing`.

**Notes for every page package (from İP-07b, web session, `web/src/session/`):** guards `RequireRole` / `GuestOnly`;
the session comes from `GET /api/auth/me`; every change of the signed-in user goes through `startSession` /
`endSession` (`sessionCache.ts`), which also clears the previous user's queries. Any 401 `ERR_UNAUTHENTICATED` ends
the session as "expired" (AU-2d). User sign-out lives on ST-1 Profile (İP-35b) with `useSignOut`. The Today page is a
placeholder until İP-12b; the EX-1 path is assumed `/egzersiz` (`routes.ts`), İP-23b confirms it. Built components
(İP-06, İP-07b, İP-10b): ErrorSummary, PasswordField, DateField, Stepper, ChoiceCards, Segmented, BodyRegionPicker,
CheckboxList with "Hiçbiri", AnswerSummary.
**Notes from İP-45 (lead, 2026-12-10):** İP-45 owns the components both sides use (PageHeader with BackLink, Badge, CardTitle, ProgressBar, RatingScale, WeekSwitcher, DayCard + DayCardList, ChangeList), so panel page packages wait for İP-45 too. Left to page packages: exercise card and week strip (§ 7.13, § 7.14) → İP-12b; past plan row (§ 7.30) → İP-24b; step list (§ 7.31) → İP-24b; line chart (§ 7.33) → İP-25b; SUS item card → İP-36b.
**Notes for every page package (Phase 1b):** a page calls its real API client (`web/src/api/<area>.ts`, written by
the page package from `docs/api/<area>.md`) and adds example answers in `web/src/api/mocks/<area>.ts`; it is built and
tried with `VITE_API_MOCK=1`. If its `a` package is ✅ before the page is finished, the page is tried against the real
server too; otherwise the prototype trial does it.

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-43a | Server foundation for parallel work: one router per area (`server/src/<area>/router.ts`, empty, all mounted in `routes.ts` with `mountRouter()`), one schema file per area re-exported from `db/schema/index.ts` (empty until its package adds a table), `ERR_` codes as one list per area composed in `errors/codes.ts` (existing codes keep their status); nodemailer mail service sending through Mailpit locally (KAPSAM § 5; templates come with their packages); `CLAUDE.md` › Gotchas: one migration per package, the later branch merges `main` and regenerates its own | — | any ready | ✅ | fehmi/parallel-server-foundation |
| İP-43b | Web foundation for parallel work: `web/src/strings/tr.ts` split into one file per area (`tr.ts` only composes; `ERR_` messages per area), one route module per area (`web/src/pages/<area>/routes.tsx`, empty until its package fills it; `router.tsx` imports every module and keeps the guards and the admin-only "not found" rule), every page address from `design/ekranlar.md` in `routes.ts`; a dev-only mock switch: with `VITE_API_MOCK=1` `api/client.ts` answers from `api/mocks/<area>.ts` (registry per area, never in a production build, a test that the build leaves it out) | — | any ready | ✅ | fehmi/parallel-web-foundation |
| İP-44 | Panel shared components from the design language (`design/tasarim-dili.md` § 7): the İP-03 pattern parts (BackLink, PageHeader, data table with the phone layout, filter bar, pagination, detail list) and every component two or more panel or admin pages use (status and approval badges, version-conflict alert…); a component one page uses stays in that page's package; tried on a temporary demo route at 375 px and desktop, removed before the commit | İP-43b | any ready | ✅ | fehmi/panel-components |
| İP-45 | User-side shared components from the design language: every component two or more of TD-1, PL-1…PL-6, EX-1, EX-2, PR-1, ST-1…ST-3, SU-1, AU-3…AU-5 use (plan state badge, progress bar, week switcher, exercise card, chart, pain / difficulty scale…); a component one page uses stays in that page's package; tried on a temporary demo route, removed before the commit | İP-43b | any ready | ✅ | fehmi/user-components |
| İP-46 | User-side API contracts: one `docs/api/<area>.md` per area (method, path, request, response with an example, `ERR_` codes, who may call it) and the zod request / response schemas in `server/src/<area>/contract.ts`, for `plan` (İP-11a), `today` (İP-12a), `exercise-day` (İP-23a), `reassessment` (İP-24a), `progress` (İP-25a), `password-reset` (İP-33a), `profile` (İP-35a), `sus` (İP-36a); from KAPSAM, the design notes in this file and `design/ekranlar.md`; an `ERR_` code KAPSAM does not name goes to "Sona kalanlar" | — | any ready | ✅ | fehmi/user-api-contracts |
| İP-47 | Panel API contracts, same form: `panel-exercises` (İP-15a, with `ERR_VERSION_CONFLICT`), `panel-rules` (İP-16a), `panel-review` (İP-17a), `admin` (İP-34a, with AU-5 set new password), `statistics` (İP-36a); no name, email or birth date in any panel answer but the admin user list (K-19, K-24) | — | any ready | ✅ | fehmi/panel-api-contracts |
| İP-48 | Test database lock for parallel worktrees: `npm test` takes a MySQL named lock (`fizyoplan_test_suite`) for the whole run in `server/tests/helpers/global-setup.ts`, so runs from parallel worktrees wait for each other instead of breaking each other's rows (added 2026-12-10 after random failures) | — | any ready | ✅ | fehmi/test-db-lock |
| İP-49 | Clean test database on every run: after the İP-48 lock, `npm test` drops every table of `<DB_NAME>_test` (incl. `__drizzle_migrations`) and migrates from empty, so migration rows left by unmerged branches never make drizzle skip a migration (added 2026-12-10) | İP-48 | any ready | ✅ | fehmi/test-db-reset |

## Prototype 1 — A user fills in the survey and approves a 4-week plan (fake AI)

Moved before the real AI (Fehmi, 2026-12-06): the plan request runs with an `AiProvider` interface and a fake provider
that picks deterministically from the candidate list, so the whole flow works before the provider is chosen
(Prototype 4).

**Notes from İP-08 (clinical core, `server/src/domain/clinical/`):**
- İP-09: map the rows to the clinical input types (`types.ts`); `ClinicalRule` condition / constraint JSON follows the
  shapes in `rule-data.ts` (the seed too); rule versions are integers ≥ 1; `PlanExercise` carries `exerciseVersion`.
- İP-10a: a survey answer "none" (red flags, chronic conditions) is an empty array, never a `'none'` item.
- İP-11a: the library passed to K-8 holds only the current version of each exercise; store `ruleVersion` from
  `filterSuggestions`.
- İP-23a: a K-13 result `suspend` with reason `threshold_unreadable` still saves the feedback and suspends; keep the
  feedback that suspended the plan, İP-24a passes it to K-14.
- İP-24a: suspended → under_review → K-14 result in one transaction; on `failed` roll back (the plan stays
  suspended). Pass K-14 every (exercise id, version) the plan uses.

**Notes from İP-09 (data model, `server/src/clinical-data/`, seed `db:seed-content`):**
- Read only through `server/src/clinical-data/index.ts`: `readCurrentLibrary` (K-7/K-8 input), `readClinicalRules`
  (highest version per `rule_key`), `readListItems(kind)`, `readExerciseVersions`, `readLockedExerciseIds`.
- İP-10a: survey options come from `readListItems` (`{key, label}`); validate survey keys against them.
- İP-15a: an edit inserts a new `ExerciseVersion` with `approved = false`; "Onayı kaldır" sets
  `Exercise.approval_removed = true`, approving again clears it (K-16, K-17); validate `version ≥ 1` and the
  `https://` video URL on write (the database checks only the version).
- İP-16a: keep a rule's `type` fixed for its `rule_key` (the database does not); decide how a rule is withdrawn
  (today the newest version of every key is in force).
- İP-23a: `PlanExercise.locked` comes from `readLockedExerciseIds`.
- İP-41: never move rows of `Exercise.is_test_content = true`; `ClinicalRule.condition` / `constraint` are MySQL
  reserved words (backticks in hand-written SQL); the list key column is `item_key`.

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-09 | Data model slice 1: `Exercise`, `ClinicalRule` (types `red_flag`, `threshold`, `intensity_limit`, versioned), chronic-condition and red-flag lists; draft seed: lists and θa = 7, θz = 9 marked "uzman onayı bekliyor" (K-18), about 20 sample exercises over the four regions, approved by the seeded expert so the candidate list is not empty, marked as test content and never moved to the live database (İP-41) 🧪 | İP-07a | İP-07b | ✅ | fehmi/data-model-1 |
| İP-10a | Survey API: `HealthSurvey` (each update a new row), list endpoints, field rules of KAPSAM § 6 and K-3 🧪, own data only (K-2) 🧪 | İP-07a, İP-09, İP-43a | any ready | ✅ | fehmi/survey-api |
| İP-10b | **SV-1 Health survey** (steps, body-region picker, age from the birth date, per-field errors, summary) | İP-07b | İP-10a | ✅ | fehmi/survey-page |

**Notes for İP-10a (from İP-10b, the contract the page is built against, `web/src/api/survey.ts`):**
- `GET /api/survey/options` → `{ chronicConditions: {key, label}[], redFlags: {key, label}[] }` in list order (labels
  are specialist content from `ClinicalListItem`).
- `GET /api/surveys/current` → `{ age, survey: null | {id, createdAt, heightCm, weightKg, activityLevel, painRegions,
  chronicConditions, redFlags, recentSurgery, traumaHistory} }`; `age` from the birth date (the session user has none).
- `POST /api/surveys` with the answers ("Hiçbiri" = `[]`) → 201 `{ survey }`; 400 `ERR_INVALID_INPUT` with `fields`
  (`painRegions.0` style paths map to the right step). Height whole number, weight at most one decimal (KAPSAM § 6).
- The page lives at `/anket`; after a real server exists, try SV-1 end to end in the browser (İP-10b used a mock).
| İP-11a | Plan request API: `ExercisePlan`, `PlanExercise`; `AiProvider` + fake provider; versioned prompt template and JSON-schema check, only the K-6 fields leave the server (K-6) 🧪; strict order and one transaction (K-5) 🧪; risk and clinical filter from İP-08 (K-4, K-7, K-8) 🧪; one open plan (K-9) 🧪; approve / reject (K-11) 🧪; plan-request rate limit (K-27) | İP-08, İP-10a, İP-46 | any ready | ✅ | fehmi/plan-api |
| İP-11b | **PL-1 Creating the plan**, **PL-2 Risk warning**, **PL-3 Plan could not be created**, **PL-4 Plan preview and approval** | İP-45, İP-46 | any ready | ✅ | fehmi/plan-pages |
| İP-12a | Today API: current plan with state, today's exercises and the week's progress | İP-11a | any ready | ✅ | fehmi/today-api |
| İP-12b | **TD-1 Today** (no survey / no plan / pending / active / suspended), user menu (Bugün, Planım, İlerleme, Profil) | İP-45, İP-46 | any ready | ✅ | fehmi/today-page |
| İP-13 | Prototype 1 trial in the browser (375 px and desktop) + seam review (sign-up → survey → risk → plan → approval → Today, SV-1 against the real server; every `ERR_` code has a Turkish message) | İP-07b, İP-10a, İP-11a, İP-11b, İP-12a, İP-12b | any ready | ✅ | fehmi/p1-fixes |
| İP-50 | Prototype 1 trial fixes (from İP-13): plan and today web types match the server, "Plan oluştur" with an active plan goes to Today, admin log label for `expert_password_resent`, panel-review doc threshold sentence | İP-13 | any ready | ✅ | fehmi/p1-fixes |

## Prototype 2 — The expert manages exercises and clinical rules and reviews plans

**Notes from İP-14 (panel designs, `design/ekranlar.md` § 16 XP-4f, § 20-24; KAPSAM K-16, K-18, § 4.1, § 6, § 9.3):**
- İP-15a and İP-16a: saving an exercise or rule whose version changed after the form was opened returns
  `ERR_VERSION_CONFLICT` (the request carries the version it edited); "Yine de kaydet" sends again as the next version.
  The answer says who saved which version and when, so the form can show it.
- İP-16a: `ClinicalRule` gets approved flag, approved by and approved at; the rules read for K-4, K-8 and K-13 are the
  latest **approved** version per `rule_key`, or the latest draft if none is approved (today `readClinicalRules` reads
  the highest version: change it, test-first). One `threshold` rule; one `red_flag` rule per red-flag list item; a new
  rule from the panel is an `intensity_limit`; the type never changes; no delete. Rule fields: description ≤ 500,
  thresholds whole 0–10, an intensity limit needs at least one of max sets / reps / duration (KAPSAM § 6).
- İP-16b: XP-8 is new (read-only, "Onayla" for experts, no dialog, no "remove approval"); XP-6 fields by type, no JSON.
- İP-17a: XP-1 opens filtered to "not reviewed", newest first; each row shows the latest decision; XP-2 shows the
  other experts' decisions and the survey the plan was built from.

**Notes from İP-15a:** İP-11a / İP-23a — fill `readActivePlanCounts` in `server/src/clinical-data/exercises.ts` (today always `[]`) from the plan tables (active, suspended, under_review). İP-11a — derive `mode` from `ExerciseVersion.measure` (reps → reps, duration → timed).
**Notes from İP-47 (contracts in `docs/api/`):** İP-15a — owns `ERR_VERSION_CONFLICT` and the `AppError` extension for its `conflict` field, adds the `measure` column, and writes the error-shape extension into `CLAUDE.md` › Decisions through the lead; İP-16a only uses them. İP-34a — `LoginLog` gets new events (`password_reset_requested`, `password_set`, `expert_created`, `expert_deactivated`, `expert_reactivated`), a failure-reason column and an acting-admin column; move `newSecret` to a zod-only module (`auth/password-rule.ts`) so contracts load no settings. İP-34b — after `ERR_EMAIL_NOT_SENT` go to the expert's detail page (AD-3c), not back to the form. Panel-review and user-side plan field names may differ (İP-46 vs İP-47); İP-17a maps both from the same tables.

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-14 | Panel page designs on the İP-03 patterns: **XP-1 Plans**, **XP-2 Plan review**, **XP-3 Exercises**, **XP-4 Exercise form** (video preview), **XP-7 Exercise detail** (approval buttons), **XP-5 Clinical rules**, **XP-6 Clinical rule form**; the exercise pages start from the İP-03 samples; new page **XP-8 Clinical rule detail** (rule approval) and the version-conflict state XP-4f | İP-03 | İP-09…İP-13 | ✅ | fehmi/remaining-page-designs |
| İP-15a | Exercise API: list and filters, create / edit with version + 1, video URL required (KAPSAM § 6), new or edited starts unapproved (an edited approved exercise leaves new plans until approved; existing plans keep their version, not locked), approve / remove approval by `expert` only with approver and time (K-16) 🧪; an unapproved exercise never enters the candidate list (K-17) 🧪 | İP-09, İP-43a, İP-47 | any ready | ✅ | fehmi/exercise-api |
| İP-15b | **XP-3 Exercises**, **XP-7 Exercise detail**, **XP-4 Exercise form** | İP-44, İP-45, İP-47 | any ready | ✅ | fehmi/exercise-pages |
| İP-16a | Clinical rule API: list, create / edit with version, draft / approved state, approve by `expert` only with approver and time, the latest approved version in force (else the latest draft), type fixed, no delete (K-16, K-18) 🧪 | İP-15a | any ready | ✅ | fehmi/rules-api |
| İP-16b | **XP-5 Clinical rules**, **XP-8 Clinical rule detail**, **XP-6 Clinical rule form** | İP-44, İP-45, İP-47 | any ready | ✅ | fehmi/rule-pages |
| İP-17a | Plan review API: anonymised plans with user code, survey values, plan, status and progress; one decision per expert, changeable, never changes the plan (K-19) 🧪 | İP-11a, İP-47 | any ready | ✅ | fehmi/review-api |
| İP-17b | **XP-1 Plans** (filters), **XP-2 Plan review** | İP-44, İP-45, İP-47 | any ready | ✅ | fehmi/review-pages |
| İP-18 | Prototype 2 trial + seam review (an exercise added and approved in the panel reaches a new plan; removing approval keeps it out; no name, email or birth date in any panel view) | İP-15a, İP-15b, İP-16a, İP-16b, İP-17a, İP-17b | any ready | ✅ | fehmi/p2-trial |
| İP-51a | Exercise measure, server (K-8, KAPSAM § 6, Fehmi 2026-12-11): the sets range and the chosen measure's range are required, the other range is empty (nullable columns, a migration that empties the unused range of existing exercises); the candidate list sent to the AI carries only the exercise's own range; a plan exercise stores sets + reps or sets + duration; K-8 and K-14 check and reduce only the values the exercise has 🧪 (test-first); contract, `docs/api/panel-exercises.md` and seed content follow | İP-15a, İP-11a, İP-24a | any ready | ✅ | fehmi/measure-server |
| İP-51b | **XP-4 Exercise form**: only the chosen measure's range is shown and required (the design already hides the other); XP-7 and the user pages show only the measure the exercise has | İP-15b | any ready | ✅ | fehmi/measure-web |
| İP-52 | **AD-3 Expert account**: "Geçici şifreyi yeniden gönder" in the "İlk giriş bekleniyor" box, calling `POST /api/admin/experts/:id/resend-password` (exists); designed first with `tasarim` mode 5 (button, success and error states) (Fehmi, 2026-12-11) | İP-34b | any ready | ✅ | fehmi/design-resend-password, fehmi/resend-password |
| İP-53 | Version conflict on the client: `web/src/api/client.ts` keeps the 409 `conflict` object of `ERR_VERSION_CONFLICT`; XP-4 and XP-6 show who saved which version from it instead of re-reading the record (K-16) (Fehmi, 2026-12-11) | İP-15b, İP-16b | any ready | ✅ | fehmi/version-conflict |

## Content track — the library and videos (no code)

**Before İP-19:** decide KAPSAM § 11 "Who is the physiotherapist / specialist who approves exercises, lists and
thresholds" and record it in KAPSAM.
**Before İP-41:** decide KAPSAM § 11 "Final red-flag list, chronic-condition list, θa/θz and intensity limits" (work of
İP-19) and record it in KAPSAM.
**İP-20 done (2026-12-11):** 3D mannequin videos made with `video/` (KAPSAM § 2, `CLAUDE.md`); recipe: one exercise =
one `video/egzersizler3d/<slug>.js`, `node render.mjs <slug>`, copy `cikti/<slug>.mp4` to `web/public/videolar/`. Was: where the
video files are stored is recorded in `CLAUDE.md` (KAPSAM § 8: storage/CDN without user data).

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-19 | Specialist lists: the red-flag list, the chronic-condition list, θa / θz and intensity limits reviewed and approved by the specialist, entered as clinical rules (KAPSAM § 7) | İP-18 | any code package | ⬜ | |
| İP-20 | Video tool and recipe: try the chosen tool on 5 exercises (looping, silent, short), fix format, length, file size and storage; plan B images + text if it fails (KAPSAM § 2) | — | any code package | ✅ | fehmi/video-tool |
| İP-54 | Videos from our own server (KAPSAM § 2, § 6, Fehmi 2026-12-11): MP4 files in `web/public/videolar/` served at `/videolar/` by Vite and nginx; `videoUrl` accepts only `/videolar/<name>.mp4` on the server (zod) and the XP-4 form, with the form's help and error texts; CSP `media-src 'self'`; the video player shows a same-origin file; seed content points at `/videolar/<slug>.mp4` | İP-15a, İP-15b | any ready | ✅ | fehmi/video-serving |
| İP-21 | Exercise library: at least 100 exercises over the four regions entered in the panel with steps, limits, contraindications and a video, approved by the specialist (200 is the target); if specialist support is late, narrow to lower back + neck (KAPSAM § 2) | İP-18, İP-19, İP-20 | any code package | ⬜ | |

## Prototype 3 — The user does the plan day by day

**Notes from İP-12b (Today page):** İP-36b fills `web/src/pages/today/SusOfferSlot.tsx`. İP-23b: after EX-2 saves, focus goes to the next card's "Başla" (TD-1f) — leave a history-state flag the Today page reads (the shell's RouteFocus moves focus to h1 today); toasts like "Kaydedildi." are shown by the sending page.

**Notes from İP-24b:** İP-24a — every `changes[]` item of `POST /api/reassessment/start` carries `mode` (reps | timed), required by the contract.

**Notes from İP-12a:** İP-23a — `server/src/today/service.ts` has three TODOs to connect: the done-marks reader, the real suspension record (the `suspended` state uses a placeholder until then: now, first exercise, no reasons) and the K-15 "all done" branch. İP-36a — fill `readSusOffer`. A finished plan is closed on GET /api/today (conditional UPDATE, idempotent).

**Notes from İP-23a:** İP-24a — the feedback that suspended a plan is the `ProgressRecord` with `suspendedPlan = true`, read with `readSuspension(planId)` (`server/src/exercise-day/marks.ts`); pass its pain and difficulty to K-14.

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-22 | Page designs: **PL-5 My plan**, **PL-6 Plan suspended / reassessment**, **PR-1 Progress**, the locked-exercise state on TD-1 and EX-1 (K-17) | İP-02 | İP-15a…İP-18 | ✅ | fehmi/remaining-page-designs |
| İP-23a | Marking done API: `ProgressRecord`, `Feedback`; owner only, `active` only, day 1 … today, once, pain and difficulty required (K-12) 🧪; suspension in the same transaction (K-13) 🧪; locked exercises cannot be marked and do not count (K-17) 🧪 | İP-12a | any ready | ✅ | fehmi/marking-api |
| İP-23b | **EX-1 Exercise detail and video** (timer, "hareketiniz otomatik kontrol edilmez" notice, locked state), **EX-2 Done + feedback**, done marks on TD-1 | İP-12b, İP-45, İP-46 | any ready | ✅ | fehmi/exercise-day-pages |
| İP-24a | Reassessment and completion API: `suspended` → `under_review` → adjusted `active` or `terminated` + referral (K-14) 🧪; completion when all done or at the end date, daily and when opened (K-15) | İP-23a | any ready | ✅ | fehmi/reassess-api |
| İP-24b | **PL-6 Plan suspended / reassessment**, **PL-5 My plan** (week switcher, status, dates, past plans) | İP-45, İP-46 | any ready | ✅ | fehmi/my-plan-pages |
| İP-25a | Progress API: done / not done per week, D for the current plan (Denklem 4), pain and difficulty over time | İP-24a | any ready | ✅ | fehmi/progress-api |
| İP-25b | **PR-1 Progress** | İP-45, İP-46 | any ready | ✅ | fehmi/progress-page |
| İP-26 | Prototype 3 trial + seam review (mark → suspend → reassess → active or ended; an exercise locked in the panel shows on TD-1 and EX-1; the end date completes the plan; Today → exercise detail in at most 3 interactions, GŞÖA § 6.7) | İP-15a, İP-23a, İP-23b, İP-24a, İP-24b, İP-25a, İP-25b | any ready | ✅ | fehmi/empty-body-post, fehmi/reassess-removed-text |

## Prototype 4 — The real AI builds the plan

**İP-27 decided (Fehmi, 2026-12-11):** Claude Haiku 5.5, cheap and fast first (KAPSAM § 2, `CLAUDE.md`); İP-27 is now
the confirmation run `npm run ai:trial` (from İP-28) on about 20 fixed anonymised profiles once the key is in place. The provider accounts and keys are Fehmi's (sign-ins and
secrets), so İP-27 waits for Fehmi; in the orchestra it goes on "Sona kalanlar".

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-27 | AI provider choice: a fixed set of about 20 anonymised profiles with expected qualities; compare 2–3 providers on JSON-schema support, answer quality after the clinical filter, time, cost and KVKK retention terms; decide whether the rule-based plan B is needed (KAPSAM § 11) | İP-11a | any ready | 🟨 | — |
| İP-28 | Real `AiProvider`: model id in config, HTTPS, 30-second timeout, `ERR_AI_*` mapping, a test that the request holds only the K-6 fields (K-6) 🧪, per-user plan-request limit as a cost cap (K-27) | İP-27 | any ready | ✅ | fehmi/ai-provider |
| İP-29 | Prototype 4 trial + seam review: the whole user flow with the real AI on the fixed profiles; a risky profile never reaches the AI; error and timeout show PL-3 | İP-26, İP-28 | any ready | ⬜ | |

**Notes for İP-28 (from İP-27):** if the model fails the tests, add a rule-based provider package here (it uses the
same candidate list and never skips the clinical filter, KAPSAM § 2).

## Private test server

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-30 | Private test server (Fehmi approves every step): the Compose setup on a server behind HTTPS, not public, with test data only; check the `Secure` / `SameSite` cookie, `/api` proxy, a real email sent through a test SMTP account, and a migration on a schema with rows | İP-26 | İP-27, İP-28, İP-29 | ⬜ | |

## Before release — cross-cutting packages

Turkish email texts live in `server/src/mail/texts/<area>.ts` (recorded in `CLAUDE.md` › Decisions by İP-43a).
İP-33a … İP-36b no longer run in series (Phase 1b gives each its own files); "Önce" lists the tables they need.
İP-35a comes last on the server: account deletion removes the user's rows from every table. They do not need the real
AI; only İP-37b waits for İP-28 (the privacy text names the AI provider).
**Notes from İP-46 (contracts in `docs/api/`):** İP-33a — unknown and closed emails get a dummy code record like real accounts (so confirm never reveals an account); keep dummy and real records in the same store (a restart must not make them differ); constant-time comparison. İP-35a — deleting a user also deletes the expert decisions (`PlanReview`, K-19) on that user's plans, or the foreign key stops the deletion.
**Notes from İP-34b (admin pages):** İP-34a — `/auth/me` and the sign-in answer return `mustChangePassword` and `title` (`server/src/auth/middleware.ts` `toPublicUser`); then move the `/auth/me` mock from `web/src/api/mocks/admin.ts` into `mocks/auth.ts`.
**Notes from İP-33a:** İP-35a — reset-code rows are not linked to `User`; find them with `emailKeyOf(email)` (`server/src/password-reset/reset-code.ts`) when deleting an account. İP-34a — `LoginLog` event `password_reset_requested` can be logged on request once it exists. Welcome mail sender: `server/src/auth/welcome-mail.ts`.
**Notes from İP-07a (sign-in server, `server/src/auth/`):**
- Protected routes use `requireAuth` then `requireRole(...)`; a session ends everywhere by `session_version + 1`
  (atomic SQL, as in sign-out).
- İP-33a: a reset increments `sessionVersion` and writes `LoginLog` event `password_reset`.
- İP-34a: `User.mustChangePassword` exists (seed accounts set it) but nothing enforces it yet: block every route but
  "set new password" while it is true and add it to the `/auth/me` user; expert-account changes write `LoginLog`
  event `expert_account_change`.
- İP-35a: before deleting a user, set their `LoginLog` rows to `subject = 'deleted_user'` (the FK then sets
  `user_id` to NULL).
- İP-40 (from İP-28): the live server sets `DEPLOY_ENV=live`, `AI_PROVIDER=anthropic` and the key; the local Docker
  app defaults to the fake AI.
- İP-40: `trust proxy` is 1 (nginx only); if another proxy is put in front, raise it or every user shares one
  rate limit.
İP-31 design notes (2026-12-10): İP-33a — "Kodu yeniden gönder" 60 s after the last code, a new code makes the older
one invalid (K-23). İP-34a — the new password must differ from the temporary one (K-24). İP-35b — "Ayarlar" (ST-2b) also
in the expert and admin panel menu; ST-3 shows all own data in sections, no download; deletion in a dialog with the
password, then AU-2e. İP-36a/b — SUS offer card on Today, "Sonra" hides it until the next day (`Europe/Istanbul`), the
survey also opens from Profile until answered, the user never sees the score; items are SUS-TR word for word
(KAPSAM § 7, `design/ekranlar.md` § 31).
İP-32 design notes (2026-12-10): İP-34a — optional expert `title` (≤ 30, KAPSAM § 6, a migration); deactivating ends the
expert's sessions at once (session version); a password reset clears the must-change-password flag; no name or email
edit; `LoginLog` events and failure reasons as in `design/ekranlar.md` § 37 (wrong password, unknown account, account
closed, rate limited, wrong code, code expired); user list with role and account filters, newest sign-up first.
İP-34b — experts are opened from Users (AD-2 → AD-3), no own menu item. İP-36a — U uses each plan's latest decision;
D counts only items whose day has come (`Europe/Istanbul`); the t-test is two-sided (K-20, K-21); SUS score ranges in
10-point bins. İP-37a done: İP-35b shows LA-1c with `navigate(paths.landing, { replace: true, state: accountDeletedState })` (`web/src/pages/landing/state.ts`) after ending the session in the session cache first. İP-37a — LA-1 and AU-6 (one page, three sections) as designed; after account deletion LA-1c replaces AU-2e
(whichever of İP-35b and İP-37a finishes second wires it); the signed-out wordmark goes to LA-1; a signed-in visitor to
LA-1 goes to their start page.
**Before İP-37b:** decide KAPSAM § 11 "Final KVKK disclosure and privacy texts" with the advisor and record it in KAPSAM.
The design files cite "İP-37" for the final texts, the logo and the name: that is İP-37b.

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-31 | Page designs: **AU-3 Forgot password**, **AU-4 Reset password**, **AU-5 Set new password**, **ST-1 Profile**, **ST-2 Settings**, **ST-3 My data and account deletion**, **SU-1 SUS survey** (the 10 items from a published Turkish SUS version, source cited) | İP-02 | İP-23a…İP-30 | ✅ | fehmi/remaining-page-designs |
| İP-32 | Page designs: **LA-1 Landing**, **AU-6 Legal texts**, admin pages on the İP-03 patterns: **AD-1 Overview**, **AD-2 Users**, **AD-3 Expert account**, **AD-4 Sign-in logs**, **AD-5 Statistics** | İP-03 | İP-23a…İP-30 | ✅ | fehmi/remaining-page-designs |
| İP-33a | Email and password reset API: nodemailer service, welcome email (KAPSAM § 5); reset with a 6-digit hashed code, 15 minutes, single use, 5 attempts, same answer for unknown emails, older sessions invalid (K-23) 🧪; reset rate limit (K-27); reset logged (K-25) | İP-43a, İP-46 | any ready | ✅ | fehmi/reset-api |
| İP-33b | **AU-3 Forgot password**, **AU-4 Reset password** | İP-43b, İP-46 | any ready | ✅ | fehmi/reset-pages |
| İP-34a | Admin API: overview counts, user list without health data, expert accounts with an emailed temporary password, forced password change, deactivate / reactivate, never delete (K-24) 🧪; expert-account changes written to `LoginLog`; sign-in log list with filters and 1-year retention (K-25) | İP-33a, İP-47 | any ready | ✅ | fehmi/admin-api |
| İP-34b | **AD-1 Overview**, **AD-2 Users**, **AD-3 Expert account**, **AD-4 Sign-in logs**, **AU-5 Set new password** | İP-44, İP-45, İP-47 | any ready | ✅ | fehmi/admin-pages |
| İP-35a | Profile and deletion API: edit name, all own data (İG-09), account deletion with password, all rows at once, sign-in logs show "silinmiş kullanıcı", experts and admins cannot delete themselves (K-22) 🧪 | İP-34a, İP-36a | any ready | ✅ | fehmi/account-delete-api |
| İP-35b | **ST-1 Profile**, **ST-2 Settings** (theme, font size), **ST-3 My data and account deletion** | İP-45, İP-46 | any ready | ✅ | fehmi/profile-pages |
| İP-36a | SUS and statistics API: `SusResponse`, offered after 7 active days or at the end, answered once, "Sonra"; score Denklem 5 and n, mean, s, t, p Denklem 6 (K-21) 🧪; U and D (K-20); plans by status | İP-17a, İP-25a | any ready | ✅ | fehmi/sus-api |
| İP-36b | **SU-1 SUS survey** (with the offer card on TD-1), **AD-5 Statistics** | İP-23b, İP-44, İP-45, İP-47 | any ready | ✅ | fehmi/sus-pages |
| İP-37a | **LA-1 Landing** and **AU-6 Legal texts** with the draft texts of `design/ekranlar.md` (split 2026-12-10) | İP-43b | any ready | ✅ | fehmi/landing-legal-pages |
| İP-37b | Final texts (KVKK disclosure, explicit consent, privacy policy naming the AI provider) in AU-6 and the AU-1 dialog; the real logo and name in LA-1, the shells and the favicon | İP-28, İP-37a | any ready | ⬜ | |
| İP-38 | Polish before release: Chrome, Firefox and Edge here, Safari on a teammate's device or reported "not tested" (no Mac); light, dark and high-contrast themes and font sizes on every page; keyboard only; 375 px; WCAG contrast check (İG-16); loading, empty and error states on every page; K-28 notice on every user page; the fix packages of the trials | İP-11b, İP-12b, İP-15b, İP-16b, İP-17b, İP-23b, İP-24b, İP-25b, İP-33b, İP-34b, İP-35a, İP-35b, İP-36b, İP-37a | — | 🟨 | fehmi/polish |
| İP-39 | MVP seam review + end-to-end trial on the test server (user: sign-up → survey → plan → days → suspension → reassessment → completion → SUS → account deletion; expert: exercise → approval → plan review; admin: expert account → logs → statistics) | İP-29, İP-30, İP-37b, İP-38 | — | ⬜ | |

Notes for İP-37b (from İP-01):
- The logo and the app name are decided with the team; until then the design language uses a placeholder wordmark
  ("FizyoPlan" as text). The logo goes into LA-1, the app shells and the favicon in this package.
- The name is final before the domain is chosen in İP-40.

## Release

**Before İP-40:** decide KAPSAM § 11 "Live hosting, domain, HTTPS and email service for the SUS test" and record it in
KAPSAM. The public release is 3–4 weeks before the SUS test (June 2027).

| No | Work package | Önce | Paralel | Status | Branch |
|----|--------------|------|---------|--------|--------|
| İP-40 | Live server + domain + HTTPS + live email service (sender domain) + daily database backup with rotation (deleted accounts leave the backups in the next cycle, K-22) + uptime monitoring (Fehmi approves every live step) | İP-39 | — | ⬜ | |
| İP-41 | Live data: migrations on a copy of the live schema with rows, admin and expert accounts, the specialist-approved lists and the exercise library moved to the live database (Fehmi approves every write) | İP-21, İP-40 | — | ⬜ | |
| İP-42 | Public release + smoke test on the live site (sign-up, plan, marking, email) | İP-41 | — | ⬜ | |

🧪 = a critical test is written in this package (see `CLAUDE.md` › Critical tests).

## Plan changes

| Date | Change | Reason | İP |
|------|--------|--------|----|
| 2026-12-06 | Board created | Stage 5 | — |
| 2026-12-06 | User menu: top bar with a phone menu panel instead of a bottom bar (KAPSAM § 9) | A website, not a mobile app (Fehmi) | İP-01, İP-06 |
| 2026-12-06 | New page XP-7 Exercise detail with the approval buttons (XP-4 keeps only editing); an edited approved exercise awaits approval without locking existing plans (K-16); the exercise video URL is required (KAPSAM § 6) | Detail pattern of İP-03; no exercise reaches a user without a video (Fehmi) | İP-03, İP-14, İP-15a, İP-15b |
| 2026-12-10 | New page XP-8 Clinical rule detail with rule approval; the latest approved rule version is in force (else the latest draft); rule type fixed, no delete, lists read-only in the panel (K-18); version conflict on exercise and rule forms (K-16) | İP-14 question round (Fehmi) | İP-14, İP-15a, İP-16a, İP-16b, İP-17a |
| 2026-12-10 | Resend the reset code after 60 s (K-23); new expert password differs from the temporary one (K-24); SUS offer on Today with "Sonra" until the next day, no score for the user, SUS-TR items (K-21, § 7); Settings in the panel, My data on the page, deletion in a dialog (§ 9.2); password change while signed in moved to later (§ 10) | İP-31 question round (Fehmi) | İP-31, İP-33a, İP-34a, İP-35b, İP-36a, İP-36b |
| 2026-12-10 | Rebuilt for the most parallel work: new Phase 1b (per-area files İP-43a/b, shared components İP-44/45, API contracts İP-46/47); page packages wait only for components and contracts, server packages only for the tables they need; trials hold no chain; İP-37 split into 37a (pages, draft texts) and 37b (final texts, logo); "Paralel" = any ready; Phases 0 and 1 compressed | Stage 7 orchestra with no cap (Fehmi) | İP-10a…İP-39, İP-43a…İP-47 |
| 2026-12-10 | New İP-48: test-run lock for parallel worktrees | Parallel `npm test` runs on the shared `fizyoplan_test` broke each other (lead) | İP-48 |
| 2026-12-10 | New İP-49: empty the test database on every run | Stale migration rows from unmerged branches made drizzle skip migrations in `fizyoplan_test` (lead) | İP-49 |
| 2026-12-10 | Prototype 1 trial done (İP-13, browser on the real server: sign-up → survey → plan → approve → Today); new fix package İP-50 | Trial findings become fix packages | İP-13, İP-50 |
| 2026-12-11 | End-list answers: an exercise has only the range of its own measure (K-8 note, § 6) → İP-51a/b; "Geçici şifreyi yeniden gönder" on AD-3 → İP-52; the client keeps the version-conflict object → İP-53; no video length on Today; the other safe choices and the page addresses stay | Fehmi's answers to "Sona kalanlar" | İP-51a, İP-51b, İP-52, İP-53 |

## Sona kalanlar (end list)

Autonomous mode (stage 7, Fehmi 2026-12-09): every open point found while building goes here, one line each
(package, what, why, the safe choice taken or the command held). Fehmi answers the whole list once, before release.
Answered by Fehmi (2026-12-11), closed: exercise form ranges → B, only the chosen measure (İP-51a/b); resend the
temporary password on AD-3 → added (İP-52); version-conflict object on the client → fixed (İP-53); no video length
on Today (stays hidden); Plan inceleme suspension box (İP-23a) and reassessment source (İP-24a) → the safe choices
stay; Turkish page addresses (İP-43b) stay; production CSP `media-src` → decided with the video host (İP-20).
Still open below: everything not named here.
- İP-51b (Egzersiz formu / Plan inceleme): the form sends the unused range as null; Plan inceleme rows show "sets × reps",
  "sets × N sn" or only the sets when no value exists (the panel item has no `mode`). Safe choices taken.
- İP-51a (exercise measure, server): a range sent for the unused measure is ignored and stored null, not refused; an AI
  value for the unused measure is ignored and stored null, the suggestion is kept; an exercise whose own range is empty
  (bad data) is dropped by K-8 and removed by K-14; an explicit null for the chosen range is "invalid", a missing one
  "required". Migration 0012 empties the unused range of existing rows; before it ran on the dev DB the 8 seeded "hold"
  samples were set to measure = duration (Fehmi's yes, 2026-12-11). Safe choices taken.
- İP-28 (AI settings): the local app and tests use the fake AI by default; only `DEPLOY_ENV=live` requires the real
  model (Fehmi: keep going with the fake provider, 2026-12-11). The trial script `npm run ai:trial` is run with Fehmi
  (İP-27); its candidate mapping copies plan creation and follows İP-51a.
- İP-52 (Uzman hesabı ekranı, sarı "e-posta gönderilemedi" kutusu açılışta, hesap yeni açılıp e-posta gitmediğinde): "Geçici şifreyi yeniden gönder" düğmesi o kutuya da kondu (design § 36.2) — approved by Fehmi 2026-12-11, closed.
Already known:
- Content: the specialist is known; their expert account is opened in the release packages (İP-34a / İP-41).
- Videos: the video tool is chosen with Fehmi before release; Claude then produces the videos (İP-20, İP-21).
- İP-46: new codes KAPSAM does not name: `ERR_RESET_CODE_WRONG` (400, wrong code, attempts left) and `ERR_RESET_CODE_INVALID` (400, expired / used / replaced / attempts used up); İP-33a adds them.
- İP-46 (SUS offer, K-21): "7 days active" counted as calendar days since approval (suspended days count too). Safe choice taken; alternative: only active days.
- İP-46 (account deletion, ST-3): wrong-password attempts use the sign-in limiter (K-27 does not name deletion). Safe choice taken.
- İP-46: a risky survey result is a 200 `outcome: "risky"`, not an error; another user's or an unknown plan id → `ERR_FORBIDDEN`; the exercise `mode` (reps / timed) is derived by İP-11a (no field in KAPSAM); PL-5 My plan is served by the reassessment area.
- İP-47: new codes KAPSAM does not name: `ERR_PASSWORD_CHANGE_REQUIRED` (403, every route until the temporary password is changed), `ERR_PASSWORD_SAME_AS_TEMPORARY` (400), `ERR_EMAIL_NOT_SENT` (503); `ERR_VERSION_CONFLICT` (409, named in K-16) carries a `conflict` object — the error shape in `CLAUDE.md` › Decisions gets this extension with İP-15a.
- İP-47 (Egzersiz formu, Doz sınırları): the form shows and requires the sets, reps AND duration ranges, because K-8 checks all three; the design hides the range of the unselected measure. Safe choice taken (A); alternative B: only the selected measure and K-8 changes (KAPSAM).
- İP-47 (Egzersiz ayrıntısı, Onayı kaldır): the API also allows removing approval while a newer version awaits approval (locks the exercise at once); the design shows the button only in the approved state. Safe choice taken.
- İP-47 (Uzman hesabı): if the temporary-password email fails, the account stays and `POST /api/admin/experts/:id/resend-password` sends a new one; the design has no button for it. Recommended: add "Geçici şifreyi yeniden gönder" to the "İlk giriş bekleniyor" box (design change), else only the expert's "Şifremi unuttum".
- İP-47: AU-5 set new password is `POST /api/auth/password` (built by İP-34a); `ExerciseVersion.measure` (reps / duration) is a new column added by İP-15a (existing rows `reps`); caps: sets and reps ≤ 999, duration ≤ 3600 s, steps ≤ 10 000 characters (KAPSAM § 6 sets none); the user code is "K-" + the user id padded to 4.
- İP-10a: the survey offers and accepts the draft chronic-condition and red-flag list items still awaiting specialist approval (KAPSAM § 7: drafts are the only content until approval); handled by the specialist approval before release (İP-19, İP-41).
- İP-12b (Bugün ekranı): no "Video 0:45" on exercise cards — the API has no video length (design shows one). Safe choice: hidden; recommended: store the length with the video (İP-20/İP-21) and show it.
- İP-33b (Şifre sıfırla ekranı): "E-postayı değiştir" is a button that carries the email back (the design says link); opening AU-4 without an email goes to AU-3. Safe choices taken. AU-2's "Şifremi unuttum" link does not carry the typed email yet (AU-3 reads `location.state.email`) — small follow-up in the auth pages.
- İP-25b (İlerleme ekranı): screen readers do not hear the pain/difficulty thresholds (labels hidden, table has none, as designed). Recommended: one sentence with the thresholds in the chart's summary label (design change).
- İP-34b (Uzman hesabı / Giriş kayıtları): texts the design lacks were written (email-not-sent warning, future date in the date range, plain welcome without a name, two ERR_ titles); AU-5 lives in the admin area at `/yeni-sifre`; panel URL params are Turkish here (`sayfa`, `rol`) but English in XP-1/XP-3 — one convention to pick later.
- İP-15a: an approval-removed exercise counts as "pending" in the list and summary; the approver shown is "Ad Soyad" (no title column yet); re-approving after removal overwrites the first approver and time (contract says so; history is lost). Safe choices taken.
- İP-15b (Egzersiz ayrıntısı / formu): an older version opened with `?version=N` is read-only with an info box (no design frame); error texts for caps KAPSAM lacks (steps 10 000, video URL 500, sets/reps 999, duration 3600); the page re-reads GET /:id after a version conflict because `web/src/api/client.ts` drops the 409 `conflict` object (Sonra). Production CSP has no `media-src`: external https videos are blocked (web/security-headers.conf) — needs a small package once the video host is known.
- İP-16b (Klinik kurallar / Kural ayrıntısı): "N kural · onay bekleyen yok" when nothing waits; the draft-effect sentence is built for every condition type; on approve conflict the page reloads the newest version and the expert approves again. Safe choices taken.
- İP-11a (K-27, plan request limit): counted per signed-in user, 10 per 15 minutes (KAPSAM gives no number; the SUS group shares one network). A risky label comes from the red-flag list, else the rule's symptom. Safe choices taken.
- İP-33a (K-27, reset limits): per IP 10 code requests and 20 code checks per 15 minutes (KAPSAM gives no numbers); a request within 60 s answers the same 200 and sends nothing; the 5th wrong code answers "invalid". Safe choices taken. Later (Sonra): a per-email hourly cap against repeated requests for someone else's address.
- İP-17b (Plan inceleme): the day rows show "Sürüm 2" under the exercise name because the contract has no region per exercise (recommended: add `region` to the panel-review contract); the survey card's saved date is a row, not a description line. Safe choices taken.
- İP-24b (Planım / Plan askıda / Sonuç): texts for cases the design is silent on were written (several locked exercises, empty reasons, several reductions, resumed with no changes, completed right after, "unassessable" sentence); EX-1 is opened with `?kaynak=plan&hafta=n` (İP-23b reads it). Safe choices taken.
- İP-17a (Planlar listesi): the user-code search matches exactly ("K-0042", "k42", "42"), not partly; the region filter uses the plan's survey pain regions. Account deletion (K-22) also deletes the expert decisions on that user's plans, so the study measure U changes afterwards — recommended to keep (K-22 deletes everything). Safe choices taken.
- İP-23b (Egzersiz detayı / Nasıldı?): texts the design lacks ("Devam et" after pause, "Bu egzersizi yaptınız." on a past day, "Bu egzersiz şu anda açılamıyor…" on ERR_INVALID_STATE); ERR_INVALID_STATE on save always shows the suspended text; the exercise description is not shown (no place in the design); the menu keeps "Bugün" selected when EX-1 is opened from Planım (shell change needed for "Planım"). Safe choices taken.
- İP-11b (Plan hazırlanıyor): the plan request is sent only on in-app navigation; a reload, back/forward or bookmark shows a new entry frame ("Yeni plan", one sentence, "Plan oluştur") — texts not in the design. ERR_INVALID_STATE on create goes to the preview. Safe choices taken.
- İP-35b (Verilerim ve hesap silme): the too-many-attempts box in the deletion dialog uses the general "işlemi durdurduk" text (AU-2c's text talks about signing in); "Kayıt yok" when there is no sign-in yet; "Onaylanmamış plan" for never-approved plans. After deletion the app goes to LA-1c first and LA-1 ends the session. Safe choices taken.
- İP-16a (Klinik kurallar): an empty list counts as not approved; the approved flag is `ClinicalRule.status` (no separate column). Before release the specialist approves the seeded draft rules (until then drafts are in force, K-18). Safe choices taken.
- İP-34a (Giriş kayıtları): a rate-limited sign-in is logged as "unknown account" with reason rate_limited (the limiter answers before reading the body); resending a temporary password is logged as `expert_password_resent` with the acting admin; a new expert gets a placeholder birth date 1980-01-01 (no birth date is asked for experts). Safe choices taken.
- İP-36b (Kullanılabilirlik anketi / İstatistik): after sending or "Sonra" the survey returns to the previous page (Today when opened by address); with p < 0,001 the sentence reads "p < 0,001"; when all SUS scores are equal (s = 0) the t / p tiles and the result box are hidden without a note (design has no frame; recommended to keep). Safe choices taken.
- İP-23a (Plan inceleme, askı kutusu): a plan suspended because the threshold rule could not be read shows no suspension box in the panel (the contract requires threshold numbers). Recommended A: show the exercise and pain/difficulty with "eşik okunamadı" (contract field nullable). Other choices: a suspended plan without a record falls back to now / first exercise; a note of only spaces is stored as no note; marking after the end date is refused. Safe choices taken.
- İP-24a (Yeniden değerlendirme): after a reassessment the plan row still shows the original survey and rule version (`surveyId`, `ruleVersion`); recommended A: store the survey and rule version that set the new doses (new field, small package). A suspended plan without its suspension record (only from data written outside the API) cannot be reassessed — needs an admin/expert way out. "Other recent feedback" for K-14 = feedback since the previous suspension. Safe choices taken.
- İP-25a (İlerleme): a mark counts on its plan day (not the day it was entered); a terminated plan counts all items as planned for D; a locked exercise marked before it was locked stays in the chart but not in the counters. Safe choices taken.
- İP-36a (Kullanılabilirlik anketi): "7 days" = calendar days since approval (suspended days count); "Sonra" hides the offer until the next Istanbul day (extra table `SusSnooze`); the offer appears when any plan qualifies (started + 7 days, or completed/terminated). t-distribution written by hand (no new dependency), checked against reference values. Safe choices taken.
- İP-35a (K-22, K-27): the deletion password limit has its own counter, counted per signed-in user, 10 per 15 minutes (KAPSAM gives no number); "Verilerim" marks a plan that was never approved as not viewable (no "Planı gör" link), pending ones included. Safe choices taken.
- İP-18 (Prototip 2 denemesi, 2026-12-11, with Fehmi signing in): in the browser on Docker an expert added "Deneme köprü kurma"
  with `/videolar/kopru-kurma.mp4` (the video played from our own server), approved it; a new user's new plan contained
  it and not "Kuş-köpek", whose approval had been removed; removing approval of "Leğen kemiği eğme" locked it on Bugün
  (no link, warning text) and on its exercise page (warning only, no video, no "Tamamladım"); panel plan views show only
  the user code. No findings. Left in the dev DB: "Leğen kemiği eğme" is unapproved (re-approve in the panel), the
  trial exercise "Deneme köprü kurma" and the trial user. This also closes İP-26's expert part.
- İP-26 (Prototip 3 denemesi): user part done in the browser on Docker (mark → pain 8 → suspended → survey → "Yeniden değerlendir" → resumed with an exercise removed). Two fixes merged: a bodyless POST was refused (400) so "Yeniden değerlendir" always failed (#60); the result said "dozunu azalttık" when an exercise was removed — a new sentence was chosen (#61, DECISION). Left for the expert sign-in (with İP-18): an exercise locked in the panel shows on Bugün and the exercise page; the "plan completed" path at the end date (covered by API tests).
- İP-38 (Yayın öncesi cilalama): code part merged (#59); Chrome checked by the lead — every user, panel and public page at 375 px in light, dark and high-contrast themes at 100 % and 130 % text (no overflow), keyboard on Bugün and the feedback dialog (skip link, focus visible, focus kept in the dialog, Escape returns focus). Firefox 162, Edge 158 and WebKit 27.2 (Safari's engine) were checked automatically with Playwright on 2026-12-11 (`browser-check/`, Fehmi approved the tool and the browser download): 24 pages in mock mode at 375 and 1280 px, light, dark and high contrast at 130 % text — no console errors, no sideways scroll, the first Tab reaches the skip link, the MP4 videos play in all three. Left: real Safari "not tested" (no Mac); the stale-chunk reload after a new release is tried on the test server.
- İP-43a: Turkish email texts on the server in `server/src/mail/texts/<area>.ts` (the "Before İP-33a" decision was open; safe choice taken by the lead, like specialist content an exception to "Turkish text only in `web/src/strings/`").
- İP-43b: the design gives no page addresses; new Turkish slugs were chosen in `web/src/routes.ts` (marked DECISION: `/plan/olustur`, `/plan/onizleme`, `/plan/askida`, `/plan/yeniden-degerlendir`, `/plan/gecmis`, `/profil/ayarlar`, `/profil/verilerim`, `/egzersiz/:planExerciseId`, `/sifre-sifirla`, `/yeni-sifre`, `/kullanilabilirlik-anketi`, `/tanitim`, `/yasal`, panel detail/new/edit paths). Safe choice kept; change only if Fehmi wants other words.

## Sonra (later)

Goes here, not into code. Items from KAPSAM § 10 are not repeated; this list holds ideas and debt found while working.

### Product ideas

- A mobile app version of FizyoPlan in a later release; Fehmi may build it (KAPSAM § 10, 2026-12-06).

### Technical debt

- Videos reach the live server inside the web image (`web/public/videolar/` is copied into `dist/`); if the library grows
  large, move them to a mounted volume (İP-54 review, 2026-12-11).
- `VersionConflictAlert` moves focus into the box only when it mounts: a second conflict after "Yine de kaydet" updates
  the text without moving focus (role="alert" still announces it); key the box by the conflict version (İP-53 review).
- A missing `measure` (and any missing enum field) answers `invalid` instead of `required`: zod 4 `z.enum` gives
  `invalid_value`; map it to "required" in `server/src/middleware/validate.ts` when the field is absent (İP-51a review).
- The web has no unit-test runner: `pageItems` (pagination) and `shouldBlock` (unsaved-changes guard) were proven with a temporary script in İP-44 and have no permanent test; add vitest to `web/` if more pure web logic appears (İP-44, 2026-12-10).
- Sessions across browser tabs: after sign-out in one tab, another tab shows the old user until its next API call,
  then "Oturumunuzun süresi doldu." (İP-07b, 2026-12-07).
- The design language has no hover colour for the danger button; the web uses `filter: brightness(0.92)` until a
  token is added (İP-06, 2026-12-07).
- `design/tasarim-dili.html` does not show the 2026-12-07 changes of § 7.1 yet (menu panel without scrim, profile
  circle hidden at 130 % on phones, skip link); the `.md` wins until the sample is updated (İP-06).
