# Handoff archive

Notes taken word for word out of `HANDOFF.md`, newest first. Not needed to start working: open it to look something up.

## 2026-12-24, before spec 048 was done

- Branch: `feat/dispute-mails` (047, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 047 «Correos de disputas», approved. None in progress after it.
- Last task done: 047 T001 and T002. The mails of a dispute say which booking it is and with whom; both kinds of mail go out
  through `BookingMailer`.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-24, before spec 047 was done

- Branch: `perf/zod-languages` (no spec: nothing changes for anyone): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: none in progress; 046 is done and merged.
- Last task done: the web sends a fifth less code (`precompressed.mjs`, `metro.config.js`), with a limit in `weight.spec.js`.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-24, before the web sent less code

- Branch: `feat/care-over` (046, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 046 «Cuando termina el cuidado», approved. None in progress after it.
- Last task done: 046 T001 to T003. Both sides are invited to review the morning after; the sitter is told when their money is sent.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-24, before spec 046 was done

- Branch: `feat/unanswered` (045, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 045 «Que una solicitud no se quede sin respuesta», approved. None in progress after it.
- Last task done: 045 T001 to T003. The sitter is reminded after 12 hours; the owner is told when a request lapses unanswered.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-24, before spec 045 was done

- Branch: `feat/clear-mails` (044, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 044 «Correos que se entienden», approved. None in progress after it.
- Last task done: 044 T001 to T003. Every mail of a booking says which one it is; the sitter gets one when it is paid.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec. Seen and not done: nobody
  is told when a request lapses without an answer (left out of 044; it needs to store what was told).

## 2026-12-23, before spec 044 was done

- Branch: `feat/before-answering` (043, all its tasks): its PR goes after #322, the one of its spec. Nothing else waits.
- Spec: 043 «Antes de responder», approved. None in progress after it.
- Last task done: 043 T001 to T003. Before answering: what the sitter will get, until when, and the day of the week in the dates.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-23, before spec 043 was done

- Branch: `feat/still-while-loading` (042, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 042 «Nada se mueve al cargar», approved. None in progress after it.
- Last task done: 042 T001 to T003. In a booking, what depends on several answers comes out at once, in its place.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-23, before spec 042 was done

- Branch: `feat/seen-or-not` (041, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 042 «Nada se mueve al cargar», approved, not started.
- Last task done: 041 T001 to T004. A sitter knows whether they come out in the search; a postal code must exist.
- Next task: 042 T001 (`booking-detail.tsx`): what arrives late pushes the buttons down, and a press then does nothing. It is
  the likely cause of the journeys that now and then press «Ayuda con esta reserva» in vain (`busy`, `blocks`).

## 2026-12-23, before spec 041 was done

- Branch: `feat/existing-account-mail` (040, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 040 «Ya tienes cuenta, con enlaces», approved. None in progress after it.
- Last task done: 040 T001 and T002. The mail to an existing account links to signing in and to a new password.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-23, before spec 040 was done

- Branch: `feat/way-out` (039, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 039 «Salir sin completar el perfil», approved. None in progress after it.
- Last task done: 039 T001 to T003. A new account can sign out and reach its data from the profile form.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-23, before spec 039 was done

- Branch: `feat/forgotten-password` (038, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 038 «Contraseña olvidada», approved. None in progress after it.
- Last task done: 038 T001 to T004. The link to change a password can be asked for again, and the way to the booking is kept.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-23, before spec 038 was done

- Branch: `feat/check-your-mail` (037, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 037 «Revisa tu correo», approved. None in progress after it.
- Last task done: 037 T001 to T004. After signing up, the email can be sent again or the address corrected.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-23, before spec 037 was done

- Branch: `feat/straight-to-booking` (036, all its tasks): its PR waits for the CI, then it is merged. Nothing else waits.
- Spec: 036 «Directo a la reserva», approved. None in progress after it.
- Last task done: 036 T001 to T004. Whoever asks for a booking signed out ends in that booking, also with a new account and no pet.
- Next task: the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-23, before spec 036 was done

- Branches: #305 (`feat/headings`), dependabot #230 and `docs/036-straight-to-booking` wait for the CI, then they are merged.
- Spec: 035 «Títulos que se reconocen», approved, all its tasks done in #305.
- Last task done: 035 T001 and T002. Every section is a heading, level 2, and each page has one of level 1.
- Next task: 036 «Directo a la reserva» T001, approved 2026-12-23. Then the in-depth review, web
  and phone, ease of use first; what is visible needs an approved spec.

## 2026-12-23, before spec 035

- Branch: `docs/handoff-archive`, from `main`. No code waits: everything up to #302 is merged.
- Spec: 034 «Una pregunta que se oye», all its tasks done. None in progress.
- Last task done: the search reads the rating of each sitter by its index (spec 005; 1.75 s to 0.16 s with 11,500 sitters). Before it,
  a message read without a connection is told again (spec 007), and an old answer that arrives after a newer one no longer brings back
  what is no longer true (`hooks/use-latest.ts`; spec 033).
- Next task: 035 «Títulos que se reconocen», T001, once the owner approves it (draft in the local branch
  `docs/035-headings`), and the in-depth review, web and phone, ease of use first; what is visible needs an approved spec.
- Open problem, closed: the test accounts were deleted from the local database (23,635; 1,187 accounts stay).
  - The local database holds 20,000 test profiles in 46006, and the audits of the team panel take up to 5 s there: under load they fail.
    CI starts empty.

## Moved on 2026-12-23

### Finished tasks

- Last task done: «Pedir reserva» pressed before the session is known waits for it instead of bouncing (spec 006), and the API no longer waits for ever for a database that hangs (spec 001). Before it, a booking whose money the gateway refuses no longer leaves the others unpaid (specs 008 and 010); the log names it as `Booking … could not be settled`. Before it, asking a sitter who is no longer there says it in words and leads to the search, and a conversation that cannot be read stops looking as if it loaded (spec 033). Before it, the free sitters after a cancellation can be tried again when they do not load (spec 002). Before it, on the web, what takes the place of the button that opens it takes a screen reader to it, and back (`Question`, `useAsked`; spec 034). Measured by where the focus is, not heard with a real screen reader. Before it, deleting a pet and unblocking wait and are sent once, and every button says on the web that it is working (spec 002, FR-008). Before it, what could not be sent is said next to the button in every long form (`FormErrors failure=`; spec 033, story 1); before, it was at the top, out of sight. Before it, cancelling a booking says next to the button that it could not (spec 002); before, the notice was out of sight at the top. Before it, on the web, what is written in a field before the code of the page arrives stays (`text-field.tsx`); the welcome screen looked for the postal code of the profile instead. Before it, closing the session says it when it could not (spec 002); before, nothing happened and the button stopped working. Before it, 033 T006: the notice of a booking names only what can exist in it. Before it, 033 T003 and T005: on the web, reloading brings the last search back (`kept.ts`, only in the tab and out of the address), and the spec is closed. Before it, 033 T004: a booking says which of its payment, dispute and review did not load, and the account says it of the payouts; the readings share `useRead` (`hooks/use-read.ts`). Before it, 033 T002: a screen that cannot load keeps its own title, and the reviews of a sitter say it when they cannot load. Going back while a screen loads now leads to the same place as once loaded, and a session that ends while the account loads leads to signing in (both made the sign-up journey fail now and then). Before it, 033 T001: a check of the session or the account that fails no longer takes the screen away, and what was being written with it (`offline.spec.js`). Before it, the springs of the bottom bar and of the celebration last what spec 027 says (400 ms) and no longer leave the screen (`SPRING`). Before it, 032: at 320 px, or with large text, the total of a booking no longer overlaps its label, the rows of the account keep one line and two-line texts are centred (`narrow.spec.js`). Before it, 031 (the calendar and the bottom bar say what is chosen on the web) and 030 (one frame for the team panel).
- Before: 025 T005. The sitter page header always shows the avatar at `hero` size (96 px phone, 128 px desktop) to the
  left of the name, crossing the foot of the green band or the gallery; `Page` gains `flush` so the cream sheet starts straight
  under the hero (`lg:rounded-t-card` on the hero when there is an aside). New browser journey
  `e2e/tests/sitter-header.spec.js` checks the size, position, band crossing, straight seam and axe; `pnpm check` passes.
- Before: 025 T004 (PR #233, merged). On a desktop, asking for a booking shows a summary beside the form with the sitter (`Avatar`
  and name), service, dates (or «Elige los días»), one row per selected pet and the total once it is ready. The button at
  the bottom is disabled until dates and pets are chosen (`disabled` in `components/ui/button.tsx`, dimmed at 40 %).
  The phone keeps its old footer total and enabled button (`Elige las fechas` on submit). New browser journey
  `e2e/tests/book-summary.spec.js` (desktop and phone), `search.spec.js` updated; axe clean. `pnpm check` passes.
- Before: 025 T003 (PR #231, merged). Booking detail has labelled rows with icon (`features/bookings/detail-row.tsx`): service,
  dates, one per pet and total. The money state is a coloured `Badge` (`features/bookings/money-tag.tsx`: `sun-soft`
  held, `forest-soft` handed over, `coral-soft` returned) with the texts from `payments.short` in `es.json`; `MoneyLine`
  puts the tag in `Fold`, which now accepts a node as its value. New browser journey `e2e/tests/booking-detail.spec.js`
  (mobile and desktop); `search.spec.js` and `bookings.spec.js` updated for the new tag text. `pnpm check` passes.
  Local browser journeys need the API started with limits off and simulated payments (local `.env` has Stripe keys):
  `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker compose up -d api`.
- Before: 025 T002 (PR #229, merged). `pnpm demo` (root script -> `e2e/demo/seed.mjs`) creates, only against `localhost`, six sitters with
  real face and home photos, Nora with two pets, a finished walk (paid, reviewed and answered, with its ledger entries) and a
  waiting request with messages. Photos are Pexels, under 300 kB, with authors in `e2e/demo/photos/CREDITS.md`. If the API
  rate limit is on, the script waits a minute between sign-ups; with `AUTH_RATE_LIMIT=false` it runs in seconds.
  Test: `DEMO_TEST=1 pnpm --filter e2e test` (3 of 3; another address is refused without touching anything). It lives in
  `e2e/demo/` instead of `scripts/demo/` (plan updated): that package already has `pg` and its test runs with `pnpm test`.
  `pnpm check` passes on the branch: 667 API tests, 176 app tests. `docs/instalacion.md` mentions `pnpm demo`.
- Before: 024 is done (T001–T009 in `main`, PRs #219–#226 and #227). Result screenshots at 1280, 1440 and 1920 px in the
  «Resultado» section of https://claude.ai/artifact/U1AuSPeCFENRACr27XHZAA.
- Before: 024 T009. All 95 browser journeys pass on `main`; `pnpm check` passes. The screenshots showed the seven days of the offer preview wrapping at 1440 px: they now share the width (`flex-1 aspect-square max-w-8`), with a test at 1280 and 1440.
- Before: 023 T006, the close: screenshots for the owner at 1280, 1920 and 2560 px in the mockup page
  (https://claude.ai/artifact/VgQCafCWW3tTa4mmzfszVD), «Pantallas grandes» in `docs/diseno.md`, roadmap «Hecha». Spec 023 is done.
- Before: 023 T005. Pages with a side column (asking for a booking, a sitter's page) are as wide as the top bar
  (`max-w-page`, no phone padding beside the column), and Reservas without bookings starts its one column at the logo.
  `e2e/tests/wide-screens.spec.js` measures, at 1280, 1440, 1920 and 2560 px, that account, bookings, asking for a booking and a
  sitter's page start at the logo, that the last two end where the bar ends, and that nothing scrolls sideways.
- Before: 023 T004. On a desktop each part of the account (`/profile`, `/pets`, `/pet`, `/data`, `/blocked`, `/sitter`,
  `/gallery`) is drawn beside the account menu by `Page` with `account` (`features/account/frame.tsx`); `/account` goes to
  `/profile`; the current line has `aria-current` and replaces instead of stacking. `SignedIn` shares the person through
  `MeContext`. New `e2e/tests/account-desktop.spec.js`; the account and bookings journeys skip the back button only on a desktop
  and match visible elements, because a desktop push keeps hidden copies of earlier parts under the current one.
- Before: 023 T003. The profile form moved, unchanged, to `features/profile/profile-form.tsx`; `app/profile.tsx` only
  wraps it. Account journeys pass (10).
- Before: 023 T002. The lines of the account are one piece, `features/account/menu.tsx`, and `Row` takes `current`
  (`aria-current="page"`, `forest-soft` background); `features/account/section.ts` says which line an address belongs to. The phone
  shows the same as before: the account, gallery and blocking journeys pass (22).
- Before: 015 T004 and T008, looked at again with the machine idle, in 1440 and 390 px: the sitter page with a review and
  its reply, account, pets, chat, a finished booking and the panel. Nothing to correct. All tasks of 015 are done; roadmap says so.
- Before: 015 T006 (#205): a `field` corner token and the scale of corners and shadows in `docs/diseno.md`.
- Before: 015 T006. The corner scale has a `field` token (16 px, what `rounded-2xl` gave), `rounded-3xl` became
  `rounded-card` (same 24 px), and `docs/diseno.md` writes down the corners and shadows. Measured on the rebuilt web: fields at
  16 px. T003 closed (its photo fade came with T009). PR #182 merged; the Android app was rebuilt (a native module had been added
  since) and runs on the emulator `cuidacola` with Metro.
- Before: the flaky click of `blocks.spec.js` and `reply-reports.spec.js` is fixed. Caught by the draft PR #203 (closed),
  which logged the page's events: pressing a button of a fold while it opens gave it the focus, the browser scrolled the opening
  box (`overflow: hidden` can be scrolled) to show it, and the release landed on another element, so the click was lost. Real
  people could lose a press the same way. `Unfold` (`components/motion.tsx`) now clips with `overflow: clip` on the web, which
  cannot be scrolled. New test in `blocks.spec.js`: focusing a button while the fold opens scrolls nothing (failed 6 of 10
  before, 40 of 40 after).
- Before: 010 T009. `e2e/tests/disputes.spec.js`: the owner opens a dispute with a photo from the booking (inside
  «Ayuda con esta reserva»), one administrator decides it on the panel, the sitter asks for a review, the first one is told
  somebody else must decide it, another administrator decides it, the money goes back and both see the final reason. 20 of 20 in
  a row. It found a bug: the cards of the dispute list were named only «Dueño · Cuidador» while they show four lines (WCAG 2.5.3,
  axe `label-content-name-mismatch`); now they are named by their text, like the other lists of the panel.
- Before: 009 T004 (#200): browser journey of the search order; `visibleReview` uses `REVIEW_WINDOW_DAYS`.
- Before: 009 T004. `search.spec.js` «the results come in the order chosen»: Recomendados, Mejor valorados and Más
  cercanos each send their `sort` and the cards come in the order of the answer (how they are ordered is tested in the API);
  20 of 20 in a row. `visibleReview` uses `REVIEW_WINDOW_DAYS` instead of a 14 written by hand.
- Before: 006 T006, two tests in `test/booking.e2e.spec.ts`: twelve requests at once leave ten waiting and two
  `TOO_MANY_PENDING` (and one answered makes room again); booking oneself is `SITTER_NOT_FOUND`. Both fail with the rule broken
  (`MAX_PENDING = 11`, no self check) and pass with the code as it is.
- Before: the browser journeys wrote every payment with the reference `sim_e2e`; now `'sim_' || booking_id`, as the
  simulated gateway does. Found because migration 0033 failed on the local database: its opening entries hit
  `ledger_entry_once_idx` on 391 test payments that shared references (fixed by hand there, local only). Real references never
  repeat (Stripe ids, `sim_<booking>`), so production is safe; a staging database where the old journeys ran would not be.
- Before: what the approved plans proposed, in documents: 005 status and GeoNames, 007 FR-002, 008b story 2.4 and
  FR-003, 011 stories 2–4 and FR-007–FR-012 (moderation, appeals, blocking as built), 013 status and navigation, 015 T002 and
  T005 ticked. New tasks: 006 T006, 009 T004, 010 T009, 012 T020 (map tiles) and T021 (second administrator). Roadmap: 006, 009,
  010 and 015 back to «En curso».
- Before: a `plan.md` for 003, 005, 006, 007, 008, 008b, 009, 010, 011, 012, 013, 014 and 015, read from the code on
  2026-12-19: decisions, how each meets the constitution, and the gaps found. `WITHOUT_PLAN` is gone from
  `scripts/check-specs.mjs`: every spec has its three documents now. Also: `appeal_decision` was missing from the append-only
  tables listed in 012 T005, 022 T008 and this file.
- Before: CI uploads `e2e/test-results/` as `playwright-results` when a browser journey fails (`actions/upload-artifact`
  v7.0.2 pinned by hash). Checked with a journey that failed on purpose (removed before merging): the artifact held each
  failure's `trace.zip` and `error-context.md`.
- Before: T009 of 022: the ledger in `docs/arquitectura.md`, how to read and act on the daily warning in
  `docs/produccion.md`, 022 done in the roadmap, and the principle II problem gone from this file. Reviewing it found the open
  problem of an entry written too short (below).
- Before: T010 of 022: `drizzle/0034_payment_keeps_booking.sql` turns `payment.booking_id` into `ON DELETE RESTRICT`.
  `ledger-migration.e2e.spec.ts` checks the refusal, that a booking without payment still goes, and that the ledger survives;
  `dispute.e2e.spec.ts` expects the refusal and that everything balances again.
- Before: amendment of 022, approved by the owner on 2026-12-18 after T008: FR-011 (the database refuses to delete a
  booking with a payment), D9 and T010 (`ON DELETE RESTRICT`); and T005 of 012 now says how the two database accounts work.
  Both proposals were checked in a throwaway container with our image: the owner of a table, superuser or not, can disable its
  triggers without a migration and a non-owner without those privileges cannot; deleting a user whose booking has a payment fails
  whole with `RESTRICT`, and `TRUNCATE … CASCADE` still empties everything.
- Before: T008 of 022, the security review, written in the task. Every write to `payment` and every gateway call that
  moves money has its entries; no personal data. Two proposals for the owner: (1) the API uses the superuser that owns the tables,
  so it could disable the append-only triggers of every such table without a migration: two database accounts before opening
  (012); (2) `payment` → `booking` `ON DELETE RESTRICT`.
- Before: T007 of 022, the daily check: `LedgerBalances` (port) and `DrizzleLedgerBalances` (each charge once:
  the payment's figures beside what the ledger wrote, corrections taken off the kind they correct), `application/ledger-check.ts`
  (`difference`, `LedgerCheck`, `shouldCheckAt`) with its unit test first, and a run at five in Madrid in `PaymentsModule`
  (`madridHour` in `bookings/domain/dates.ts`). Every money test file ends checking that all charges balance.
  Found with it: deleting a booking with held money straight in the database takes its `payment` away (cascade) and leaves
  the `held` entry alone; the check reports it (`dispute.e2e.spec.ts` expects exactly that). No path of the API does it: for T008.
- Before: T006 of 022: `test/ledger.e2e.spec.ts`, through the API: update, delete and truncate of real entries are
  refused; a correction names the entry and leaves it; deleting both accounts leaves the entries the same, and the table has no
  column that could name a person. Only tests: the code was already there.
- Before: T005 of 022: charges given back without the booking changing are in the ledger. `abandon(…, late)` writes
  `held` and `refund` with cause `late` in its transaction, before the refund; `returned(…)` writes them as `duplicate` after the
  refund of a second payment. If the refund of a late one fails, the notice comes again and its `duplicate` entries are left out
  by the unique key. Tests in `payment-gateway.e2e.spec.ts` (the fake gateway can fail one refund). Story 1 of 022 is complete.
- Before: T004 of 022: `moveMoney` of `drizzle-dispute-repository.ts` writes the entries of a dispute (cause
  `dispute`) with `writeEntries` of payments, in the transaction of the decision; `review` names its own decision, `finish` the
  one of round 1. Checks in `dispute.e2e.spec.ts`.
- Before: T003 of 022: `add` (when already held), `confirm` and `close` of `DrizzlePaymentRepository` write their
  entries in the same transaction (`adapters/ledger-entries.ts`, `ON CONFLICT DO NOTHING`); `close` takes its cause (`due` or
  `cancellation`) and writes the figures the payment kept. Ledger checks in `payment.e2e.spec.ts` and `payment-gateway.e2e.spec.ts`.
- Before: T002 of 022: `payments/domain/ledger.ts` (`heldEntries`, `settledEntries`, `returnedEntries`; no entries of
  zero; a dispute names its decision) with `ledger.spec.ts`, written first: every split adds up to what was held.
- Before: T001 of 022: `ledgerEntry` in `schema.ts` and `drizzle/0033_ledger.sql` (checks on amount, currency, kind,
  cause and corrections; one entry per `(reference, kind)`; append-only triggers like 0016; opening entries from `payment`).
  `test/ledger-migration.e2e.spec.ts` checks that payments stay the same and every closed one balances. Nothing writes entries
  yet: that is T003–T005.
- Before: spec 022 with its plan and tasks, approved and merged (#183). Found while reading the code: refunds of paid-twice and
  paid-late checkouts (`Payments.notified`) leave nothing in the database; `payment` goes with its booking (`onDelete: cascade`);
  disputes move money in `moveMoney` of `drizzle-dispute-repository.ts`, outside the payments module.
- Before: T004 of 021, the documentation: `PHOTO_SWEEP` and the lifecycle rule of the bucket (old versions expire
  after 30 days, JSON and `aws s3api` commands) in `docs/produccion.md`, `.env.example`, the row of photos in `docs/copias.md`,
  and a line in T006 of 012 so the rule is set with the bucket. Not checked: whether Scaleway accepts
  `NoncurrentVersionExpiration`; the guide says not to open without it.
- Before: T003 of 021: `PhotoSweep` (`media/application/photo-sweep.ts`): lists the store, keeps names the API does not
  make (so `erasures/`), files younger than 24 h and those in use; stops when more than half and more than 20 look forgotten; logs
  counts only. `MediaModule` runs it at four in Madrid, once a day, by `PHOTO_SWEEP` (`off`, `dry-run` by default, `on`).
- Before: T002 of 021: `RecordedPhotos` and `DrizzleRecordedPhotos` (`PHOTO_COLUMNS`: profile, pet, gallery in its two
  sizes, profile copies and their gallery, already under `reported/`, and dispute evidence), and a test that reads the schema and
  fails when a column that looks like a file is neither there nor in its list of exceptions.
- Before: T001 of 021: `PhotoStorage.list(prefix)` (S3 `ListObjectsV2` by pages, tested against Garage with 1005 files)
  and `test/support/memory-photo-storage.ts` for the tests.
- Before: spec 021 (`specs/021-fotos-huerfanas/`), approved by the owner on 2026-12-18 with its plan and tasks.
- Before: T003 of 012, my half: the comparison of outgoing mail providers in `specs/012-lanzamiento/correo.md`
  (recommends Scaleway Transactional Email, Brevo as plan B; the mailbox that receives replies goes apart). The owner decides.
- Before: T013 of 020, the documentation: rules of the simpler screens in `docs/diseno.md`, competition, roadmap (020 done,
  the test with five people left) and a note of the 020 in the specs 013, 014, 015 and 019.
- Before: T012 of 020, the full review. Measured at 390 × 844: the account fits without scrolling (last line at 619 px owner,
  701 sitter, tab bar at 778); a finished booking is 685 px (was about 1700); the first photo of a sitter's page 0.82 s on 4G, 3.7 s on
  slow 4G. Long names and cities wrap or are cut without hiding the price; Android at text size 2.0 overlaps nothing. Fixed: a space bar
  for every choice (`PressableScale`), photos of the search in the installed app wait until near (`picture.tsx`), the account on a
  desktop is a side card and one column, and the sitter sees again what they will get before the owner pays (lost in T008).
  A second pass fixed the section the desktop bar marks (offer, gallery, blocked: account; asking for a booking: explore) and
  widened the open booking so the desktop workspace has no empty strip on the right.
  Seen, not changed: without JavaScript the page of a sitter uses a system font (the brand fonts come with the app's JavaScript, since 015).
  Under heavy load `reply-reports.spec.js` once waited more than 5 s for «Gracias, hemos recibido tu denuncia»; alone it passes.
- Before: T011c of 020: what changes is seen changing (D15, asked for by the owner). The pieces are in `components/motion.tsx`
  (`Unfold`, `SlideUp`, `Movable`, `useGradual`) and the shared components use them, so web and phone have the same.
  `SlideUp` is by hand because `entering` inside a modal blinks in a browser (measured frame by frame).
  `Unfold` keeps its content out of the flow: with a CSS `height` transition the price field never showed on Android. Anything that
  moves has to be looked at in both.
- Before: T011b of 020, the security and privacy review: nothing leaked. It added tests (photos of the home of who is hidden,
  suspended or off; who learns the postal code; the terms before paying) and a note in `docs/produccion.md`: the proxy in front must
  not log what goes after `?`. Who blocks someone still finds them in the search, as since 011: a block stops requests.
- Before: T011: the photos of the home are a grid (`photo-grid.tsx`), and touching one opens a sheet to move, describe or
  remove it (`photo-sheet.tsx`). `components/ui/sheet.tsx` came out of the menu: beside its button, or in the middle of a desktop.
  Closing the sheet saves the description that was being written.
  Switches, checkboxes and chips answer to the space bar on the web (`space-key.tsx`). The hand made radios do not yet (stars,
  dispute, reasons, view toggle, team panel): for T012.
  In the app (not in a browser) the search loads the photos of all the cards of a page at once: still to do, see D2 and T012.
  Build the images with `docker compose build`: with a service name the containers keep the old code without saying so.

### Rules and notes now in other documents

In `CLAUDE.md`, `docs/git.md`, `docs/instalacion.md`, `docs/diseno.md` and `docs/produccion.md`. The one about `docker compose build` with a service
name was left out: on 2026-12-23 rebuilding only `web` did take the new code.

- Known only from here, until the owner says where they go:
  - Browser journeys: start the API as CI does, or 2 of `search.spec.js` fail with Stripe keys in `.env`: `AUTH_RATE_LIMIT=false
    API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker compose up -d --wait`.
  - A journey that fails only in CI: `gh run download <run>` brings its trace. `__d is not defined` is Docker changing the network:
    do not run `pnpm check` at the same time.
  - CI says the API client is stale and here it passes: delete `apps/api/dist` and regenerate.
  - `docker compose build` without a service name: with one, the containers kept the old code.
  - Anything that moves has to be looked at in both, web and Android.
  - Android emulator slow or «isn't responding» after hours: close it and open it again.
  - A staging database with old test payments (`sim_e2e`) would fail in migration 0033.
- Rules: no subagents, never commit on `main`, `--no-verify` pushes only when the owner allows, Spec Kit for behavior
  changes. Commit your work and update this file before you stop.

### State and notes of that day

What still holds is in `HANDOFF.md`, in fewer words.

- Folder: `~/Projects/cuidacola` inside WSL, the only copy. The old one in `C:\Projects\cuidacola` is emptied (2026-12-18);
  Windows kept the empty folder locked, so the owner removes it by hand.
  From Windows: `\\wsl.localhost\Ubuntu\home\litvi\Projects\cuidacola`; `code .` there opens VS Code.
- Branch: `fix/ask-before-session`.
- Next task: 035 «Títulos que se reconocen», T001, once the owner approves it (draft in the local branch `docs/035-headings`). PR #230 of dependabot only fails because Biome 2.6.11 formats nine files in another way: format them once the open pull requests are in. After that, go on with the in-depth review, web and phone, ease of use first; write a spec for what is visible and wait for the owner to approve it. The rest waits for the owner: legal texts, Apple sign-in, the five-person test, a real phone and the launch tasks of 012.
- `search-kept.spec.js` failed in the CI of `main` and of #296 on 2026-12-22: the postal code of the profile arrived while the box had the focus, and what was typed was refused. Fixed in #297 (`hooks/is-writing.ts`). When a journey fails only in the CI, download its trace first (`gh run download <run>`): it keeps them for two weeks.
- A browser journey may fail once with `__d is not defined`: its trace shows `ERR_NETWORK_CHANGED`. Chromium drops its downloads when the network of the machine changes, and Docker changes it when a container starts or stops. Seen on 2026-12-22 with two runs in parallel; the journey then passed 15 of 15 alone.
- `pnpm check`: passes (181 app tests, 669 API tests, build); all the browser journeys pass on phone and desktop.
  `DEMO_TEST=1 pnpm --filter e2e test` passes its 4 demo tests. The local database holds several demo sets made before #237:
  the local search shows some sitters twice; that is only data on this machine.
- The owner's question of 2026-12-17 (empty gaps on large screens) became spec 023.
- Android emulator: after many hours open it draws a frame every half second, Android's own Settings too, and says that the app
  «isn't responding». A reboot of Android does not fix it; closing the emulator and opening it again does (25 ms a frame).
- With Stripe keys in `.env`, 2 journeys of `search.spec.js` fail (accepting needs the payouts set up). Run them as CI does:
  `AUTH_RATE_LIMIT=false API_RATE_LIMIT=false PASSWORD_BREACH_CHECK=false STRIPE_SECRET_KEY= STRIPE_WEBHOOK_SECRET= docker
  compose up -d --wait`, then `pnpm --filter e2e e2e`. Afterwards, `docker compose up -d --wait` puts it back.
- A stale incremental build of `apps/api` can make `pnpm api:generate` pass locally and fail in CI; delete
  `apps/api/dist` and regenerate if CI says the client is stale.
