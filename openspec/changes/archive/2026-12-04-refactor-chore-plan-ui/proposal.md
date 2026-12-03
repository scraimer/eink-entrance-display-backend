## Why

Plan controls are split between the Chore Plan and Management pages, and opening a missing plan silently creates it. Users need to see which plan they are viewing and decide when to create or refresh it.

## What Changes

- On entering Chore Plan, load today's existing plan if available, otherwise tomorrow's; if neither exists, offer to create a plan for today or tomorrow.
- Show the loaded plan as Today, Tomorrow, or its date, and provide a control on Chore Plan to regenerate the loaded plan.
- Keep date selection on Chore Plan, asking before creating a missing selected date.
- Remove plan date and regeneration controls from Management > Chores without changing chore management.
- Provide a non-mutating way for the UI to determine whether a dated plan exists while preserving existing summary consumers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `chores-ui`: Move plan management to the Chore Plan page and add explicit selection, creation, and refresh behavior.
- `chores-api`: Provide non-mutating access to persisted plans for the UI.

## Impact

- Affects the chore UI, chores API and their tests; the existing plan generation, scheduler, and display summary behavior remain intact.
- Adds a read-only API contract for plan lookup. No new dependencies are expected.
