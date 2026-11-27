## 1. Schedule module

- [x] 1.1 Create `src/eink_backend/display_schedule.py` with `ScheduleEntry`, `SCHEDULE`, `DEFAULT_ENTRY` encoding the current chores/seating/default rules in local time
- [x] 1.2 Implement `get_template_path(now_utc)`
- [x] 1.3 Implement `is_data_type_relevant(data_type, now_utc)`
- [x] 1.4 Implement `was_template_scheduled_since(data_type, last_updated_utc, now_utc)` (DST-safe, bounded lookback)

## 2. Wiring

- [x] 2.1 Make `load_template_by_time` use `get_template_path`; remove duplicated hour logic and the TODO
- [x] 2.2 Make `_is_data_type_relevant_at_time` delegate to the schedule module (drop unused `FRIDAY`/`SATURDAY` constants if unused)
- [x] 2.3 Update `what_has_changed` and `cache_status` so `has_changed` also includes `was_template_scheduled_since`
- [x] 2.4 Make `collect_all_data_task` / cache handling mark a scheduled type as updated when its template becomes scheduled, if required for the display to refresh

## 3. Tests and docs

- [x] 3.1 Add unit tests covering the spec scenarios, boundaries (16:00, 10:00, 13:59/14:00) and a DST change
- [x] 3.2 Update `docs/architecture.md` to describe the schedule module
- [x] 3.3 Run the test suite and `openspec validate unify-template-schedule`
