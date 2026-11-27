## Context

Current rules (local time, `LOCAL_TZ`):
- Friday before 16:00: `layout-choreday.html` (chores).
- Friday from 16:00, or Saturday 10:00–13:59: `layout-shabbat-seating.html` (seating).
- Otherwise: `layout-shabbat.html` (default).
- zmanim, weather and calendar are always relevant.

`load_template_by_time()` and `_is_data_type_relevant_at_time()` each hard-code these. `/cache-status` and `/what-has-changed` compare DB timestamps to the client's last update, without regard to schedule transitions.

## Goals / Non-Goals

**Goals:**
- One data structure holds the schedule; both existing behaviors derive from it.
- Pure, easily tested functions taking a UTC datetime.
- Detect schedule transitions between two instants.

**Non-Goals:**
- Changing the actual schedule times or templates.
- Changing the DB schema or cache expiry logic.

## Decisions

1. **New module `display_schedule.py`** with a frozen dataclass `ScheduleEntry(weekday, start: time, end: time, template_path, data_type)` (end exclusive; `data_type` is the type driving that template) and a module-level tuple `SCHEDULE` plus `DEFAULT_ENTRY` (shabbat template, `data_type=None`). Later entries override earlier ones, matching the current code's override order. Time windows are expressed as local time. Alternative: a function-per-rule approach — rejected, as it's what we have now.
2. **`get_template_path(now_utc) -> Path`**: returns the matching entry's path, or the default.
3. **`is_data_type_relevant(data_type, now_utc) -> bool`**: types not tied to any schedule entry (zmanim, weather, calendar) are always relevant; a scheduled type (chores, seating) is relevant iff its entry is active. Unknown types are not relevant (current behavior).
4. **`was_template_scheduled_since(data_type, last_updated_utc, now_utc) -> bool`**: True if some window of the type's entry started (its start boundary was crossed) in `(last_updated, now]`, or is active at `now` while it was not active at `last_updated`. Implemented by walking the local-day boundaries in the interval, bounded to e.g. 8 days (longer gaps: return True if the type is currently relevant). For always-relevant types returns False (only data changes matter). Naive datetimes are treated as UTC; the existing UTC assertion is kept.
5. **Wiring**: `main.py` keeps `_is_data_type_relevant_at_time` as a thin wrapper (or callers switch directly) and `load_template_by_time` calls `get_template_path`. `what_has_changed` and `cache_status` set `has_changed = timestamp > client_last_updated or was_template_scheduled_since(data_type, timestamp, now)`. Note the DB timestamp is the "last update" argument, per the request.
6. Template base directory `/app/assets` stays as it is today, defined once in the schedule module.

## Risks / Trade-offs

- [DST transitions near boundaries] → Use `zoneinfo` local-time conversion of instants, not naive arithmetic; add a test around a DST change.
- [Repeated refresh: schedule trigger stays true until the DB timestamp is updated] → Intended: it is a transition test against last-update time, so once the data is saved after 16:00 it stops firing. The caller (collect task) must refresh a type when this returns True; tasks will include that.
- [Behavior change for `/cache-status` clients] → Only adds additional "should update" signals at transitions.
