## Context

The UI defaults to today, and both its Chore Plan and Management > Chores loaders call `/summary`. That endpoint generates a missing plan as a side effect. Startup also generates both default plans, and the scheduled job regenerates tomorrow's plan. A persisted `DatedChorePlan` row, not the number of chores in its snapshot, determines whether a plan exists.

## Goals / Non-Goals

**Goals:**
- Let the user discover, create, select, and regenerate plans from Chore Plan.
- Avoid generating plans as a side effect of UI reads while retaining existing summary behavior for other consumers.
- Keep Management chore editing and scheduling usable even when no plan is selected.

**Non-Goals:**
- Change plan calculation, snapshot persistence, startup seeding, scheduled generation, or display rendering.
- Remove arbitrary-date selection or the bulk-update refresh choice.

## Decisions

### Read persisted plans without creating them

Add `GET /api/v1/chores/plans/{plan_date}` for a single ISO date, returning the date and the same normalized chores representation as summary, or 404 when no plan row exists. Reuse snapshot-reading and done-state normalization with the existing summary implementation. A zero-chore snapshot is a successful existing plan. Invalid dates and server failures remain distinct from 404. Keep `/summary` and its generate-on-miss behavior unchanged for existing callers; changing its default would risk breaking rendering and integrations.

The UI uses this operation to look up today's and tomorrow's local calendar dates without generating either. It prefers today, then tomorrow. On an explicit date selection it looks up that date; a missing result prompts for creation, rather than calling `/summary`. The date sent to the server is the ISO date computed by the browser, not a server-relative shortcut. Asynchronous responses must not replace a more recent selection.

### Separate requested and loaded plan state

The initial missing-plan prompt offers Today, Tomorrow, and Cancel. A missing explicitly selected date offers Create and Cancel. Only a successful load or generation becomes the loaded date; cancellation or failure preserves any previously loaded plan and label, or leaves a clear no-plan state on initial entry. Keep Today/Tomorrow shortcuts and the date input on Chore Plan, and compute the label from the loaded date and current local day. A regenerate button operates on that loaded date using the existing generation endpoint and then reloads it. Keep the existing read-only reload action distinct from regeneration and display errors on Chore Plan.

Tab revisits and action-driven reloads must not reset an explicit selection to the default. Re-evaluate the initial preference when entering without a loaded plan, and recompute relative labels after a calendar-day change.

### Decouple management reads from plan creation

Remove the Management plan toolbar and its date listeners. Replace its auto-generating summary read with non-mutating reads that supply the chore definitions and current schedule state needed for its existing edit and schedule forms, even when no plan exists. Extend a read API if necessary instead of generating a plan for management. Keep bulk-update plan refresh choices on Chore Plan; successful refreshes reload the displayed plan only when appropriate and must not silently change its selected date.

### Preserve independent background behavior

Startup seeding and the scheduled tomorrow job remain unchanged. Consequently, a fresh application startup normally already has both plans; the prompt applies when the UI actually observes neither. A background job or another user may create a plan after lookup; generation is the explicit action and remains date-scoped. Avoid removing automated generation just to make the prompt more frequent.

## Risks / Trade-offs

- [Concurrent navigation or date selection] → Discard stale asynchronous results and keep the loaded label tied to the displayed snapshot.
- [Read failure mistaken for a missing plan] → Prompt only on a genuine 404 and show other errors without generating anything.
- [Management depends on summary state] → Preserve populated schedule fields and CRUD behavior using non-mutating current-state data, with focused tests.
- [Local and server dates differ] → Use explicit browser-local ISO dates consistently for UI lookups and generation; automated server jobs retain their existing timezone behavior.
- [Empty persisted plan] → Treat the row as existing and show the existing empty-list message rather than prompting.
