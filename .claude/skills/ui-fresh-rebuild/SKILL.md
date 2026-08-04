# UI Fresh Rebuild — lessons from the Pipeline50 restyle session

Distilled from a session that rewrote a React single-file app's entire UI (App.jsx + App.css) from scratch while keeping every piece of business logic, then survived three rounds of screenshot-driven bug reports and a design-polish pass. Written for Opus 4.8 doing the same class of task: "rebuild the UI, don't touch the behavior."

## 1. A "fresh rewrite" is a transplant, not a rebirth

**Summary:** Copy state, handlers, constants, and API calls verbatim; only the render tree and CSS get rewritten.

**Why it mattered:** The user asked "can we not restyle the whole thing" — meaning new visuals, zero behavior change. Any drift in logic during a rewrite is a regression the user didn't ask for and won't expect.

**Rule (falsifiable):** Before calling the rewrite done, grep the new file for every business constant and function signature from the old one — `STORAGE_KEY`, `NUDGE_DAYS`, `computeVerdict`, `callClaude`, `PIPELINE_COLS`, `ALL_STATUSES` — and confirm each appears with identical values/semantics. If `STORAGE_KEY` changed, users silently lose their saved data.

**Example:** The rewrite kept `STORAGE_KEY = "jobhunt-v2"` and `computeVerdict(job, minFixed)` returning the same four strings (`"clears" | "borderline" | "verify" | "below"`) so localStorage data and verdict-driven UI kept working with zero migration.

## 2. When the user reports N symptoms, look for one root cause first

**Summary:** "Three scrollbars" was one bug — `html`/`body` lacked `overflow: hidden` and `.app` used `min-height` instead of `height`.

**Why it mattered:** The tempting fix is three per-container patches (`overflow: hidden` on each offender). That leaves the layout fragile: the next tall component re-creates the browser scrollbar.

**Rule (falsifiable):** For any viewport-overflow symptom, check the chain `html → body → .app → .content` before touching leaf components. The fix is done only when `html { height: 100%; overflow: hidden }`, `body` likewise, and the shell uses `height: 100dvh` (not `min-height`). If you patched a leaf `.jd-box` before checking the root, you did it in the wrong order.

**Example:** One edit at the root killed two of the three scrollbars; the third (`.jd-box` inner scroll) was then a deliberate choice (`scrollbar-width: none`), not a whack-a-mole.

## 3. Encode display metadata in state shape, not in string parsing

**Summary:** `scanMsg` went from a string to `{ text, type: "ok"|"err"|"neutral" }` the moment the banner needed a color.

**Why it mattered:** The scan-complete banner has three visual states. Deriving color by sniffing the message text ("failed" in string → red) breaks the first time copy changes.

**Rule (falsifiable):** If a piece of state drives more than one visual attribute (text + color, label + icon), it must be an object, and the render must switch on the discriminant field only — never on the human-readable text. Check: changing the banner copy must not change its color.

**Example:** `setScanMsg({ text: "Scan failed — check your connection and retry", type: "err" })` with `className={`scan-banner ${scanMsg.type}`}`.

## 4. Per-row dynamic style goes through a CSS custom property, not class permutations

**Summary:** The verdict-colored left rail is `style={{ "--row-rail": railColor }}` in JSX plus `border-left: 3px solid var(--row-rail, var(--b1))` in CSS.

**Why it mattered:** Verdict × status produces ~28 color combinations. Generating a class per combination bloats CSS and couples the stylesheet to business enums; the CSS-var bridge keeps color logic in JS (where the priority rules live) and geometry in CSS.

**Rule (falsifiable):** When a style value is computed per-item from data, the CSS must contain exactly one rule using `var(--x, fallback)` and zero verdict/status-named color classes. If you find `.job-row.verdict-clears { border-left-color: ... }` in the CSS, refactor.

**Example:** Rail priority was pure JS: `Offer/Interview → green, Rejected → red, Skipped → gray, else VERDICT_META[verdict].dot` — one place to read the whole precedence.

## 5. Number inputs must not commit unparseable intermediate states

**Summary:** `Number(e.target.value) || 0` snaps the field to 0 while the user is mid-edit; parse first, commit only on success.

**Why it mattered:** The user reported "criteria does not seem to work" — the ₹-floor input became 0 the instant they cleared it to retype, corrupting the saved criteria.

**Rule (falsifiable):** Every numeric `onChange` must be `const v = parseFloat(e.target.value); if (!isNaN(v)) update(...)`. Test: select-all + delete in the field must leave the stored value unchanged, not zero it.

## 6. Event handlers belong on the element that must own them

**Summary:** The ATS "Scan" button failed intermittently because it relied on a parent wrapper's `stopPropagation` instead of carrying its own handler.

**Why it mattered:** Clickable rows containing clickable children is this app's core pattern (row selects, button scans, select changes status, link opens). Any child that borrows propagation control from a parent breaks under React 18 batching edge cases.

**Rule (falsifiable):** Inside a clickable row, every interactive child has its own `onClick={(e) => { e.stopPropagation(); doThing(); }}` — grep the row render; a bare `<button onClick={() => doThing()}>` inside `.job-row` is a bug even if it currently works.

## 7. "Not an error" data needs non-error presentation

**Summary:** COMP showing "verify" for every unverified salary read as a broken component; the fix was a muted "—" with the comp note as a hover tooltip.

**Why it mattered:** `compFixed: null` is correct, common data (most seed jobs). A loud label on correct data made the user file it as a bug. The data didn't change — only its visual register did.

**Rule (falsifiable):** For nullable fields shown in a dense table, render null as a muted em-dash with `title={noteField}`, never as a word that could read as a state machine label. If the user asks "why does every row say X," the presentation was wrong even though the data was right.

## 8. Spend the boldness once; pay for it by deleting elsewhere

**Summary:** The design pass added exactly one risk (the 3px left rail) and funded it by removing the most templated element (stat-card icon boxes).

**Why it mattered:** The frontend-design brief demands one justified aesthetic risk. Two risks compete; zero reads as template. The rail replaced the 8px dot's job (status at a glance) with something scannable across 30 rows — it earned its place by doing an existing job better, not by decorating.

**Rule (falsifiable):** After a design pass, you must be able to name (a) the one element you'd point to as the signature and (b) at least one element you deleted to make room. If the diff only adds, it failed. Here: added rail + tabular-nums; deleted `.stat-icon` (set `display: none`, removed the JSX div).

## 9. A removed visual element still owns layout — trace its column

**Summary:** Killing the dot required shrinking `colWidths.dot` 28→10 and keeping the grid at exactly 8 columns so `gridTemplateColumns` and the resize logic stayed valid.

**Why it mattered:** The dot's grid column, the `colWidths` state object, the `COL_MIN` map, and the header row all assume the same column count. Deleting the `<div className="jr-dot">` without touching those desyncs every row from its header.

**Rule (falsifiable):** When adding/removing a table column, count template entries in `gridTemplateColumns`, keys in `colWidths`, keys in `COL_MIN`, header cells, and row cells — all five must match. The session kept the dot cell as a zero-size spacer specifically to avoid touching four other places.

## 10. After compaction, Grep for symbols; don't re-read whole files

**Summary:** Resuming with stale file knowledge, one grep for `VERDICT_META|colWidths|jr-dot|jr-comp|stat-val` located every edit site in a 900-line JSX file in one call.

**Why it mattered:** Both App.jsx and App.css were too large to hold post-compaction. Reading them whole burns context you'll need for the edits themselves.

**Rule (falsifiable):** Post-compaction edit workflow is: Grep for the class/state names you're about to change → Read only the returned line ranges (±20 lines) → Edit. If your first tool call after resuming is `Read` on the full file, you chose wrong.

## 11. Edit failures mean the file moved — re-read the exact lines, then retry

**Summary:** An Edit failed with "File has been modified since read" (user had the file open in the IDE / a linter touched it); the fix was a 6-line targeted Read of the edit site, then the same edit.

**Rule (falsifiable):** On that specific error, do not re-read the whole file and do not rewrite the edit — Read only the lines around your `old_string`, confirm it still matches, retry verbatim. If it no longer matches, the external change is information: check what changed before overwriting it.

## 12. This is a Windows box — verify tooling before promising a skill's CLI path

**Summary:** The ui-ux-pro-max skill's CLI needs Python; Python isn't installed here, so the fallback was applying the skill's written guidelines manually.

**Why it mattered:** Burning turns on `python script.py` retries when `python` doesn't exist wastes the user's time; the skill's value was in its documented rules, not its scripts.

**Rules (falsifiable, environment-specific):**
- Kill the dev server with `Get-Process -Name "node" | Stop-Process -Force -Confirm:$false` — there is no `pkill` and Ctrl-C doesn't reach background tasks.
- PowerShell here is 5.1: no `&&`, no ternary. Chain with `;` + `if ($?)`.
- If a skill ships CLI scripts, check the interpreter exists (`Get-Command python`) once; on failure, apply the skill's prose guidelines directly instead of retrying.
