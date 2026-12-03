# chores-ui Specification

## Purpose

Define the browser-facing behavior of the chore management interface, including chore display, completion controls, plan management, and score presentation.
## Requirements
### Requirement: Chore table shows per-person weighted scores for the selected plan date
The Chores UI chore list SHALL display, for each variable-executor chore row, the stored score of every in-rotation person for the selected plan date. Scores SHALL be sorted ascending (lowest first). Fixed-executor chores SHALL show the fixed executor's avatar with a lock or "fixed" label instead of scores.

Each score badge SHALL be interactive: clicking it SHALL toggle an inline breakdown revealing the formula components in the format `{execution_count} × 1000 − {days_since_last} = {score}`. When `days_since_last` is null the breakdown SHALL render the cap value (365) in place of `days_since_last`.

#### Scenario: Variable-executor chore shows all stored scores
- **WHEN** a chore with `same_person_next_time: false` is rendered in the chores table
- **THEN** the row SHALL display one score entry per in-rotation person showing the stored score for the selected plan date, sorted by score ascending

#### Scenario: Fixed-executor chore shows fixed executor label
- **WHEN** a chore with `same_person_next_time: true` is rendered in the chores table
- **THEN** the row SHALL show only the fixed executor's avatar/name and a "fixed" or lock indicator, with no score table

#### Scenario: Person with lowest score highlighted
- **WHEN** person scores are displayed for a chore
- **THEN** the entry for the person with the lowest score (the next executor) SHALL be visually distinguished

#### Scenario: Score badge expands to show breakdown
- **WHEN** the user clicks a score badge for person A on chore X where `execution_count` is 2 and `days_since_last` is 14
- **THEN** an inline breakdown SHALL appear showing `2 × 1000 − 14 = 1986`

#### Scenario: Score badge collapses breakdown on second click
- **WHEN** the breakdown is visible and the user clicks the score badge again
- **THEN** the breakdown SHALL be hidden

#### Scenario: Score breakdown renders cap for person who never did chore
- **WHEN** the user clicks a score badge for a person with `execution_count: 0` and `days_since_last: null`
- **THEN** the breakdown SHALL show `0 × 1000 − 365 = -365`

### Requirement: Chore detail panel includes completion controls
The chore detail panel SHALL display a primary "Mark as Done" button when the chore is not yet completed. When the chore is already completed, the primary control SHALL be replaced by a visible "Mark as not Done" button in the same location. The "Done by someone else?" link SHALL only be visible when the chore is not yet completed and a next executor is scheduled. The primary completion button for an incomplete chore SHALL be disabled when no next executor is scheduled.

#### Scenario: Incomplete chore with next executor shows completion action
- **WHEN** a chore detail panel is shown for a chore that is not yet completed and `next_executor_id` is set
- **THEN** the panel SHALL show a "Mark as Done" button that calls `POST /executions` with the `next_executor_id` as the executor
- **AND THEN** the "Done by someone else?" link SHALL be visible

#### Scenario: Incomplete chore without next executor disables completion action
- **WHEN** a chore detail panel is shown for a chore that is not yet completed and `next_executor_id` is null
- **THEN** the panel SHALL show a disabled "Mark as Done" button
- **AND THEN** the "Done by someone else?" link SHALL NOT be rendered

#### Scenario: Completed chore shows undo action instead of completion action
- **WHEN** a chore detail panel is shown for a chore that is already completed
- **THEN** the panel SHALL show a "Mark as not Done" button in place of the "Mark as Done" button
- **AND THEN** the "Done by someone else?" link SHALL NOT be rendered

#### Scenario: Undo action reverses the completion and refreshes the list
- **WHEN** the user clicks "Mark as not Done" for a completed chore
- **THEN** the UI SHALL call the reversal operation for that chore
- **AND THEN** the chore list SHALL refresh so the chore appears not done again

### Requirement: Management UI can trigger plan calculation for the selected plan date
The Chore Plan page SHALL provide plan date selection and a control to regenerate the loaded plan. Management > Chores SHALL NOT show plan date or plan-generation controls. Existing chore management and scheduling SHALL remain usable without a loaded plan.

#### Scenario: Regenerate loaded plan
- **WHEN** the user requests regeneration of the loaded plan
- **THEN** the UI SHALL call the plan generation API for the loaded date and display the refreshed plan

#### Scenario: No plan is loaded
- **WHEN** no plan is loaded
- **THEN** the UI SHALL NOT offer an active regenerate action for a nonexistent loaded plan

#### Scenario: Chore management has no plan controls
- **WHEN** the user opens Management > Chores
- **THEN** plan date and plan-generation controls SHALL NOT be shown
- **AND** existing chore management and scheduling actions SHALL remain available

### Requirement: Chore management page declares a favicon
The HTML document returned by `GET /chores` SHALL include a favicon link in its `<head>` that references `/favicon.ico` and identifies the asset as an ICO image.

#### Scenario: Chore page includes favicon metadata
- **WHEN** a client requests `GET /chores`
- **THEN** the HTML response SHALL contain a `<link rel="icon">` declaration whose href is `/favicon.ico` and whose type is `image/x-icon`

### Requirement: Chore management page declares installable PWA metadata
The HTML document returned by `GET /chores` SHALL reference `/manifest.webmanifest` with `rel="manifest"`, declare a theme color, and declare `/icons/icon-192.png` as an Apple touch icon.

#### Scenario: Chore page includes PWA metadata
- **WHEN** a client requests `GET /chores`
- **THEN** the HTML response SHALL contain manifest, theme-color, and Apple touch icon metadata with the specified resource paths

### Requirement: Chore management manifest describes the broom app
The application SHALL serve `GET /manifest.webmanifest` as valid web app manifest JSON with an app name and short name for chore management, `start_url: "/chores"`, `display: "standalone"`, a theme color, and icon entries for `/icons/icon-192.png` and `/icons/icon-512.png`.

#### Scenario: Browser requests the web app manifest
- **WHEN** a client requests `GET /manifest.webmanifest`
- **THEN** the application SHALL return HTTP 200 with an application manifest media type and valid JSON containing the required install metadata and both icon entries

### Requirement: Chore management provides high-resolution broom icons
The application SHALL serve valid PNG icons at `/icons/icon-192.png` and `/icons/icon-512.png`, and SHALL serve a compatible ICO fallback at `/favicon.ico`. All icon variants SHALL depict the broom emoji `🧹` and the PNG icons SHALL have dimensions matching their filenames.

#### Scenario: High-resolution PNG icons are available
- **WHEN** a browser requests either supported PNG icon path
- **THEN** the application SHALL return HTTP 200 with `image/png` and an image whose dimensions are respectively 192x192 or 512x512

#### Scenario: ICO fallback remains available
- **WHEN** a browser requests `GET /favicon.ico`
- **THEN** the application SHALL return HTTP 200 with `image/x-icon` and a non-empty valid ICO containing the broom artwork

### Requirement: Chore Plan chooses an existing nearby plan on initial entry
On entering Chore Plan without a loaded plan, the UI SHALL check for persisted plans for the browser's local today and tomorrow without generating either. It SHALL load today if present, otherwise tomorrow if present. If neither exists, it SHALL offer to create either today's or tomorrow's plan or cancel.

#### Scenario: Both plans exist
- **WHEN** plans exist for today and tomorrow
- **THEN** the UI SHALL initially load today's plan and allow the user to select tomorrow's plan

#### Scenario: Only tomorrow exists
- **WHEN** no plan exists for today but one exists for tomorrow
- **THEN** the UI SHALL load tomorrow's plan without creating today's plan

#### Scenario: Neither plan exists
- **WHEN** neither today's nor tomorrow's plan exists
- **THEN** the UI SHALL ask whether to create a plan for today or tomorrow
- **AND** SHALL NOT generate a plan until the user chooses a date

#### Scenario: User cancels initial creation
- **WHEN** the user cancels the creation prompt
- **THEN** no plan SHALL be generated and the UI SHALL show a no-plan state

#### Scenario: An empty plan exists
- **WHEN** today's persisted plan contains no chores
- **THEN** the UI SHALL load that plan and show its empty state rather than prompting for creation

#### Scenario: Lookup fails
- **WHEN** plan lookup fails for a reason other than a missing plan
- **THEN** the UI SHALL show an error and SHALL NOT treat the failure as permission to create a plan

### Requirement: Chore Plan identifies and selects the loaded date
The Chore Plan page SHALL show the loaded plan as `Today`, `Tomorrow`, or its date when neither applies, based on the browser's local calendar date. It SHALL retain controls to select today, tomorrow, or an arbitrary date. Loading an existing selection SHALL NOT regenerate it. Selecting a missing date SHALL ask the user to create it or cancel before generating anything.

#### Scenario: User selects a missing arbitrary date
- **WHEN** the user selects a date with no persisted plan
- **THEN** the UI SHALL offer to create that date's plan or cancel
- **AND** SHALL generate it only upon confirmation

#### Scenario: Creation is cancelled or fails
- **WHEN** the user cancels creation or creation fails
- **THEN** the previously loaded plan and its label SHALL remain displayed, if one exists
- **AND** a failure SHALL be reported

#### Scenario: User chooses an existing plan
- **WHEN** the user selects an existing date
- **THEN** the UI SHALL display that plan and the label corresponding to its date without regenerating it

#### Scenario: Label reflects date changes
- **WHEN** the local calendar day changes while a plan remains loaded
- **THEN** the label SHALL be updated to reflect whether the loaded date is today, tomorrow, or another date

#### Scenario: Tab revisit preserves selection
- **WHEN** the user leaves Chore Plan and returns while a plan is loaded
- **THEN** the UI SHALL retain the loaded plan date rather than replacing it with the initial default

#### Scenario: Refresh fails
- **WHEN** regeneration of the loaded plan fails
- **THEN** the UI SHALL report the error and SHALL NOT claim the plan was refreshed

