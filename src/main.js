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
const clock = /** @type {HTMLTimeElement} */ (document.getElementById("clock"));
const title = /** @type {HTMLParagraphElement} */ (
  document.getElementById("wallpaper-title")
);
const attribution = /** @type {HTMLParagraphElement} */ (
  document.getElementById("wallpaper-attribution")
);
const status = /** @type {HTMLParagraphElement} */ (
  document.getElementById("status")
);

/**
 * @param {import('./lib/wallpaper.js').Wallpaper} wallpaper
 */
function applyWallpaper(wallpaper) {
  video.poster = wallpaper.posterUrl ?? "";
  video.src = wallpaper.videoUrl;
  title.textContent = wallpaper.title;
  attribution.textContent = `Source: ${wallpaper.source} · Refreshes daily`;
  status.textContent = "";
  status.classList.add("hidden");
}

function updateClock() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = now.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

async function init() {
  updateClock();
  window.setInterval(updateClock, 1000);

  video.addEventListener("error", () => {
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
    void video.play().catch(() => {
      status.textContent = "Click anywhere to play video";
      status.classList.remove("hidden");
    });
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
  () => {
    if (video.paused) {
      void video.play();
      status.classList.add("hidden");
    }
  },
  { once: true },
);

void init();
