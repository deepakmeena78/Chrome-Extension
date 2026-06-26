import { NATURE_PLAYLIST } from "./nature-playlist.js";

const STORAGE_KEY = "dailyWallpaper";

const NATURE_SEARCH_QUERIES = [
  "forest",
  "ocean",
  "waterfall",
  "mountains",
  "sunset",
  "meadow",
  "rain",
  "snow",
  "aurora",
  "river",
  "desert",
  "jungle",
];

const PEXELS_API_KEY = import.meta.env.VITE_PEXELS_API_KEY?.trim() ?? "";

/**
 * @typedef {import('./nature-playlist.js').NatureWallpaper & { date?: string }} Wallpaper
 */

/** @type {Wallpaper[]} */
export const FALLBACK_WALLPAPERS = NATURE_PLAYLIST.slice(0, 3);

/**
 * @returns {string}
 */
export function getLocalDayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * @param {string} dayKey
 * @returns {number}
 */
function hashDayKey(dayKey) {
  let hash = 0;
  for (const char of dayKey) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash;
}

/**
 * @param {string} dayKey
 * @returns {Wallpaper}
 */
export function getPlaylistWallpaper(dayKey) {
  const seed = hashDayKey(dayKey);
  const wallpaper = NATURE_PLAYLIST[seed % NATURE_PLAYLIST.length];
  return { ...wallpaper, date: dayKey };
}

/**
 * @param {string} dayKey
 * @returns {Wallpaper}
 */
export function getFallbackWallpaper(dayKey) {
  const seed = hashDayKey(dayKey);
  const wallpaper = FALLBACK_WALLPAPERS[seed % FALLBACK_WALLPAPERS.length];
  return { ...wallpaper, date: dayKey };
}

/**
 * @param {Record<string, unknown>[]} videoFiles
 * @returns {string | undefined}
 */
function pickHdVideoUrl(videoFiles) {
  const landscapeHd = videoFiles
    .filter(
      (file) =>
        file.file_type === "video/mp4" &&
        typeof file.width === "number" &&
        typeof file.height === "number" &&
        file.width >= file.height &&
        file.width >= 1280,
    )
    .sort((a, b) => Number(b.width) - Number(a.width));

  const best = landscapeHd[0];
  return typeof best?.link === "string" ? best.link : undefined;
}

/**
 * @param {string} dayKey
 * @returns {Promise<Wallpaper | null>}
 */
async function fetchPexelsWallpaper(dayKey) {
  if (!PEXELS_API_KEY) {
    return null;
  }

  const seed = hashDayKey(dayKey);
  const query = NATURE_SEARCH_QUERIES[seed % NATURE_SEARCH_QUERIES.length];
  const page = (seed % 8) + 1;

  const searchUrl = new URL("https://api.pexels.com/v1/videos/search");
  searchUrl.searchParams.set("query", query);
  searchUrl.searchParams.set("orientation", "landscape");
  searchUrl.searchParams.set("size", "large");
  searchUrl.searchParams.set("per_page", "15");
  searchUrl.searchParams.set("page", String(page));

  const response = await fetch(searchUrl, {
    headers: { Authorization: PEXELS_API_KEY },
  });

  if (!response.ok) {
    throw new Error(`Pexels search failed (${response.status})`);
  }

  const data = await response.json();
  const videos = data.videos ?? [];
  if (!videos.length) {
    throw new Error("Pexels search returned no videos");
  }

  const video = videos[seed % videos.length];
  const videoUrl = pickHdVideoUrl(video.video_files ?? []);
  if (!videoUrl) {
    throw new Error("No Full HD landscape video found");
  }

  const posterUrl =
    video.video_pictures?.[0]?.picture ??
    video.image ??
    getPlaylistWallpaper(dayKey).posterUrl;

  return {
    mediaType: "video",
    videoUrl,
    posterUrl,
    title: video.user?.name ? `${query} · ${video.user.name}` : query,
    source: "Pexels",
    date: dayKey,
  };
}

/**
 * @param {string} dayKey
 * @returns {Promise<Wallpaper>}
 */
export async function resolveDailyWallpaper(dayKey = getLocalDayKey()) {
  try {
    const fromApi = await fetchPexelsWallpaper(dayKey);
    if (fromApi) {
      return fromApi;
    }
  } catch {
    // Fall back to the curated playlist when the API is unavailable.
  }

  return getPlaylistWallpaper(dayKey);
}

/**
 * @returns {Promise<Wallpaper | null>}
 */
export async function getCachedWallpaper() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const cached = result[STORAGE_KEY];
  if (!cached || typeof cached !== "object") {
    return null;
  }
  return /** @type {Wallpaper} */ (cached);
}

/**
 * @param {Wallpaper} wallpaper
 * @returns {Promise<void>}
 */
export async function cacheWallpaper(wallpaper) {
  await chrome.storage.local.set({ [STORAGE_KEY]: wallpaper });
}

/**
 * @param {string} [dayKey]
 * @returns {Promise<Wallpaper>}
 */
export async function ensureDailyWallpaper(dayKey = getLocalDayKey()) {
  const cached = await getCachedWallpaper();
  const hasMedia =
    cached?.mediaType === "gif" ? Boolean(cached.gifUrl) : Boolean(cached.videoUrl);

  if (cached?.date === dayKey && hasMedia) {
    return cached;
  }

  const wallpaper = await resolveDailyWallpaper(dayKey);
  await cacheWallpaper(wallpaper);
  return wallpaper;
}
