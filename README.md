# Linear for Orca

An unofficial sidebar for Linear that works through your existing Orca connection. It runs inside the sidebar. The optional external link opens a specific issue in your default browser.

## Install

Connect Linear in Orca settings. Check that `orca linear team list --json` returns your teams. Use a recent Orca desktop build with `linear list-issues` and `linear save-issue`.

```sh
orca plugin install darklabs9/orca-linear --ref v0.1.0 --json
```

Review Orca's permission prompt. The trusted Node worker runs with your user account's access and calls the local Orca CLI as you. It requests only private plugin storage for preferences, favorite issue identifiers and saved filters. No separate Linear token or terminal access permission is requested. Installing does not post comments or edit tickets.

## Using the panel

- Select the workspace name to switch teams or theme. Navigation includes team issues, active work, backlog, triage, assigned issues, favorites, projects, cycle lookup and views.
- Search by text or paste a complete issue identifier. Use Filter to narrow the list by status, priority, label, assignee, project or cycle. Save view stores those filters locally. Open Views to revisit them or read team and workspace issue views.
- Display switches between lists and boards. Group and order loaded results, choose visible fields and collapse groups. Scroll sideways on a narrow board. Drag a card between status columns or right-click an issue to propose a status change, then confirm the move.
- Open an issue to read the description, comments, activity, links and sub-issues. Edit properties and Markdown, add a related issue or URL, create a sub-issue or post a comment or reply. Saving and posting affect the connected Linear account. Refresh before repeating a timed-out write.
- Clearing every label is a separate operation from editing other fields. Editing a nonempty label selection replaces the label set.

| Shortcut            | Action                   |
| ------------------- | ------------------------ |
| C                   | Create issue             |
| E                   | Edit open issue          |
| /                   | Search                   |
| F                   | Filter                   |
| Shift V             | Display                  |
| Cmd/Ctrl B          | Toggle board             |
| Cmd/Ctrl K          | Command menu             |
| J / K or arrow keys | Select a row             |
| S                   | Actions for selected row |
| Enter               | Open selection           |
| Esc                 | Close dialog or go back  |

Shortcuts work when focus is in the panel and Orca has not reserved the key.

## Coverage

The default Active view shows started and unstarted work from the current page of open issues. Lists load up to 80 records at a time. Load more follows Orca's cursor. Counts and grouping reflect loaded records. Custom views read a maximum of 300 records, scoped to the selected team. Activity, comments and descriptions are limited by Orca's issue response. Refresh manually after external changes.

This is an independent client with a subset of Linear's features. Favorites, display settings and new saved filters are local. Project and cycle support focuses on finding issues. Full project and cycle administration, inbox notifications, documents, initiatives, insights, automations, file uploads, rich text collaboration and workspace settings are outside this release.

## Development

Run `orca plugin types . --json`, `npm ci`, `npm run check`, `orca plugin test . --json` and `orca plugin check . --json`. Only relative runtime modules ship. The vendored Preact, HTM and Lucide assets include their respective licenses in `src/vendor`. Linear is a trademark of its owner. This project is not endorsed by Linear.
