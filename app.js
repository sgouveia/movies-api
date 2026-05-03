const OMDB_KEY = "21466d0f";
const OMDB_BASE = `https://www.omdbapi.com/?apikey=${OMDB_KEY}`;
const DIARY_KEY = "film-diary";
const WATCHLIST_KEY = "film-watchlist";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const views = ["home-view", "search-view", "review-view", "detail-view"];

let currentRating = 0;
let selectedFilm = null;
let editingEntry = null;
let deleteTargetId = null;
let deleteTargetList = null;
let currentDetailId = null;
let currentTab = "diary";

function getDiary() {
  try {
    return JSON.parse(localStorage.getItem(DIARY_KEY)) || [];
  } catch {
    return [];
  }
}

function saveDiary(diary) {
  localStorage.setItem(DIARY_KEY, JSON.stringify(diary));
}

function getWatchlist() {
  try {
    return JSON.parse(localStorage.getItem(WATCHLIST_KEY)) || [];
  } catch {
    return [];
  }
}

function saveWatchlist(watchlist) {
  localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
}

function showView(id) {
  views.forEach((v) => {
    const el = $(`#${v}`);
    el.classList.add("hidden");
    el.classList.remove("view-transition");
  });
  const el = $(`#${id}`);
  el.classList.remove("hidden");
  el.classList.add("view-transition");
}

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  let s = "\u2605".repeat(full);
  if (half) s += "\u00BD";
  return s;
}

function switchTab(tab) {
  currentTab = tab;
  $(`#tab-diary`).classList.toggle("active", tab === "diary");
  $(`#tab-watchlist`).classList.toggle("active", tab === "watchlist");
  $(`#diary-section`).classList.toggle("hidden", tab !== "diary");
  $(`#watchlist-section`).classList.toggle("hidden", tab !== "watchlist");
}

function renderHome() {
  renderDiary();
  renderWatchlist();
}

function renderDiary() {
  const diary = getDiary();
  const grid = $("#films-grid");
  const empty = $("#empty-diary");

  if (diary.length === 0) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    empty.classList.add("flex");
    return;
  }

  empty.classList.add("hidden");
  empty.classList.remove("flex");

  diary.sort((a, b) => new Date(b.dateWatched) - new Date(a.dateWatched));

  grid.innerHTML = diary
    .map((entry) => {
      const poster =
        entry.omdbData.Poster && entry.omdbData.Poster !== "N/A"
          ? entry.omdbData.Poster
          : "https://via.placeholder.com/300x450/1f2937/6b7280?text=No+Poster";
      const year = entry.omdbData.Year || "";
      return `
      <div class="film-card rounded-lg overflow-hidden bg-gray-900 border border-gray-800 cursor-pointer" data-id="${entry.imdbID}">
        <img src="${poster}" alt="${entry.omdbData.Title}" class="w-full" loading="lazy" />
        <div class="p-3">
          <h3 class="font-semibold text-sm truncate">${entry.omdbData.Title}</h3>
          <p class="text-xs text-gray-500">${year}</p>
          <div class="mini-stars mt-1">${renderStars(entry.myRating)}</div>
        </div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll(".film-card").forEach((card) => {
    card.addEventListener("click", () => {
      showDetail(card.dataset.id);
    });
  });
}

function renderWatchlist() {
  const watchlist = getWatchlist();
  const grid = $("#watchlist-grid");
  const empty = $("#empty-watchlist");

  if (watchlist.length === 0) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    empty.classList.add("flex");
    return;
  }

  empty.classList.add("hidden");
  empty.classList.remove("flex");

  watchlist.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));

  grid.innerHTML = watchlist
    .map((entry) => {
      const poster =
        entry.omdbData.Poster && entry.omdbData.Poster !== "N/A"
          ? entry.omdbData.Poster
          : "https://via.placeholder.com/300x450/1f2937/6b7280?text=No+Poster";
      const year = entry.omdbData.Year || "";
      return `
      <div class="film-card rounded-lg overflow-hidden bg-gray-900 border border-gray-800 cursor-pointer" data-id="${entry.imdbID}">
        <img src="${poster}" alt="${entry.omdbData.Title}" class="w-full" loading="lazy" />
        <div class="p-3">
          <h3 class="font-semibold text-sm truncate">${entry.omdbData.Title}</h3>
          <p class="text-xs text-gray-500">${year}</p>
          <div class="flex items-center gap-1 mt-1">
            <svg class="w-3 h-3 text-blue-400" fill="currentColor" viewBox="0 0 20 20"><path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z"/></svg>
            <span class="text-xs text-blue-400">Watchlist</span>
          </div>
        </div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll(".film-card").forEach((card) => {
    card.addEventListener("click", () => {
      showDetail(card.dataset.id);
    });
  });
}

async function searchFilms(query) {
  if (!query.trim()) return;
  showView("search-view");
  $("#search-loading").classList.remove("hidden");
  $("#search-results").innerHTML = "";
  $("#search-no-results").classList.add("hidden");
  $("#search-error").classList.add("hidden");
  $("#search-heading").textContent = `Results for "${query}"`;

  try {
    const res = await fetch(`${OMDB_BASE}&s=${encodeURIComponent(query)}`);
    const data = await res.json();

    $("#search-loading").classList.add("hidden");

    if (data.Response === "False") {
      $("#search-no-results").classList.remove("hidden");
      return;
    }

    const films = data.Search;
    const diary = getDiary();
    const watchlist = getWatchlist();
    const container = $("#search-results");

    container.innerHTML = films
      .map((f) => {
        const poster =
          f.Poster && f.Poster !== "N/A"
            ? f.Poster
            : "https://via.placeholder.com/300x450/1f2937/6b7280?text=No+Poster";
        const inDiary = diary.find((d) => d.imdbID === f.imdbID);
        const inWatchlist = watchlist.find((w) => w.imdbID === f.imdbID);
        let badge = "";
        let bmClass = "bookmark-btn";
        if (inDiary) {
          badge = `<span class="absolute top-2 left-2 bg-amber-400 text-gray-950 text-xs font-bold px-2 py-0.5 rounded-full z-10">Rated</span>`;
          bmClass += " in-diary";
        } else if (inWatchlist) {
          badge = `<span class="absolute top-2 left-2 bg-blue-400 text-gray-950 text-xs font-bold px-2 py-0.5 rounded-full z-10">Watchlist</span>`;
          bmClass += " in-watchlist";
        }
        return `
        <div class="film-card rounded-lg overflow-hidden bg-gray-900 border border-gray-800 cursor-pointer relative" data-id="${f.imdbID}">
          ${badge}
          <img src="${poster}" alt="${f.Title}" class="w-full" loading="lazy" />
          <div class="p-3">
            <h3 class="font-semibold text-sm truncate">${f.Title}</h3>
            <p class="text-xs text-gray-500">${f.Year} &middot; ${f.Type}</p>
          </div>
        </div>`;
      })
      .join("");

    container.querySelectorAll(".film-card").forEach((card) => {
      card.addEventListener("click", () => {
        loadFilmForReview(card.dataset.id);
      });
    });
  } catch (err) {
    $("#search-loading").classList.add("hidden");
    $("#search-error").classList.remove("hidden");
  }
}

async function loadFilmForReview(imdbID) {
  editingEntry = null;
  currentRating = 0;

  try {
    const res = await fetch(`${OMDB_BASE}&i=${imdbID}&plot=full`);
    const data = await res.json();

    if (data.Response === "False") return;

    selectedFilm = data;

    const existing = getDiary().find((d) => d.imdbID === imdbID);
    if (existing) {
      editingEntry = existing;
      currentRating = existing.myRating;
    }

    const poster =
      data.Poster && data.Poster !== "N/A"
        ? data.Poster
        : "https://via.placeholder.com/300x450/1f2937/6b7280?text=No+Poster";
    $("#review-poster").src = poster;
    $("#review-poster").alt = data.Title;
    $("#review-title").textContent = data.Title;
    $("#review-meta").textContent = [data.Year, data.Rated, data.Runtime].filter(Boolean).join(" \u00B7 ");
    $("#review-plot").textContent = data.Plot || "No plot available.";
    $("#review-text").value = existing ? existing.myReview : "";
    $("#review-date").value = existing ? existing.dateWatched : new Date().toISOString().split("T")[0];

    updateStarDisplay();
    showView("review-view");
  } catch (err) {
    console.error("Failed to load film", err);
  }
}

function updateStarDisplay() {
  $$(".star-rating .star").forEach((star) => {
    const val = parseFloat(star.dataset.value);
    star.classList.toggle("active", val <= currentRating);
    star.classList.toggle("half-active", val > currentRating && val <= currentRating + 0.5);
  });
  $("#rating-display").textContent = currentRating > 0 ? currentRating.toFixed(1) : "";
}

function saveReview() {
  if (currentRating === 0) {
    alert("Please give a rating!");
    return;
  }

  const review = $("#review-text").value;
  const date = $("#review-date").value || new Date().toISOString().split("T")[0];

  const entry = {
    imdbID: selectedFilm.imdbID,
    myRating: currentRating,
    myReview: review,
    dateWatched: date,
    omdbData: {
      Title: selectedFilm.Title,
      Year: selectedFilm.Year,
      Poster: selectedFilm.Poster,
      Rated: selectedFilm.Rated,
      Runtime: selectedFilm.Runtime,
    },
  };

  const diary = getDiary();
  const idx = diary.findIndex((d) => d.imdbID === entry.imdbID);
  if (idx >= 0) {
    diary[idx] = entry;
  } else {
    diary.push(entry);
  }
  saveDiary(diary);

  const watchlist = getWatchlist();
  const wlIdx = watchlist.findIndex((w) => w.imdbID === entry.imdbID);
  if (wlIdx >= 0) {
    watchlist.splice(wlIdx, 1);
    saveWatchlist(watchlist);
  }

  renderHome();
  switchTab("diary");
  showView("home-view");
  $("#search-input").value = "";
}

function addToWatchlist(imdbID, omdbData) {
  const watchlist = getWatchlist();
  if (watchlist.find((w) => w.imdbID === imdbID)) return;

  watchlist.push({
    imdbID,
    dateAdded: new Date().toISOString().split("T")[0],
    omdbData: {
      Title: omdbData.Title,
      Year: omdbData.Year,
      Poster: omdbData.Poster,
      Rated: omdbData.Rated,
      Runtime: omdbData.Runtime,
      Type: omdbData.Type,
    },
  });
  saveWatchlist(watchlist);
}

async function showDetail(imdbID) {
  currentDetailId = imdbID;

  const diaryEntry = getDiary().find((d) => d.imdbID === imdbID);
  const watchlistEntry = getWatchlist().find((w) => w.imdbID === imdbID);

  let data;
  try {
    const res = await fetch(`${OMDB_BASE}&i=${imdbID}&plot=full`);
    data = await res.json();
    if (data.Response !== "False") {
      selectedFilm = data;
    }
  } catch {
    data = null;
  }

  if (!data || data.Response === "False") {
    data = diaryEntry ? diaryEntry.omdbData : watchlistEntry ? watchlistEntry.omdbData : null;
  }

  if (!data) return;
  if (!selectedFilm) selectedFilm = data;

  const poster =
    data.Poster && data.Poster !== "N/A"
      ? data.Poster
      : "https://via.placeholder.com/300x450/1f2937/6b7280?text=No+Poster";
  $("#detail-poster").src = poster;
  $("#detail-poster").alt = data.Title;
  $("#detail-title").textContent = data.Title;
  $("#detail-meta").textContent = [data.Year, data.Rated, data.Runtime, data.Type].filter(Boolean).join(" \u00B7 ");

  const ratingsContainer = $("#detail-ratings");
  ratingsContainer.innerHTML = "";
  if (data.Ratings && data.Ratings.length > 0) {
    data.Ratings.forEach((r) => {
      const badge = document.createElement("span");
      badge.className = "inline-block bg-gray-800 border border-gray-700 rounded-full px-3 py-1 text-xs";
      badge.textContent = `${r.Source}: ${r.Value}`;
      ratingsContainer.appendChild(badge);
    });
  }

  $("#detail-diary-section").classList.add("hidden");
  $("#detail-watchlist-section").classList.add("hidden");
  $("#detail-add-section").classList.add("hidden");

  const freshDiaryEntry = getDiary().find((d) => d.imdbID === imdbID);
  const freshWatchlistEntry = getWatchlist().find((w) => w.imdbID === imdbID);

  if (freshDiaryEntry) {
    $("#detail-diary-section").classList.remove("hidden");
    $("#detail-my-rating").textContent = renderStars(freshDiaryEntry.myRating) + " " + freshDiaryEntry.myRating.toFixed(1);
    $("#detail-my-review").textContent = freshDiaryEntry.myReview || "No review written.";
    $("#detail-my-date").textContent = freshDiaryEntry.dateWatched ? `Watched on ${freshDiaryEntry.dateWatched}` : "";
  } else if (freshWatchlistEntry) {
    $("#detail-watchlist-section").classList.remove("hidden");
    $("#detail-watchlist-date").textContent = freshWatchlistEntry.dateAdded ? `Added on ${freshWatchlistEntry.dateAdded}` : "";
  } else {
    $("#detail-add-section").classList.remove("hidden");
  }

  $("#detail-plot").textContent = data.Plot || "No plot available.";

  const infoContainer = $("#detail-info");
  infoContainer.innerHTML = "";
  const fields = ["Director", "Writer", "Actors", "Genre", "Language", "Country", "Awards", "BoxOffice", "Production"];
  fields.forEach((key) => {
    if (data[key] && data[key] !== "N/A") {
      infoContainer.innerHTML += `
        <div>
          <span class="text-gray-500">${key}</span>
          <p class="text-gray-200">${data[key]}</p>
        </div>`;
    }
  });

  showView("detail-view");
}

function confirmDelete(imdbID, list) {
  deleteTargetId = imdbID;
  deleteTargetList = list;
  const modal = $("#delete-modal");

  if (list === "watchlist") {
    $("#delete-modal-title").textContent = "Remove from watchlist?";
    $("#delete-modal-desc").textContent = "This will remove this film from your watchlist.";
  } else {
    $("#delete-modal-title").textContent = "Remove from diary?";
    $("#delete-modal-desc").textContent = "This will delete your rating and review for this film.";
  }

  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeModal() {
  const modal = $("#delete-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  deleteTargetId = null;
  deleteTargetList = null;
}

function deleteEntry() {
  if (!deleteTargetId) return;

  if (deleteTargetList === "watchlist") {
    let watchlist = getWatchlist();
    watchlist = watchlist.filter((w) => w.imdbID !== deleteTargetId);
    saveWatchlist(watchlist);
  } else {
    let diary = getDiary();
    diary = diary.filter((d) => d.imdbID !== deleteTargetId);
    saveDiary(diary);
  }

  closeModal();
  renderHome();
  showView("home-view");
}

function initEventListeners() {
  const searchInput = $("#search-input");
  let searchTimeout;

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      clearTimeout(searchTimeout);
      searchFilms(searchInput.value);
    }
  });

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      if (searchInput.value.trim().length >= 3) {
        searchFilms(searchInput.value);
      }
    }, 500);
  });

  $("#add-btn").addEventListener("click", () => {
    searchInput.focus();
  });

  $("#logo").addEventListener("click", () => {
    searchInput.value = "";
    switchTab("diary");
    renderHome();
    showView("home-view");
  });

  $("#tab-diary").addEventListener("click", () => {
    switchTab("diary");
  });

  $("#tab-watchlist").addEventListener("click", () => {
    switchTab("watchlist");
  });

  $("#search-back").addEventListener("click", () => {
    searchInput.value = "";
    renderHome();
    showView("home-view");
  });

  $("#review-back").addEventListener("click", () => {
    showView("search-view");
  });

  $$(".star-rating .star").forEach((star) => {
    star.addEventListener("click", () => {
      currentRating = parseFloat(star.dataset.value);
      updateStarDisplay();
    });
  });

  $("#save-review-btn").addEventListener("click", saveReview);

  $("#detail-back").addEventListener("click", () => {
    renderHome();
    showView("home-view");
  });

  $("#edit-review-btn").addEventListener("click", () => {
    if (currentDetailId) {
      loadFilmForReview(currentDetailId);
    }
  });

  $("#delete-review-btn").addEventListener("click", () => {
    if (currentDetailId) {
      confirmDelete(currentDetailId, "diary");
    }
  });

  $("#remove-watchlist-btn").addEventListener("click", () => {
    if (currentDetailId) {
      confirmDelete(currentDetailId, "watchlist");
    }
  });

  $("#mark-watched-btn").addEventListener("click", () => {
    if (currentDetailId) {
      loadFilmForReview(currentDetailId);
    }
  });

  $("#detail-add-diary-btn").addEventListener("click", () => {
    if (currentDetailId) {
      loadFilmForReview(currentDetailId);
    }
  });

  $("#detail-add-watchlist-btn").addEventListener("click", async () => {
    if (!currentDetailId) return;
    addToWatchlist(currentDetailId, selectedFilm);
    renderHome();
    showDetail(currentDetailId);
  });

  $("#delete-confirm").addEventListener("click", deleteEntry);
  $("#delete-cancel").addEventListener("click", closeModal);
}

document.addEventListener("DOMContentLoaded", () => {
  initEventListeners();
  renderHome();
});