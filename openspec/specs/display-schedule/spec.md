# display-schedule Specification

## Purpose

Define a single schedule that drives template selection, data-type relevance, and schedule-triggered refresh.

## Requirements

### Requirement: Single schedule definition
The system SHALL define the time-based template schedule in exactly one data structure, and both template selection and data-type relevance MUST be derived from it.

#### Scenario: Schedule drives both behaviors
- **WHEN** a schedule window is changed in the data structure
- **THEN** both the selected template and the relevance of its data type reflect the change without any other code edit

### Requirement: Template path by time
The system SHALL provide a function returning the template path to display at a given UTC time, evaluated in local time, falling back to the default template when no window matches.

#### Scenario: Friday morning
- **WHEN** the local time is Friday 10:00
- **THEN** the chores template path is returned

#### Scenario: Friday evening
- **WHEN** the local time is Friday 16:00
- **THEN** the seating template path is returned

#### Scenario: Saturday meal window
- **WHEN** the local time is Saturday 13:59
- **THEN** the seating template path is returned

#### Scenario: Default
- **WHEN** the local time is Sunday 12:00
- **THEN** the default (shabbat) template path is returned

### Requirement: Data-type relevance
The system SHALL provide a function stating whether changes to a named data type are relevant at a given time. Data types not tied to a schedule window (zmanim, weather, calendar) MUST always be relevant; scheduled types (chores, seating) MUST be relevant only while their window is active; unknown types MUST NOT be relevant.

#### Scenario: Seating outside window
- **WHEN** the type is "seating" and the local time is Thursday 12:00
- **THEN** the result is False

#### Scenario: Always-on type
- **WHEN** the type is "weather" at any time
- **THEN** the result is True

### Requirement: Schedule-triggered update
The system SHALL provide a function taking a data type, its last update time and the current time, returning True when that type's template window became active in between (its window was not active at the last update but is active now, or a window start was crossed), even if the data did not change.

#### Scenario: Seating becomes scheduled
- **WHEN** seating was last updated Friday 15:00 and now is Friday 16:05
- **THEN** the result is True

#### Scenario: Already updated within window
- **WHEN** seating was last updated Friday 16:10 and now is Friday 16:30
- **THEN** the result is False

#### Scenario: Always-on type
- **WHEN** the type is "weather"
- **THEN** the result is False regardless of times

### Requirement: Change reporting honors schedule
The `/what-has-changed` and `/cache-status` endpoints SHALL report a data type as changed when its data timestamp is newer than the client's last update OR the schedule-triggered update function (given the data timestamp and the current time) returns True.

#### Scenario: Unchanged seating at 16:00
- **WHEN** the client last updated Friday 15:50, the seating data timestamp is Friday 15:00, and now is Friday 16:01
- **THEN** seating is reported as changed and relevant
