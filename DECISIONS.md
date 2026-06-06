# DECISIONS.md

> Keep this short. Bullets are fine. Be specific and honest. We read every word.

## The feature: assignees + filtering

# DECISIONS.md

## The feature: assignees + filtering

**What I built**
- Added a nullable `assignee_id` column to the tasks table, extended GET/POST/PATCH endpoints to read, write, and filter by assignee, and added two pieces of UI: a per-task assignee dropdown and a top-level "filter by assignee" dropdown.

**Decisions I made on the ambiguous parts**
- How I handled tasks with no assignee:
  Treated "unassigned" as a first-class state, not a missing one. `assignee_id` is nullable in the schema. The filter has an explicit "Unassigned" option that the frontend sends as `assignee_id=unassigned`, which the server translates into `WHERE assignee_id IS NULL`. The per-task dropdown also includes an "Unassigned" option so users can remove an assignment.

- Single-select vs multi-select filter, and why:
  Single-select. The existing status filter is single-select, so I matched that pattern for visual and behavioral consistency. Multi-select would be more powerful but would feel out of place next to the other filter and would have required different UI logic.

- How the assignee filter interacts with the existing status/search filter:
  They AND together. The server combines all three with consecutive AND clauses in SQL, the same way status and search were already combined. So "Open" + "Ada Obi" + search "fix" shows only Ada's open tasks containing "fix".

- Where the filter state lives (URL, local state, etc.) and why:
  Local component state via useState, matching how status and search already worked. The URL would be nicer (refreshable, shareable) but it would have meant retrofitting the existing filters too. Out of scope for the time budget.

**Anything I assumed instead of asking**
- Assigning happens on a per-task dropdown rather than in the create form, because most teams assign after creation and a per-row control handles initial assignment and reassignment with one UI.

## The bug

- What the bug was:
  Double-submission in NewTaskForm. Clicking "Add" or pressing Enter multiple times in quick succession created duplicate tasks. The handleSubmit function awaited createTask but didn't track in-flight submissions, so a second click during the await window fired a second POST with the same title.

- How I found it:
  Tried to use the app the way an impatient user would. On localhost the request returns in around 5ms, too fast for a human to click twice inside that window, so I throttled the network in DevTools to "Slow 4G" to simulate realistic user conditions. Once throttled, double-clicking Add reliably produced duplicate rows.

- Why my fix is correct (and not just "it stopped happening"):
  The root cause was the absence of in-flight state. The fix adds a `submitting` boolean that gates the start of handleSubmit. setSubmitting(true) runs before the network call, so any second click during the await hits `if (submitting) return;` and bails. The submitting flag resets inside a try/finally so the form doesn't get permanently stuck if the request errors out. I also added `disabled={submitting}` to the button for visual feedback. The logic gate is what actually kills the bug; the disabled attribute is UX polish.

- Anything similar I noticed but didn't fix:
  The search input has a race condition. Each keystroke fires a fresh fetchTasks with no debounce and no in-flight cancellation. Under slow network, three keystrokes can fire three requests that resolve out of order, briefly painting stale results. The fix would be a debounce of 200-300ms before fetching, or an AbortController per request that cancels the previous before sending the next. I left this out of scope because the brief explicitly flagged scope discipline as a signal.

## Tradeoffs

- What I deliberately did NOT do, and why:
  - Did not put filter state in the URL. Local state matches the existing pattern and fits the time scope.
  - Did not change the search behavior to "starts with" matching. The existing `LIKE %query%` is conventional contains-anywhere behavior and changing it would be a UX redesign nobody asked for.
  - Did not fix the search race condition (documented above).
  - Did not add tests. The brief explicitly said no gold-plating.
  - Did not put the assignee select in the create form, because the per-row control handles both initial assignment and reassignment cleanly.

- Where I leaned on AI, and what I changed or rejected from what it gave me:
  Used Claude Code throughout, reviewing each diff before accepting. The biggest back-and-forth was on the PATCH refactor: the original endpoint hardcoded that status was required, but the new feature meant the endpoint had to accept either status, assignee_id, or both. The dynamic-SQL pattern (collecting set clauses and params into arrays then joining with commas) is mine in concept, executed by Claude Code. I also pushed back when Claude Code initially missed adding `disabled={submitting}` to the Add button and asked for it in a follow-up prompt. Toward the end I accepted UI edits more quickly under time pressure but tested the resulting UI end-to-end before committing.

## If I had more time

- Next thing I'd do:
  Fix the search race condition with an AbortController, then move the filter state into URL search params so refreshes preserve the view and team members can share links to a filtered list.

- Where this design breaks at 10x or 100x the data:
  The search uses `LIKE %query%` which can't use an index, so search latency would grow linearly with task count. At 100x data this becomes painful. The fix would be a full-text search index (SQLite FTS5, or a proper search engine if scale grows further). Also, the GET endpoint returns every matching task in one response with no pagination, so rendering and bandwidth would degrade at scale.

- One thing about the existing codebase I'd want to refactor and why:
  The PATCH endpoint's "build SQL from partial body" pattern that I introduced for status + assignee_id should be extracted into a small utility. If the app grows and more fields become partially-updatable, every new field would otherwise require re-writing the route in the same dynamic-build style.

## Time spent

- Roughly: 5 hours (across an overnight session, including environment setup on a new Windows machine)

## Deployment (optional)

- Not deployed. Prioritized the core task per the brief.