import datetime

import pytest

from eink_backend import display_schedule as ds
from eink_backend.config import LOCAL_TZ


def local(y, m, d, h, mi=0) -> datetime.datetime:
    """Local-time moment converted to UTC."""
    return datetime.datetime(y, m, d, h, mi, tzinfo=LOCAL_TZ).astimezone(datetime.timezone.utc)


# 2026-03-27 is a Friday, 2026-03-28 a Saturday, 2026-03-29 a Sunday.
@pytest.mark.parametrize(
    "when, expected",
    [
        (local(2026, 3, 27, 10), "layout-choreday.html"),
        (local(2026, 3, 27, 15, 59), "layout-choreday.html"),
        (local(2026, 3, 27, 16), "layout-shabbat-seating.html"),
        (local(2026, 3, 28, 9, 59), "layout-shabbat.html"),
        (local(2026, 3, 28, 10), "layout-shabbat-seating.html"),
        (local(2026, 3, 28, 13, 59), "layout-shabbat-seating.html"),
        (local(2026, 3, 28, 14), "layout-shabbat.html"),
        (local(2026, 3, 29, 12), "layout-shabbat.html"),
    ],
)
def test_get_template_path(when, expected):
    assert ds.get_template_path(when).name == expected


def test_relevance():
    assert ds.is_data_type_relevant("weather", local(2026, 3, 26, 12))
    assert not ds.is_data_type_relevant("seating", local(2026, 3, 26, 12))
    assert ds.is_data_type_relevant("chores", local(2026, 3, 27, 9))
    assert not ds.is_data_type_relevant("chores", local(2026, 3, 27, 16))
    assert ds.is_data_type_relevant("seating", local(2026, 3, 28, 11))
    assert not ds.is_data_type_relevant("bogus", local(2026, 3, 28, 11))


def test_scheduled_since():
    assert ds.was_template_scheduled_since("seating", local(2026, 3, 27, 15), local(2026, 3, 27, 16, 5))
    assert not ds.was_template_scheduled_since("seating", local(2026, 3, 27, 16, 10), local(2026, 3, 27, 16, 30))
    # Last update was in a previous week's window
    assert ds.was_template_scheduled_since("seating", local(2026, 3, 20, 17), local(2026, 3, 27, 16, 5))
    # Not currently scheduled, or always-on
    assert not ds.was_template_scheduled_since("seating", local(2026, 3, 27, 15), local(2026, 3, 27, 15, 30))
    assert not ds.was_template_scheduled_since("weather", local(2026, 3, 26, 1), local(2026, 3, 27, 16, 5))


def test_scheduled_since_dst_week():
    # Israel DST began 2026-03-27 (Friday 02:00); boundaries must still use local time.
    assert ds.was_template_scheduled_since("chores", local(2026, 3, 26, 12), local(2026, 3, 27, 3))
    assert not ds.was_template_scheduled_since("chores", local(2026, 3, 27, 3), local(2026, 3, 27, 9))
