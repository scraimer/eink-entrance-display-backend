## Why

The weekly display schedule is encoded twice in `main.py`: `load_template_by_time()` picks the template, and `_is_data_type_relevant_at_time()` decides whether a data type matters now. They duplicate the same Friday/Saturday hour thresholds and must be kept in sync by hand (there is a TODO about it). Also, a scheduled switch to a template (e.g. seating at 16:00) does not count as a change unless the underlying data changed, so the display may not refresh.

## What Changes

- Introduce a single schedule data structure describing which template (and which data type it is tied to) is shown in each time window.
- Add functions answering:
  - the template path to show at a given time;
  - whether changes to a data type (including the default/always-on types) are relevant at a given time;
  - whether a data type's template became scheduled between its last DB update time and now (so it should be treated as "updated" even if the data is unchanged).
- Refactor `load_template_by_time()` and `_is_data_type_relevant_at_time()` to delegate to the schedule.
- Make `/what-has-changed` and `/cache-status` treat a data type as changed when its template was scheduled in since the last update.

## Capabilities

### New Capabilities
- `display-schedule`: single source of truth for time-based template selection, data-type relevance, and schedule-triggered refresh.

### Modified Capabilities

## Impact

- Code: `src/eink_backend/main.py` (template selection, relevance, `cache_status`, `what_has_changed`); new module `src/eink_backend/display_schedule.py`.
- Docs: `docs/architecture.md`.
- Tests: new unit tests for the schedule. No API shape or dependency changes.
