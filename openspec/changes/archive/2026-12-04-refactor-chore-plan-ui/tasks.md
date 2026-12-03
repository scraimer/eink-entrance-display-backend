## 1. Non-mutating plan access

- [x] 1.1 Extract shared persisted-plan reading and completion normalization, and add the read-only dated-plan endpoint with distinct invalid-date and missing-plan errors.
- [x] 1.2 Preserve the existing summary generate-on-miss behavior and add any non-mutating current-state access needed by Management.
- [x] 1.3 Add API tests for existing, empty, missing, invalid, and completed plans, unchanged snapshots, and summary compatibility.

## 2. Chore Plan interactions

- [x] 2.1 Implement initial today/tomorrow lookup, selection preference, and the create-or-cancel prompt without implicit generation.
- [x] 2.2 Separate requested and loaded dates; retain today, tomorrow, and arbitrary date selection, and prompt before creating a missing selected date.
- [x] 2.3 Display Today, Tomorrow, or the loaded ISO date, updating after local date changes; ignore stale asynchronous responses.
- [x] 2.4 Move plan regeneration to Chore Plan, preserve read-only reload and bulk-update refresh behavior, and surface lookup and generation errors.

## 3. Management and verification

- [x] 3.1 Remove Management > Chores plan controls and replace auto-generating summary reads with non-mutating chore and current schedule state reads.
- [x] 3.2 Add focused UI tests for initial availability combinations, empty plans, create/cancel/failure, date labels and selection, regeneration, tab revisits, and management without a plan.
- [x] 3.3 Test existing chore editing, scheduling, completion, bulk refresh, and summary consumers for regressions; run the relevant test suites.
- [x] 3.4 Update directly affected chores API and UI documentation for plan lookup and the relocated controls.
