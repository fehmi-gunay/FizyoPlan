# FizyoPlan — Product scope (MVP)

> Output of stage 3 (scope), 2026-12-05. Built on the four project documents in `docs/sources/` instead of an idea
> report and a competitor analysis: the project proposal (PÖ, 2026-10-10, `projeöneri.pdf`), the requirements
> specification (GŞÖA, 2026-10-14, `gsoagereksinimlersartnamesionanalizbelgesi.pdf`), the TÜBİTAK 2209-A application
> form (`2209A_Proje_Formu10.docx`) and the preliminary design (ÖT, 2026-11-29, `otontasarimbelgesi.docx`).
> On a conflict between those documents and anything else, the documents win, except the two decisions in § 2
> marked "exception". Requirement and use-case IDs (İG-xx, UCxx) refer to GŞÖA; equations (Denklem 1–6) to the 2209-A form.
> Project setup (stage 4), the work plan (stage 5) and design (stage 6) follow this document.
> If this document and the code disagree, this document is updated first (with Fehmi's approval), then the code.
> English names in parentheses are the matching names in the code. Turkish UI text is quoted as written, with an
> English explanation. The file keeps its Turkish name; code comments cite it (`KAPSAM § 4`, `K-3`), so section,
> rule and screen numbers never change. A removed rule stays as "K-n — removed (date, reason)".
> Items marked **[default]** were not asked in the question rounds; they were set on the safe side and are open to
> review.

## 1. The product in one sentence

An adult with a musculoskeletal complaint (lower back, neck, shoulder, knee) fills in a health survey; the system
first screens for risk, then lets a ready-made AI model pick exercises **only from a specialist-approved library**,
checks every suggestion against clinical rules, and gives a safe 4-week daily/weekly plan with animated videos,
completion tracking and automatic suspension when pain or difficulty gets too high.
Trust promises: free, no ads, the system does not diagnose or replace an examination, a risky user gets no plan but a
referral, the AI never sees identity data, and nothing reaches the user without passing the clinical filter.

## 2. Decisions (stage 3, 2026-12-05)

| Topic | Decision |
|-------|----------|
| Source of truth | The four project documents. On a conflict with the old prototype or with spoken ideas, the documents win. |
| Exception: database | MySQL (the documents say MongoDB; the 2209-A form allows "MySQL or MongoDB"). Fehmi's decision. |
| Exception: UI library | Own design language as CSS design tokens with accessible unstyled components instead of Bootstrap: the WCAG targets (İG-16) and three themes need full control of colour and contrast, and a stock component look is not wanted. Fehmi's decision, tools chosen in stage 4. |
| Code | Written from scratch. The October 2026 prototype is reference only; nothing is carried over without review. |
| First release | Everything in GŞÖA İG-01 … İG-19 plus the growths below. It is the prototype that the SUS test runs on (June 2027). |
| Growth beyond the documents | Expert sees plan progress (anonymised) · admin creates expert accounts, sees the user list and sign-in logs · password reset + welcome email · in-app SUS survey + statistics screen · public landing page · dark theme · a plan completes at its end date. Fehmi accepted all of them. |
| Platform | Responsive web app, 375 px phone width up to desktop; current Chrome, Firefox, Safari, Edge (İG-18, İG-19). UI language Turkish only. |
| Themes | Light, dark and high contrast, plus an adjustable font size (WCAG targets, İG-16, GŞÖA § 5.1). Font size has three steps: "Normal" 100 %, "Büyük" (large) 115 %, "Çok büyük" (very large) 130 %; every page works at 130 % (2026-12-06). |
| Account | Required, email + password. Self sign-up creates only the `user` role. No email verification. |
| Money / ads / tracking | Free, no ads, no third-party analytics. |
| Body regions | Lower back, neck, shoulder, knee only (2209-A). If specialist support is late, the scope narrows to lower back + neck (2209-A risk table). |
| Diagnosis input | The user does not type a diagnosis. They choose pain regions and items from specialist-defined lists (chronic conditions, red-flag symptoms), as in ÖT. |
| Exercise library | At least **100** specialist-approved exercises is the acceptance criterion (2209-A form); **200** is the target (GŞÖA, ÖT). |
| Videos | Every exercise gets a short **animated** video, produced by Claude. If production falls behind, images + text (2209-A plan B). Tool (Fehmi, 2026-12-11): a 3D figure (CC0 Quaternius base character in one plain mannequin colour) posed by code with Three.js, rendered in Chrome and encoded with ffmpeg to a silent, looping H.264 MP4 of one repetition (`video/` in the repo). The files are served by our own server under `/videolar/`; no outside video host (§ 6, § 8). |
| AI | A ready-made LLM behind a provider interface; provider and model chosen by testing in the AI work package (§ 11). AI failure → no plan (İG-14). A rule-based mode that picks from the same candidate list exists only as the documented plan B if the model fails testing (§ 11); it never skips the clinical filter. Provider and model (Fehmi, 2026-12-11): Anthropic, Claude Haiku 5.5 (`claude-haiku-5-5`), chosen for low cost and speed; İP-27 confirms it on fixed anonymised profiles, a stronger Claude model only if it fails. The privacy texts name the provider (İP-37b). |
| Plan length | 4 weeks (28 days). |
| Plans at once | One open plan per user (K-9). |
| Missed days | Can be marked later until the plan ends; at the end date the plan completes and missed items stay "not done" (K-15). |
| Feedback | Pain and difficulty are required when marking an exercise done (K-12). |
| Expert (specialist) | No patient–doctor link. The expert manages exercises and clinical rules, reviews generated plans (suitable / not suitable) and sees their progress, all anonymised (K-19). |
| Admin | Everything the expert does except approving exercises, plus expert accounts, user list (no health data) and sign-in logs. |
| Expert accounts | Created by an admin with a temporary password; the expert changes it at first sign-in (K-24). |
| Exercise approval | Only an expert approves; an expert may approve an exercise they added. Approver and date are stored (K-16). |
| Approval removed | The exercise is locked in active plans until approved again (K-17). |
| Email | Password reset with a code, a welcome email, the expert's temporary password. No reminders. |
| SUS test | Inside the app; the admin sees mean, standard deviation and the one-sample t-test against 68 (K-21). |
| Landing page | A public page before sign-in. |
| Hosting (stage 4) | One server running the app with Docker Compose, behind HTTPS; health data lives only there (§ 8). Provider, domain and live email service are chosen in the release work package, before the SUS test (§ 11). A private test server comes earlier, once the main slices work. |

## 3. Users / roles

| Role | Code name | What they do |
|------|-----------|--------------|
| User (KULLANICI) | `user` | Signs up (18+), fills in the survey, requests a plan, approves or rejects it, does the exercises, marks them done with pain/difficulty, starts a reassessment when suspended, fills in the SUS survey, deletes their account. |
| Expert (UZMAN) | `expert` | Adds and edits exercises and clinical rules, **approves** exercises and clinical rules (K-18), reviews generated plans (suitable / not suitable) and reads their progress — without the user's name or email. |
| Admin (YONETICI) | `admin` | Adds and edits exercises and clinical rules (cannot approve exercises or rules), creates and deactivates expert accounts, sees the user list, sign-in logs and the statistics screen (U, D, SUS). |

- Self sign-up always creates `user`. The role is never taken from a request body (K-2).
- Admin accounts are created only by a server seed command [default]; there is no screen to create an admin.
  The seed runs only with an explicit confirmation flag, never changes an existing account, refuses example
  passwords, and the account it creates must set a new password at first sign-in, as in K-24 (Fehmi, 2026-12-07).
- An expert or admin account does not fill in a survey or get a plan [default].
- Users must be 18 or older, checked from the birth date at sign-up (K-1).

## 4. Core model and flow

```
User                                   System                                  External AI
────                                   ──────                                  ───────────
1. Sign up (KVKK consent, 18+)
2. Fill in the health survey ───────▶  validate fields (K-3)
3. "Plan oluştur" (create plan) ────▶  risk assessment (K-4)
                                       ├─ risky ─────────▶ referral warning, no plan (PL-2)
                                       ├─ unassessable ──▶ "plan could not be created" (PL-3)
                                       └─ eligible
                                          candidate list (K-7) + prompt ──────▶ suggestions (JSON)
                                          schema check (K-6) ◀────────────────┘
                                          ├─ error / timeout / bad schema ──▶ error, nothing saved (PL-3)
                                          clinical filter, Denklem 1 (K-8)
                                          ├─ nothing left ──▶ "plan could not be created" (PL-3)
                                          save plan as pending_approval
4. See the plan, approve / reject ──▶  active / terminated (K-11)
5. Each day: watch video, do it,
   "Tamamladım" + pain + difficulty ─▶ progress + feedback (K-12)
                                       threshold crossed? Denklem 2 (K-13) ──▶ suspended (PL-6)
6. Suspended: update survey,
   "Yeniden değerlendir" ───────────▶  under_review → active (adjusted) or terminated + referral (K-14)
7. All done or end date passed ─────▶  completed (K-15) → SUS survey (K-21)
```

### 4.1 Objects

| Object | Code name | Holds |
|--------|-----------|-------|
| User (Kullanici) | `User` | Email, password hash, first name, last name, title (experts only, optional, e.g. "Dr. Fzt."; 2026-12-10), birth date, role, KVKK consent + time, active flag, must-change-password flag |
| Health survey (SaglikAnketi) | `HealthSurvey` | User, age, height cm, weight kg, activity level, pain regions, chronic conditions, red-flag symptoms, recent surgery, trauma history, created at. Each update is a new row; the newest is the current survey. |
| Exercise plan (EgzersizPlani) | `ExercisePlan` | User, survey it was built from, created/start/end dates, status, clinical-rule version, prompt version, generator (`ai` / `rule_based`) |
| Plan exercise (PlanEgzersizi) | `PlanExercise` | Plan, exercise, exercise version, week 1–4, day 1–7, sets, reps, duration seconds |
| Suggestion (Oneri) | — (in memory only) | Exercise id, week, day, sets, reps, duration — never saved before the clinical filter |
| Exercise (Egzersiz) | `Exercise` | Name, description, step-by-step text, video URL, target region, difficulty, contraindications, set/rep/duration limits, approved flag, approved by, approved at, version |
| Clinical rule (KlinikKural) | `ClinicalRule` | Type (`red_flag` / `threshold` / `intensity_limit`), description, condition (JSON), constraint (JSON), version, approved flag, approved by, approved at (2026-12-10) |
| Feedback (GeriBildirim) | `Feedback` | Plan, plan exercise, date, pain 0–10, difficulty 0–10, note |
| Progress record (IlerlemeKaydi) | `ProgressRecord` | Plan, plan exercise, recorded at, done flag |
| Expert review | `PlanReview` | Plan, expert, decision (`suitable` / `not_suitable`), note, date |
| SUS response | `SusResponse` | User, 10 answers 1–5, score 0–100, date |
| Sign-in log | `LoginLog` | Time, user id (none for an unknown email; the typed email is not stored, Fehmi 2026-12-07), event, result, IP address |
| Error log (HataKaydi) | `ErrorLog` | Operation type, `ERR_` code, time — never health data |
| Password reset code | `PasswordResetCode` | User, code hash, expires at, attempts, used at |

Lists (enums): role, pain region (`lower_back`, `neck`, `shoulder`, `knee`), activity level (`low`, `medium`,
`high`), risk result (`eligible`, `risky`, `unassessable`), plan status, chronic condition, red-flag symptom, rule type.

### 4.2 Plan states (`ExercisePlan.status`, PlanDurumu)

| State | Meaning | Where it comes from |
|-------|---------|---------------------|
| `pending_approval` (ONAY_BEKLIYOR) | Generated and validated, waiting for the user | A plan request passes K-4 … K-8 |
| `active` (AKTIF) | The user is doing it | `pending_approval` → user approves · `under_review` → reassessment eligible (K-14) |
| `suspended` (ASKIDA) | Progress stopped, exercises cannot be marked | `active` → a feedback crosses a threshold (K-13) |
| `under_review` (YENIDEN_DEGERLENDIRMEDE) | Reassessment running | `suspended` → user starts reassessment (K-14) |
| `completed` (TAMAMLANDI) | Finished | `active` → all exercises done, or the end date passed (K-15) |
| `terminated` (SONLANDIRILDI) | Ended without finishing | `pending_approval` → user rejects · `under_review` → risky / unassessable, or no exercise left (K-14) |

`completed` and `terminated` are final. No other transition exists.

### 4.3 Account and access rules

- **K-1** 🧪 Sign-up needs first name, last name, birth date, email, password and KVKK consent = true. Age from the
  birth date must be ≥ 18 (`ERR_AGE_RESTRICTED`). Email is unique (`ERR_EMAIL_EXISTS`). The password is at least 8
  characters with at least one letter and one digit [default] and is stored only as a bcrypt hash.
- **K-2** 🧪 Every protected request needs a valid, time-limited JWT. A user reads and changes only their own survey,
  plans, feedback, progress and SUS answer (`ERR_FORBIDDEN`). Expert routes need `expert` or `admin` as stated per
  screen; admin routes need `admin`. `role`, `status`, `userId`, `approved` and version fields are never taken from
  a request body. A deactivated account cannot sign in.
  No valid session (missing, expired or invalid token, or a token older than the account's session version) →
  `ERR_UNAUTHENTICATED`. Wrong email or password → `ERR_INVALID_CREDENTIALS`, the same answer for an unknown email
  and a wrong password. A deactivated account → `ERR_ACCOUNT_DEACTIVATED`, only after the password is correct. A
  session lasts 7 days (Fehmi, 2026-12-07); sign-out ends the sessions on every device (Fehmi, 2026-12-07).
  Sign-up signs the new user in.
- **K-23** 🧪 Password reset: the user enters an email; the answer is the same whether the account exists or not. A
  6-digit code is emailed, stored only as a hash, valid 15 minutes, single use, at most 5 wrong attempts [default].
  After a reset, older sessions are invalid and the user is signed in.
  A new code can be requested 60 seconds after the last one ("Kodu yeniden gönder"); a new code makes the older one
  invalid; the K-27 limit still applies (Fehmi, 2026-12-10).
- **K-24** 🧪 An admin creates an expert account (name, email); a temporary password is emailed. On first sign-in
  the expert must set a new password before anything else. An admin can deactivate and reactivate an expert; an
  expert is never deleted (their approvals and reviews keep their name). The new password must differ from the
  temporary one [default] (2026-12-10).
  Deactivating an expert ends all of their sessions at once. If the temporary password never arrives, the expert uses
  "Şifremi unuttum" (K-23); a reset also clears the must-change-password flag. The admin cannot change an expert's
  name or email in the first release; a wrong email is fixed by deactivating and creating a new account. The admin
  works on experts from the user list (AD-2 → AD-3) (Fehmi, 2026-12-10).
- **K-25** Sign-in log: successful and failed sign-ins, sign-outs, password resets and expert-account changes are
  logged with time, user, result and IP address. No health data. Kept 1 year [default]. Only admins see it.
- **K-27** Sign-in, password reset and plan requests are rate-limited [default]. Sign-in: at most 10 attempts per
  IP address in 15 minutes [default], then `ERR_RATE_LIMITED`; successful sign-ins are not counted, so a group on
  one shared network (SUS test) is not stopped. Sign-up: at most 30 per IP address in 15 minutes (Fehmi,
  2026-12-07).

### 4.4 Survey and plan generation rules

- **K-3** 🧪 Survey fields follow § 6. Missing or invalid fields are reported per field (`ERR_INVALID_INPUT`) and the
  survey is not saved. Validation runs on the server too. Age is filled in from the birth date and cannot be
  typed [default].
- **K-4** 🧪 Risk assessment (RiskDegerlendirme) runs before any AI call and gives one result:
  - `unassessable` if the current survey is missing or invalid, or the risk rules cannot be read
    (`ERR_RULE_NOT_FOUND`);
  - `risky` if any selected red-flag symptom matches a `red_flag` rule, or recent surgery = yes, or trauma
    history = yes;
  - otherwise `eligible`.
  A selected red-flag symptom that matches no `red_flag` rule makes the result `unassessable` (a data problem for the
  expert), unless another reason already makes it `risky` (Fehmi, 2026-12-07). Recent surgery or trauma = yes gives
  `risky` even when the red-flag rules cannot be read (Fehmi, 2026-12-07). Symptoms, conditions,
  contraindications and regions are compared ignoring case, surrounding spaces, Unicode form and the Turkish I/İ/ı
  letters.
  A risky result shows: "Bir uzmana başvurun; şikâyetleriniz ağırsa acil sağlık hizmetine başvurun." ("See a
  specialist; if your complaints are severe, go to emergency care.") Not having a red flag never means every
  exercise is safe; K-7 and K-8 still apply.
- **K-5** 🧪 A plan request runs strictly in this order: current survey → K-4 → K-7 → AI (K-6) → K-8 → save. The
  plan is saved only at the end, in one transaction; on any failure nothing is saved and the user sees a clear Turkish
  message (`ERR_PLAN_NOT_CREATED`, `ERR_AI_TIMEOUT`, `ERR_AI_INVALID_RESPONSE`, `ERR_AI_UNAVAILABLE`).
- **K-6** 🧪 The AI request contains only: age, height, weight, activity level, pain regions, chronic conditions and
  the candidate list (exercise IDs with region, difficulty and set/rep/duration limits), placed in a versioned prompt
  template. Never name, email, birth date, user id or free-text notes. HTTPS, 30-second timeout. The answer must match
  the JSON schema (list of {exerciseId, week 1–4, day 1–7, sets, reps, durationSeconds}); otherwise it is rejected.
- **K-7** 🧪 Candidate list = exercises that are approved, whose target region is one of the user's pain regions, and
  whose contraindications do not overlap the user's chronic conditions. The AI may choose only from this list.
- **K-8** 🧪 Clinical filter (KlinikDogrulama, Denklem 1). A suggestion *e* for user *k* enters the plan only if all
  hold:
  `approved(e)` ∧ `region(e) ∈ regions(k)` ∧ `K(e) ∩ H(k) = ∅` ∧ `smin ≤ s ≤ smax` ∧ `rmin ≤ r ≤ rmax` ∧
  `dmin ≤ d ≤ dmax`, where the limits come from the exercise and any stricter `intensity_limit` rule.
  Each exercise is measured in reps or in duration (its measure, chosen on the exercise form): it has a sets range and
  the range of its own measure only, and a plan exercise carries sets and that one value. K-8 checks every value the
  exercise has: sets and reps for a reps exercise, sets and duration for a timed one (Fehmi, 2026-12-11).
  Failing suggestions are dropped (counted, not shown). If none remain → `ERR_PLAN_NOT_CREATED`. If the rules or
  exercises cannot be read → the check fails and no plan is created (`ERR_DB_CONNECTION`). The plan stores the
  rule version and the prompt version.
- **K-9** 🧪 A user has at most one plan in `pending_approval`, `active`, `suspended` or `under_review`. A new plan
  can be requested only when there is none.
- **K-10** A plan is 4 weeks. On approval, day 1 = the approval date and the end date = day 28. Dates are in Turkey
  time (`Europe/Istanbul`) [default]. A day with no exercises is a rest day.
- **K-11** 🧪 Only `pending_approval` can be approved (→ `active`) or rejected (→ `terminated`); any other state →
  `ERR_INVALID_STATE`. Transitions are only those in § 4.2.

### 4.5 Doing the plan

- **K-12** 🧪 An exercise can be marked done only by the plan's owner, only while the plan is `active`, only for a day
  between day 1 and today (past days allowed until the end date, future days never), and only once. Marking needs pain
  0–10 and difficulty 0–10; a note (at most 500 characters) is optional. A progress record and a feedback row are saved
  together.
- **K-13** 🧪 Suspension (Denklem 2): if pain ≥ θa or difficulty ≥ θz, the plan becomes `suspended` in the same
  transaction and the user sees the reassessment warning. θa and θz come from the `threshold` rule; draft values
  θa = 7, θz = 9 until a specialist approves them [default]. If the `threshold` rule is missing or cannot be read, the
  feedback is saved and the plan is suspended (Fehmi, 2026-12-07).
- **K-14** 🧪 Reassessment: only from `suspended`. The user updates the survey and presses "Yeniden değerlendir"; the
  plan becomes `under_review`, then K-4 runs on the new survey and the latest feedback. The survey must have been saved
  after the plan was suspended: until then "Yeniden değerlendir" is not shown and the API refuses it
  (`ERR_INVALID_STATE`) (Fehmi, 2026-12-09).
  - `eligible` → update: for each plan exercise whose feedback crossed a threshold, the remaining days get the
    minimum sets/reps/duration allowed by the rules; if it was already at the minimum, it is removed from the remaining
    days [default]. The AI is not called again. The plan becomes `active`. If no exercise remains, it becomes
    `terminated`.
  - `risky` or `unassessable` → `terminated` and the referral warning (K-4).
  - Details (Fehmi, 2026-12-07): the exercise of the feedback that suspended the plan always counts as crossed, even
    if the threshold was raised since; "remaining days" are all its days not done yet; when the minimum would raise any
    value above the current one, the exercise is removed instead; a locked exercise (K-17) that crossed is reduced or
    removed too; if every remaining unlocked exercise is already done, the plan becomes `active` and K-15 completes it.
    If the threshold or other rules or the exercises cannot be read, the reassessment fails and the plan stays
    `suspended` until the data is fixed.
- **K-15** A plan becomes `completed` when every unlocked plan exercise is done, or when its end date has passed
  (missed items stay "not done"). The end-date check runs daily and when the plan is opened [default].
- **K-28** Every user screen shows: "FizyoPlan tanı koymaz, muayenenin yerini almaz." ("FizyoPlan does not diagnose
  and does not replace an examination.") The video screen also says the user's own movement is not checked
  automatically.

### 4.6 Content and expert rules

- **K-16** 🧪 Only `expert` and `admin` add or edit exercises and clinical rules. Every edit raises the version by one.
  A new or edited exercise starts unapproved [default]; only an `expert` can approve it (their own included). Approver
  and time are stored. Plans keep the exercise version they were built with. Editing an approved exercise saves a new
  version awaiting approval: until an expert approves it the exercise enters no new plan, while existing plans keep
  their version and are not locked; only "Onayı kaldır" (remove approval) locks (K-17) (2026-12-06).
  Version conflict (2026-12-10): if someone saved a newer version of an exercise or clinical rule after the form was
  opened, saving is refused (`ERR_VERSION_CONFLICT`); the form keeps what was typed and says who saved which version
  and when, with a link that opens that version in a new tab. "Yine de kaydet" (save anyway) then saves the typed
  values as the next version, awaiting approval like any edit.
- **K-17** 🧪 If an exercise loses approval, it never enters a new plan and is **locked** in existing plans: shown with
  "Bu egzersiz uzman incelemesinde, şimdilik yapmayın." ("This exercise is under specialist review; do not do it for
  now."), cannot be marked, and does not count in D (K-20) or completion (K-15). Approval again unlocks it. On TD-1 the
  locked card cannot be opened; EX-1 of a locked exercise shows only the warning, its video and steps are hidden
  (Fehmi, 2026-12-09).
- **K-18** Clinical rules have three types: `red_flag` (a symptom that makes the user risky), `threshold` (θa, θz)
  and `intensity_limit` (stricter set/rep/duration limits for a region, condition or activity level). The draft lists
  are seeded and marked "awaiting specialist approval" until approved (§ 7).
  Approval (2026-12-10): only an `expert` approves a rule version, on the read-only rule detail page (XP-8); approver
  and time are stored, and there is no "remove approval" for rules. Editing a rule saves a new version awaiting
  approval (K-16). The version in force is the **latest approved** one; a rule with no approved version uses its
  latest draft until one is approved. A rule's type never changes after it is first saved. Rules are never
  deleted, only edited. There is one `threshold` rule and one `red_flag` rule per item of the red-flag list, so a
  new rule made on XP-6 is an `intensity_limit`. The chronic-condition and red-flag lists are read-only in the panel
  (XP-5 "Listeler"); they change as data with the specialist (İP-19).
- **K-19** 🧪 Experts and admins see plans anonymised: a user code ("K-0042"), the survey values used, the plan, its
  status and progress (done / not done, pain, difficulty, notes). Never name, email or birth date. An expert gives one
  decision per plan (`suitable` / `not_suitable` + note) and can change their own decision. A decision never changes
  the plan.
- **K-20** Success measures (Denklem 3–4), shown to admins:
  `U = plans reviewed as suitable / plans reviewed` · `D = done plan exercises / planned plan exercises`, over plans
  that reached `active`, without locked items. Shown as percentages with one decimal.
  U uses each plan's latest expert decision, over every reviewed plan. D's "planned" items are the ones whose day has
  come (`Europe/Istanbul`): all items of an ended plan, items up to today in a running plan (Fehmi, 2026-12-10).

### 4.7 SUS, deletion, logs

- **K-21** 🧪 SUS survey: offered once to a user whose plan has been `active` for 7 days or has ended [default]; it can
  be postponed ("Sonra") but answered only once. 10 standard Turkish SUS items, answers 1–5. Score (Denklem 5):
  `SUS = 2.5 × [Σ over odd items (xᵢ − 1) + Σ over even items (5 − xᵢ)]`, 0–100. Admin statistics (Denklem 6): n, mean
  x̄, sample standard deviation s, `t = (x̄ − 68) / (s / √n)`, degrees of freedom n − 1, p-value, α = 0.05; shown when
  n ≥ 2, with a note that the target is n ≥ 15. The t-test is two-sided (H₁: μ ≠ 68); the page states the direction
  in words (Fehmi, 2026-12-10).
  The offer is a card on Today (TD-1); "Sonra" hides it until the next day (`Europe/Istanbul`); until answered, the
  survey also opens from Profile. The user never sees their own score (Fehmi, 2026-12-10).
- **K-22** 🧪 Account deletion (İG-09): from Profile, confirmed by typing the password. The user, all surveys, plans,
  plan exercises, feedback, progress, SUS answer and reset codes are deleted at once; in sign-in logs the user is
  replaced with "silinmiş kullanıcı" (deleted user). Backups are cleaned in the next backup cycle. The session ends.
  Expert and admin accounts cannot delete themselves this way [default].
- **K-26** 🧪 Health data (survey values, pain, difficulty, notes, conditions) never appears in logs, error messages
  or the error log. The error log holds only the operation type, the `ERR_` code and the time.

## 5. Notifications

Email only (development: a local mail catcher; live service chosen in the release work package, § 2 "Hosting").

| Event | Text (Turkish UI, example) | To whom |
|-------|----------------------------|---------|
| Sign-up | "FizyoPlan'a hoş geldiniz" (welcome) — no health data | New user |
| Password reset requested | "Şifre sıfırlama kodunuz: 123456 (15 dakika geçerli)" (your reset code) | The account's email |
| Expert account created | "FizyoPlan uzman hesabınız oluşturuldu" with the temporary password | New expert |

No reminders, no plan or health content in any email, no browser notifications.

## 6. Field limits

| Field | Code name | Rule |
|-------|-----------|------|
| First name, last name | `firstName`, `lastName` | Required, 1–50 characters [default] |
| Title (expert) | `title` | Optional, at most 30 characters, set by the admin when creating the account (2026-12-10) |
| Birth date | `birthDate` | Required, age 18–100 |
| Email | `email` | Required, valid, unique, at most 254 characters |
| Age | `age` | From the birth date, 18–100 |
| Height | `heightCm` | Required, whole number 100–250 (Fehmi, 2026-12-07) |
| Weight | `weightKg` | Required, 30–300, at most one decimal place; the web accepts "72,5" and "72.5" (Fehmi, 2026-12-07) |
| Activity level | `activityLevel` | Required: low / medium / high, each with a one-line Turkish explanation |
| Pain regions | `painRegions` | At least 1 of lower back, neck, shoulder, knee |
| Chronic conditions | `chronicConditions` | From the specialist list; "none" allowed |
| Red-flag symptoms | `redFlags` | From the specialist list; "none" allowed |
| Recent surgery | `recentSurgery` | Required yes / no (yes → no plan) |
| Trauma history | `traumaHistory` | Required yes / no (yes → no plan) |
| Pain, difficulty | `pain`, `difficulty` | Required, whole numbers 0–10 |
| Feedback note | `note` | Optional, at most 500 characters |
| Plan sets / reps / duration | `sets`, `reps`, `durationSeconds` | Positive whole numbers within K-8 limits; sets always, then reps for a reps exercise or duration for a timed one (K-8, 2026-12-11) |
| Exercise measure and ranges | `measure`, `setsMin…durationMax` | Measure required: reps or duration. The sets range and the range of the chosen measure are required; the other range stays empty (K-8, Fehmi 2026-12-11) |
| Exercise name, description | `name`, `description` | Required; name ≤ 100, description ≤ 2000 characters [default] |
| Exercise video URL | `videoUrl` | Required, a path on our own server: `/videolar/<name>.mp4`, the name in lowercase letters, digits and hyphens (Fehmi, 2026-12-11; no outside address); an exercise without a video cannot be saved, so it never reaches a user (2026-12-06). If plan B (images + text, § 2) is taken, this rule is changed first. |
| Expert review note | `note` | Optional, at most 500 characters |
| Clinical rule description | `description` | Required, at most 500 characters (2026-12-10) |
| Threshold values (θa, θz) | `pain`, `difficulty` | Required, whole numbers 0–10 (2026-12-10) |
| Intensity limit | `maxSets`, `maxReps`, `maxDurationSeconds` | At least one of them; each a positive whole number (2026-12-10) |

## 7. Content and seed data

| Content | Start | Approval |
|---------|-------|----------|
| Exercises | ≥ 100 approved (acceptance), 200 target, spread over the four regions; each with description, steps, limits, contraindications and an animated video | Expert |
| Chronic conditions list | Draft from the literature (e.g. lumbar disc herniation, osteoporosis, rheumatoid arthritis) [default] | Expert |
| Red-flag symptoms list | Draft (e.g. numbness in the groin, loss of bladder/bowel control, unexplained weight loss, fever with pain, night pain that does not ease, progressive weakness in the legs) [default] | Expert |
| Thresholds | θa = 7, θz = 9 [default] | Expert / advisor |
| Intensity limits | Per-exercise limits; no extra rule at start [default] | Expert |
| SUS items | The 10 SUS-TR items word for word: Demirkol, D. & Şeneler, Ç. (2018), "A Turkish Translation of the System Usability Scale: The SUS-TR", *Uşak Üniversitesi Sosyal Bilimler Dergisi* 11(3), 237–253, Table A2; scale ends "Hiç katılmıyorum" / "Tamamen katılıyorum" (2026-12-10) | — |
| Admin account | One, created by a seed command; password from the environment | — |

Draft content is visible to experts as "uzman onayı bekliyor" (awaiting specialist approval). Unapproved exercises
never reach users (K-7, K-16).

## 8. Privacy (KVKK)

- Health data (survey, conditions, symptoms, pain, difficulty, notes) is special-category personal data under KVKK
  (Turkish personal-data law, no. 6698).
- **Stored on our server only** (MySQL), over HTTPS. Passwords as bcrypt hashes; reset codes as hashes.
- **Who sees what:** the user sees all their own data. Experts and admins see plans, surveys and progress only
  anonymised (K-19). Admins see name, email, role, sign-up date and last sign-in in the user list, never health data.
- **Leaves the server:** only the minimal AI request (K-6), to the AI provider chosen in the AI work package (§ 11); its
  retention terms are checked before it is chosen. Emails contain no health data. Videos come from storage/CDN without user data.
- **Never collected:** phone, national ID, address, free-text diagnosis, camera or location.
- **Consent:** sign-up shows the KVKK disclosure text (aydınlatma metni) and asks for explicit consent (açık rıza)
  to process health data; without it there is no account.
- **Deletion:** K-22. **Logs:** K-25, K-26.
- The privacy and KVKK texts are drafts in the first release and are reviewed with the advisor before the SUS test.

## 9. Screen list

User menu (a top bar at every width; on narrow screens its items fold into a menu button that opens a panel
below the bar — a website, not a mobile app; 2026-12-06): **Bugün** (Today) · **Planım** (My plan) · **İlerleme**
(Progress) · **Profil** (Profile). Expert and admin use a separate panel with a side menu.
Target: from Today to the day's exercise detail in at most 3 interactions (GŞÖA § 6.7).

### 9.1 Public

| # | Screen | Content |
|---|--------|---------|
| LA-1 | Landing | What it does, how it works in 3 steps, the "tanı koymaz" notice, links to KVKK/privacy texts, "Kayıt ol" / "Giriş yap"; a signed-in visitor goes to their role's start page (2026-12-10) |
| AU-1 | Sign up | Fields of K-1, KVKK disclosure + explicit consent checkbox |
| AU-2 | Sign in | Email, password, "Şifremi unuttum" (forgot password) link |
| AU-3 | Forgot password | Email → code sent |
| AU-4 | Reset password | Code + new password + repeat → signed in |
| AU-5 | Set new password | Forced on an expert's first sign-in (K-24) |
| AU-6 | Legal texts | KVKK disclosure, explicit consent, privacy policy: one page, three sections with a contents list; links open the section (2026-12-10) |

### 9.2 User

| # | Screen | Content |
|---|--------|---------|
| TD-1 | Today | No survey → "Anketi doldur"; no plan → "Plan oluştur"; pending → go to PL-4; active → today's exercises with done marks and the week's progress; suspended → go to PL-6 |
| SV-1 | Health survey | Steps: body info (height, weight; age shown) → activity level → pain regions (body map) → chronic conditions → red-flag questions and surgery/trauma → summary and save. Errors per field. |
| PL-1 | Creating the plan | Waiting state while K-5 runs (up to 30 s), then routes to PL-2, PL-3 or PL-4 |
| PL-2 | Risk warning | The K-4 referral text; no plan; link to update the survey |
| PL-3 | Plan could not be created | Unassessable, no suitable exercise, or AI error; plain Turkish reason and "Tekrar dene" (try again) where it makes sense |
| PL-4 | Plan preview and approval | 4-week overview, days and exercises with sets/reps/duration; "Onayla" / "Reddet" |
| PL-5 | My plan | Weekly view (7 day cards, week switcher), plan status and dates, past plans (read-only). In an active plan the rows of today and past days open EX-1, future days do not (2026-12-09) |
| PL-6 | Plan suspended / reassessment | Why it stopped, update the survey, "Yeniden değerlendir", result (active again or ended + referral) |
| EX-1 | Exercise detail and video | Animated video (looping, silent), steps, sets/reps/duration, simple timer, notice that the movement is not checked; "Tamamladım" (done) |
| EX-2 | Done + feedback (dialog) | Pain 0–10 and difficulty 0–10 (required), note; warning if this suspends the plan |
| PR-1 | Progress | Done / not done per week, D for the current plan, pain and difficulty over time (a daily line chart with the threshold lines and a table view); the current plan, or the last one when none is open (2026-12-09) |
| ST-1 | Profile | Name, email, birth date (edit name), current survey summary + "Anketi güncelle", sign out |
| ST-2 | Settings | Theme (light / dark / high contrast / system), font size (Normal / Büyük / Çok büyük, § 2); applied at once and stored in this browser; also in the expert and admin panel menu (2026-12-10) |
| ST-3 | My data and account deletion | View all own data (İG-09) on the page in sections, no file download; "Hesabımı sil" with the password typed in a dialog (K-22) (2026-12-10) |
| SU-1 | SUS survey | 10 items, 1–5 scale, "Sonra" (later) (K-21) |

### 9.3 Expert panel (experts and admins unless noted)

After sign-in an expert lands on XP-1 and an admin on AD-1 (2026-12-06). A panel form warns before leaving with
unsaved changes (2026-12-06).

| # | Screen | Content |
|---|--------|---------|
| XP-1 | Plans | Anonymised plans with status, review state, filters (region, status, reviewed); opens filtered to "İncelenmedi" (not reviewed), newest first (2026-12-10) |
| XP-2 | Plan review | Survey values used, plan, progress and feedback; "Uygun" / "Uygun değil" + note (expert only) in an "Uzman kararı" card on the right; other experts' decisions are shown too (2026-12-10) |
| XP-3 | Exercises | List with region, difficulty, approval state, version; filter "onay bekleyen" (awaiting approval); a name opens XP-7 |
| XP-4 | Exercise form | All exercise fields, required video URL + preview (§ 6), limits, contraindications; saving an approved exercise starts a new version awaiting approval (K-16) |
| XP-5 | Clinical rules | Rules by type with version and draft/approved state; a read-only "Listeler" section with the chronic-condition and red-flag lists (K-18, 2026-12-10) |
| XP-6 | Clinical rule form | Type, description, and fields by type (threshold values, red-flag symptom, intensity condition and limits; no JSON); the type is fixed after the first save (K-18, 2026-12-10) |
| XP-7 | Exercise detail | Read-only: video, steps, limits, contraindications, approval state, version, approver and date; "Düzenle" (edit) → XP-4; "Onayla" / "Onayı kaldır" (expert only) (2026-12-06) |
| XP-8 | Clinical rule detail | Read-only: rule values, a pending version's change against the version in force, approval state, version, approver and date; "Düzenle" → XP-6; "Onayla" (expert only) (K-18, 2026-12-10) |

### 9.4 Admin panel (admin only)

| # | Screen | Content |
|---|--------|---------|
| AD-1 | Overview | Counts: users, active plans, plans today, exercises approved/awaiting |
| AD-2 | Users | Name, email, role, sign-up date, last sign-in, active flag; no health data; "Yeni uzman hesabı" and an expert's name open AD-3 (2026-12-10) |
| AD-3 | Expert account | Form: create (title, name, email → temporary password emailed). Detail: account info, deactivate (dialog) / reactivate (2026-12-10) |
| AD-4 | Sign-in logs | Filter by date, user, event, result (K-25) |
| AD-5 | Statistics | U and D (K-20), SUS n / mean / s / t / p (K-21), plans by status |

### 9.5 General states

| # | Screen | Content |
|---|--------|---------|
| GE-1 | Loading, empty, error | Skeletons, empty lists with a next step, connection error with retry |
| GE-2 | Not found / no permission | 404 and 403 pages with a way home |

## 10. Out of scope for the first release

| Item | Why not now | When |
|------|-------------|------|
| Camera-based movement checking | GŞÖA § 4.6 constraint; computer vision is the follow-up project | Never in this project (next project) |
| Patient–doctor link, a doctor following their own patients | Not in the documents; needs new permissions and KVKK text | Later |
| Entering a prescription or a free-text diagnosis | Documents use regions + lists; free text is risky and leaks to the AI | Later / never |
| Body regions other than lower back, neck, shoulder, knee; users under 18 | 2209-A scope | Later |
| Exercise reminders (email or browser) | Not in the documents; keeps D clean for the study | Next release |
| Email verification at sign-up | Slows SUS participants; not required | Next release |
| AI-based adjustment during reassessment | ÖT: the AI is not called again; only rule-based reduce/remove | Never in this design |
| Native mobile app | The product is a responsive web app | A later release; Fehmi may build it (2026-12-06) |
| Changing the password while signed in | The reset flow (AU-3, AU-4) covers it; keeps the release small (2026-12-10) | Next release |
| Languages other than Turkish | Target users are in Turkey | Later |
| Payments, ads | Free by design | Never |

## 11. Open questions

| Question | Blocks work? | When it is decided |
|----------|--------------|--------------------|
| Who is the physiotherapist / specialist who approves exercises, lists and thresholds | Yes, for content approval | The specialist is known (Fehmi, 2026-12-09); their expert account is opened in the release packages |
| Final red-flag list, chronic-condition list, θa/θz and intensity limits | Yes, for the SUS test | With the specialist |
| Live hosting, domain, HTTPS and email service for the SUS test | Yes, before the SUS test | Release work package (stage 5 plan), before the SUS test |
| Whether the rule-based plan B is needed (only if the AI model fails tests) | No | After AI testing |
| Final KVKK disclosure and privacy texts | Yes, before the SUS test | With the advisor |
| How the team (Şule, Melisa, Sümeyra) splits design and development work | No | Stage 5 plan |

Resolved questions are recorded as decisions in section 2.
