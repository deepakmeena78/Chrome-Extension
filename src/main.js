import "./style.css";
import {
  ensureDailyWallpaper,
  getFallbackWallpaper,
  getLocalDayKey,
  cacheWallpaper,
} from "./lib/wallpaper.js";

const video = /** @type {HTMLVideoElement} */ (
  document.getElementById("wallpaper-video")
);
const gif = /** @type {HTMLImageElement} */ (
  document.getElementById("wallpaper-gif")
);
const clock = /** @type {HTMLTimeElement} */ (document.getElementById("clock"));
const date = /** @type {HTMLTimeElement} */ (document.getElementById("date"));
const greeting = /** @type {HTMLParagraphElement} */ (
  document.getElementById("greeting")
);
const title = /** @type {HTMLParagraphElement} */ (
  document.getElementById("wallpaper-title")
);
const attribution = /** @type {HTMLParagraphElement} */ (
  document.getElementById("wallpaper-attribution")
);
const status = /** @type {HTMLParagraphElement} */ (
  document.getElementById("status")
);
const searchInput = /** @type {HTMLInputElement} */ (
  document.getElementById("search-input")
);

/**
 * @returns {string}
 */
function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "Good morning";
  }
  if (hour < 18) {
    return "Good afternoon";
  }
  return "Good evening";
}

function updateClock() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  date.dateTime = now.toISOString().slice(0, 10);
  date.textContent = now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  greeting.textContent = getGreeting();
}

/**
 * @param {HTMLElement} element
 */
function revealWallpaper(element) {
  video.classList.remove("is-visible");
  gif.classList.remove("is-visible");

  window.requestAnimationFrame(() => {
    element.classList.add("is-visible");
  });
}

/**
 * @param {import('./lib/wallpaper.js').Wallpaper} wallpaper
 */
function applyWallpaper(wallpaper) {
  title.textContent = wallpaper.title;
  attribution.textContent = `Source: ${wallpaper.source} · New wallpaper every day`;

  if (wallpaper.mediaType === "gif" && wallpaper.gifUrl) {
    const isMp4Loop = wallpaper.gifUrl.endsWith(".mp4");

    video.classList.add("hidden");
    gif.classList.add("hidden");

    if (isMp4Loop) {
      video.classList.remove("hidden");
      video.poster = wallpaper.posterUrl ?? "";
      video.src = wallpaper.gifUrl;
      revealWallpaper(video);
      void video.play().catch(() => {
        status.textContent = "Click anywhere to play wallpaper";
        status.classList.remove("hidden");
      });
    } else {
      gif.classList.remove("hidden");
      gif.src = wallpaper.gifUrl;
      revealWallpaper(gif);
    }
  } else if (wallpaper.videoUrl) {
    gif.classList.add("hidden");
    video.classList.remove("hidden");
    video.poster = wallpaper.posterUrl ?? "";
    video.src = wallpaper.videoUrl;
    revealWallpaper(video);
    void video.play().catch(() => {
      status.textContent = "Click anywhere to play wallpaper";
      status.classList.remove("hidden");
    });
  }

  status.textContent = "";
  status.classList.add("hidden");
}

async function init() {
  updateClock();
  window.setInterval(updateClock, 1000);

  searchInput.focus();

  video.addEventListener("error", () => {
    const fallback = getFallbackWallpaper(getLocalDayKey());
    applyWallpaper(fallback);
    void cacheWallpaper(fallback);
  });

  gif.addEventListener("error", () => {
    const fallback = getFallbackWallpaper(getLocalDayKey());
    applyWallpaper(fallback);
    void cacheWallpaper(fallback);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.dailyWallpaper?.newValue) {
      return;
    }
    applyWallpaper(changes.dailyWallpaper.newValue);
  });

  try {
    const wallpaper = await ensureDailyWallpaper();
    applyWallpaper(wallpaper);
  } catch (error) {
    status.textContent =
      error instanceof Error
        ? `Could not load wallpaper: ${error.message}`
        : "Could not load wallpaper.";
    status.classList.remove("hidden");
  }
}

document.addEventListener(
  "click",
  (event) => {
    if (event.target === searchInput) {
      return;
    }

    if (video.paused && !video.classList.contains("hidden")) {
      void video.play();
      status.classList.add("hidden");
    }
  },
  { once: true },
);

void init();
