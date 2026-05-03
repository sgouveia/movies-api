# Film Diary

## Overview

Film Diary is a single-page web application for tracking films you've watched and want to watch. It's inspired by Letterboxd — users can search for films via the OMDb API, rate them with half-star precision, write reviews, and maintain a separate watchlist for films they plan to see. All data is stored client-side in localStorage.

## Tech Stack

- **Vanilla HTML/CSS/JavaScript** — no framework, no build step
- **Tailwind CSS via CDN** (`<script src="https://cdn.tailwindcss.com">`) — utility-first styling, no local config
- **OMDb API** — RESTful movie database API (key: `21466d0f`, base URL: `https://www.omdbapi.com/?apikey=21466d0f`)
- **localStorage** — two separate keys:
  - `film-diary` — array of watched film entries (ratings, reviews, dates, cached OMDb data)
  - `film-watchlist` — array of watchlist entries (date added, cached OMDb data)

## File Structure

```
apis-class/
├── index.html   — App shell with 4 views (home, search, review, detail) + delete modal
├── style.css    — Custom styles (star ratings, tabs, bookmark badges, animations, film cards)
├── app.js       — All application logic (API calls, localStorage CRUD, view switching, event handlers)
└── AGENTS.md    — This file
```

## Architecture

### Views (single-page, shown/hidden via JS)

1. **Home View** (`#home-view`) — Two tabs: "Watched" (diary grid) and "Watchlist" (watchlist grid). Each has its own empty state.
2. **Search View** (`#search-view`) — OMDb search results with badges indicating if a film is already rated or in watchlist.
3. **Review View** (`#review-view`) — Rate (half-star 0.5–5), write review, pick date watched. Pre-fills if editing an existing diary entry.
4. **Detail View** (`#detail-view`) — Full OMDb details + context-aware panel:
   - Diary entry card (amber) if watched — with edit/delete
   - Watchlist card (blue) if in watchlist — with "Mark as Watched" / "Remove"
   - Action buttons if in neither — "Rate & Review" / "+ Watchlist"

### Key Data Structures

**Diary entry** (localStorage key: `film-diary`):
```json
{
  "imdbID": "tt0111161",
  "myRating": 4.5,
  "myReview": "Incredible storytelling...",
  "dateWatched": "2026-05-03",
  "omdbData": {
    "Title": "The Shawshank Redemption",
    "Year": "1994",
    "Poster": "https://...",
    "Rated": "R",
    "Runtime": "142 min"
  }
}
```

**Watchlist entry** (localStorage key: `film-watchlist`):
```json
{
  "imdbID": "tt0068646",
  "dateAdded": "2026-05-03",
  "omdbData": {
    "Title": "The Godfather",
    "Year": "1972",
    "Poster": "https://...",
    "Rated": "R",
    "Runtime": "175 min",
    "Type": "movie"
  }
}
```

### OMDb API Calls

- **Search**: `GET &s={query}` — returns list of films (title, year, imdbID, poster, type)
- **Details**: `GET &i={imdbID}&plot=full` — returns full film details (plot, ratings, director, actors, etc.)

Both are called with the API key prepended as `?apikey=21466d0f`.

### Important Behaviors

- Saving a review for a film that's in the watchlist automatically removes it from the watchlist
- The detail view fetches fresh OMDb data on every open but falls back to cached `omdbData` if the API fails
- Search auto-triggers after 3+ characters (500ms debounce) or on Enter
- The home view sorts diary by `dateWatched` (newest first) and watchlist by `dateAdded` (newest first)
- The `selectedFilm` global is set by both `loadFilmForReview()` and `showDetail()` so that the watchlist button in detail view always has the needed OMDb data

## Commands

No build or lint commands. Open `index.html` directly in a browser.

## Styling Conventions

- Dark theme with `bg-gray-950` background, `amber-400` for diary accents, `blue-400` for watchlist accents
- Film cards have hover lift animation (`.film-card`)
- View transitions use `.view-transition` fade-in animation
- Star rating uses `.star-rating .star` with `.active` / `.half-active` classes
- Tab buttons use `.tab-btn` with `.active` class toggling amber fill vs gray outline