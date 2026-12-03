## ADDED Requirements

### Requirement: Persisted plans can be read without generation
The chores API SHALL expose `GET /api/v1/chores/plans/{plan_date}` for an ISO date. It SHALL return the requested `plan_date` and normalized persisted `chores`, including completion state, without creating or regenerating any plan. A persisted snapshot with no chores SHALL still be returned as an existing plan.

#### Scenario: Existing plan is read
- **WHEN** a client requests a date with a persisted plan
- **THEN** the API SHALL return that date and its stored chores and completion state without changing the plan

#### Scenario: Empty plan exists
- **WHEN** a client requests a persisted plan containing no chores
- **THEN** the API SHALL return success with an empty chores list

#### Scenario: Missing plan is read
- **WHEN** a client requests a date with no persisted plan
- **THEN** the API SHALL return HTTP 404 and SHALL NOT create a plan

#### Scenario: Invalid date is read
- **WHEN** a client requests an invalid plan date
- **THEN** the API SHALL return a validation error rather than a missing-plan result and SHALL NOT create a plan

#### Scenario: Existing summary callers are unaffected
- **WHEN** an existing client requests a missing date through the summary endpoint
- **THEN** the existing generate-on-miss behavior SHALL remain available
