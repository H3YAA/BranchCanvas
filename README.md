# BranchCanvas

An offline workspace for exploring physical product concepts in two interfaces. Both use the same deterministic rules. Everything required to run the release is included here. No account, model, API key, cloud service or network connection is needed.

![Desktop workspace](screenshots/BranchCanvas-Desktop.jpg)

## Run the complete local website

Use Node.js 22.14 or newer. Node.js 24 is recommended. Extract the ZIP, open a terminal in the folder containing this README and run

```sh
npm start
```

Open **http://127.0.0.1:4173** in a current browser. Keep the terminal open. Stop with Ctrl+C. The prebuilt server uses only Node built-ins. No dependency installation is needed to start it. A Node warning about experimental SQLite support can appear on some versions.

The server listens on the local computer only. Open it directly on its configured port. A forwarded preview with a different host or port will get HTTP 403. It creates `data/branchcanvas.sqlite` and saves all briefs, both workspaces and a timestamped action log there. Use one editing tab at a time. A conflicting save displays a warning and keeps the unsaved copy in memory so you can export it. Stop the server before copying the data directory as a backup. Set the optional `PORT` or `BRANCHCANVAS_DATA` environment variable to change the port or storage directory.

## Quick preview without Node

Open **dist/index.html** directly in a modern browser. This self-contained file uses the same interface, catalog and generation rules. It saves to browser storage where supported. Some browsers restrict storage for downloaded files or private windows. Use the local server for reliable persistence. The HTML file and the server have separate save locations and do not sync. Do not open the source index.html in the project root directly.

## Try it in two minutes

1. The first launch opens a laptop stand brief. N1 costs $28.30. The three siblings cost $24.40, $32.40 and $26.40. One concept is starred as an example. No interactions are pre-recorded.
2. Click **Compact-Fold**. Move **Cost target** to $10. Choose the light bulb beside the prompt, pick **Improve ergonomics**, then click **Add branch**. The new child includes the folding hinge and shows an estimated $36.30 total, $26.30 over budget. Inspect the original node to confirm its estimate has not changed.
3. Choose **Full specification** to review the inherited prompt path, saved settings, components, risk and proposed tests. Click any ancestor ID to return to that concept.
4. Click **Compare** and select two to four designs. Star a preferred design. Drag a node, pan the background and try Fit all or Auto-arrange. Undo and redo apply to generation only. Keyboard shortcuts are Ctrl/Command+Z and Ctrl/Command+Shift+Z outside text fields.
5. Switch to **Linear Chat**. Try “Make it portable” and then “Increase stability”. Inspect the initial reply. A new refinement still uses the latest message. Return to **Spatial Canvas** to see the original branches.
6. Try **New brief** and choose a different product. The folder beside Design brief lists previous projects. **Load demo example** opens a fresh project. Reset asks for confirmation and clears the active workspace only. The interaction log is retained.
7. Use **Export** to save project JSON or interaction CSV. Reload the page to confirm local persistence.

On a phone, use the product name below the header for the brief and sliders. Tap a card for the inspector, or its plus button to choose a parent. The compact vertical tree keeps its drag offsets separate from desktop positions.

[Phone screenshot](screenshots/BranchCanvas-Phone.jpg)

## Demo boundaries

- The five product families are laptop stand, desk lamp, water bottle, chair and backpack. Each has balanced, portable, ergonomic, stable and economy presets. The selected family determines the available parts and drawings.
- Use a whole-dollar cost target between $10 and $100. Ergonomic priority and form complexity range from 1 to 10. Selecting a different canvas node restores its settings. Changes affect future generations. A brief can set the initial target. Use the slider for subsequent budget changes.
- The generator looks for focus keywords, then uses control values and the parent focus. Unrecognised text stays in the specification. Repeated requests can produce the same preset. Ancestry is preserved, but arbitrary requirements are not semantically enforced. The sketches are schematic. All cost estimates are illustrative USD amounts, computed in integer cents. No prices, performance, compliance or safety claims have been validated.
- This local prototype has one user, up to 100 projects and 200 active concepts per workspace. The standalone file is additionally limited by browser storage quota. Neither version transmits activity to a third party. Anyone with access to the local data or exports can read them.
- JSON contains one project, both histories, settings, positions, concept details, redo stacks and the activity log. CSV contains timestamped interaction events including view changes, generation, selection, backtracking, slider changes, stars, movement, comparisons and exports. It does not record raw pointer movements, every keystroke or participant identities. This is a demo, with no study findings or live AI. Exports are for analysis and there is no import interface.

## Development

Install dependencies once with network access or a populated npm cache. Use the included lockfile for reproducible installs.

```sh
npm ci
npm run dev
```

Alternatively, use `npm install`. The Vite dev server mounts the same local API and uses the same data directory. Stop any other instance first.

```sh
npm test
npm run build
npm run preview
```

Tests use the Node test runner and temporary databases. The build type-checks the project, bundles the standalone page, embeds third-party notices and builds the local server. Preview serves the standalone build with browser storage. Run `npm start` for SQLite.

## Code map

| Path | Responsibility |
| --- | --- |
| src/ui | React panels, React Flow graph, chat, comparison, SVG schematics and responsive dialogs |
| src/domain/catalog.ts | Five product families and 25 base recipes |
| src/domain/generator.ts | Prompt rules, control thresholds, inherited details and itemised arithmetic |
| src/domain/model.ts | Project state, parent links, history, event records and CSV escaping |
| src/domain/layout.ts | Desktop tree, compact outline and placement after manual moves |
| src/client.ts | Optimistic local updates, queued API writes, storage fallback and file downloads |
| server/api.ts | Local JSON endpoints, command validation, version checks and transactional SQLite writes |
| server/main.ts and server/http.ts | Loopback-only entry point for the bundled frontend and API |
| tests/studio.test.mjs | Domain, storage, API and layout checks |

The full-stack client reads `GET /api/state`. It posts each command to `POST /api/actions` as JSON containing `revision`, `action` and an ISO timestamp `at`, with header `X-BranchCanvas: 1`. The server recomputes the result with the shared domain code and commits the workspace and event together. A stale revision returns HTTP 409. Graph edges always point from a parent to a newly created child. Each canvas is a tree, a single-parent directed acyclic graph.

For a future online generator, keep provider credentials and requests on the server. Preserve these presets as a reproducible baseline. Use the selected ancestry and saved controls as input, validate the returned concept and recalculate its component total before storage.

Bundled dependencies and fonts are credited in THIRD-PARTY-NOTICES.txt.
