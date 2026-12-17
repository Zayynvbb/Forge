# Forge

I made Forge for myself to track DSA, backend, and AI topics alongside daily tasks, practice, and habits in one place.

## Features

- Daily and weekly planners split into Morning, Afternoon, Evening, and Night, plus a dashboard with streaks, study hours, and goal bars.
- Roadmaps for DSA, Backend, and AI with concept notes, reference links, and notes on each topic that save as you type.
- A LeetCode list with difficulty and pattern tags, contest reminders, project checklists, and spaced revision after 1, 3, 7, and 21 days.
- A Pomodoro timer, a 14-day habit grid, calendar day notes, progress charts, achievements, and a few color themes (`Ink`, `Paper`, `Slate`).
- Quick search with `Ctrl/Cmd + K` or `/` to jump to topics, problems, projects, or pages.

## Running locally

No build tools or backend required. Run a local static server in the project folder (like VS Code Live Server or `python -m http.server 5500`) and open `index.html`.

## Saving data

Everything is saved in the browser through `localStorage`. It stays put between refreshes in that browser, and clearing browser site data or switching to another device or browser starts fresh.
