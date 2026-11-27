"""Single source of truth for the time-based display schedule."""

import datetime
from dataclasses import dataclass
from pathlib import Path

from .config import LOCAL_TZ

ASSETS_DIR = Path("/app/assets")

FRIDAY = 4
SATURDAY = 5


@dataclass(frozen=True)
class ScheduleEntry:
    """A weekly window (local time, end exclusive) in which a template is shown."""

    weekday: int
    start: datetime.time
    end: datetime.time
    template_path: Path
    data_type: str | None


DEFAULT_ENTRY = ScheduleEntry(
    weekday=-1,
    start=datetime.time.min,
    end=datetime.time.max,
    template_path=ASSETS_DIR / "layout-shabbat.html",
    data_type=None,
)

SEATING_TEMPLATE = ASSETS_DIR / "layout-shabbat-seating.html"

SCHEDULE: tuple[ScheduleEntry, ...] = (
    ScheduleEntry(FRIDAY, datetime.time(0), datetime.time(16), ASSETS_DIR / "layout-choreday.html", "chores"),
    ScheduleEntry(FRIDAY, datetime.time(16), datetime.time.max, SEATING_TEMPLATE, "seating"),
    ScheduleEntry(SATURDAY, datetime.time(10), datetime.time(14), SEATING_TEMPLATE, "seating"),
)

_ALWAYS_RELEVANT_TYPES = frozenset({"zmanim", "weather", "calendar"})
_SCHEDULED_TYPES = frozenset(e.data_type for e in SCHEDULE)


def _to_local(moment: datetime.datetime) -> datetime.datetime:
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=datetime.timezone.utc)
    return moment.astimezone(LOCAL_TZ)


def _is_active(entry: ScheduleEntry, local: datetime.datetime) -> bool:
    return entry.weekday == local.weekday() and entry.start <= local.time() < entry.end


def _active_entry(local: datetime.datetime) -> ScheduleEntry | None:
    return next((e for e in SCHEDULE if _is_active(e, local)), None)


def get_template_path(now_utc: datetime.datetime) -> Path:
    """Return the path of the template to display at the given time."""
    entry = _active_entry(_to_local(now_utc))
    return (entry or DEFAULT_ENTRY).template_path


def is_data_type_relevant(data_type: str, now_utc: datetime.datetime) -> bool:
    """Whether changes to the data type matter for the display at the given time."""
    if data_type in _ALWAYS_RELEVANT_TYPES:
        return True
    if data_type not in _SCHEDULED_TYPES:
        return False
    local = _to_local(now_utc)
    return any(e.data_type == data_type and _is_active(e, local) for e in SCHEDULE)


def was_template_scheduled_since(
    data_type: str, last_updated_utc: datetime.datetime, now_utc: datetime.datetime
) -> bool:
    """
    True if the data type's template window is active now and began after the
    last update, so the data should count as updated even if it did not change.
    """
    local_now = _to_local(now_utc)
    entry = next(
        (e for e in SCHEDULE if e.data_type == data_type and _is_active(e, local_now)),
        None,
    )
    if entry is None:
        return False
    window_start = datetime.datetime.combine(local_now.date(), entry.start, tzinfo=LOCAL_TZ)
    return _to_local(last_updated_utc) < window_start
