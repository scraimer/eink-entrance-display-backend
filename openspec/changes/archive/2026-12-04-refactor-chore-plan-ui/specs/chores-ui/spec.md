## MODIFIED Requirements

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

## ADDED Requirements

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
