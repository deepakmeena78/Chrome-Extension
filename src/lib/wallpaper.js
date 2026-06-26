const STORAGE_KEY = "dailyWallpaper";

const SEARCH_TOPICS = [
  "earth",
  "aurora",
  "nebula",
  "galaxy",
  "sun",
  "moon",
  "iss",
  "mars",
  "jupiter",
  "saturn",
  "comet",
  "eclipse",
];

/** @type {Wallpaper[]} */
export const FALLBACK_WALLPAPERS = [
  {
    videoUrl:
      "https://images-assets.nasa.gov/video/GSFC_20140421_EarthOrbit_m11525/GSFC_20140421_EarthOrbit_m11525~medium.mp4",
    posterUrl:
      "https://images-assets.nasa.gov/video/GSFC_20140421_EarthOrbit_m11525/GSFC_20140421_EarthOrbit_m11525~large.jpg",
    title: "Earth from Orbit 2013",
    source: "NASA",
  },
  {
    videoUrl:
      "https://images-assets.nasa.gov/video/Seeing%20Earth%20as%20Only%20NASA%20Can/Seeing%20Earth%20as%20Only%20NASA%20Can~medium.mp4",
    posterUrl:
      "https://images-assets.nasa.gov/video/Seeing%20Earth%20as%20Only%20NASA%20Can/Seeing%20Earth%20as%20Only%20NASA%20Can~large.jpg",
    title: "Seeing Earth as Only NASA Can",
    source: "NASA",
  },
  {
    videoUrl:
      "https://images-assets.nasa.gov/video/GSFC_20180314_Aurora_m12865_Steve/GSFC_20180314_Aurora_m12865_Steve~medium.mp4",
    posterUrl:
      "https://images-assets.nasa.gov/video/GSFC_20180314_Aurora_m12865_Steve/GSFC_20180314_Aurora_m12865_Steve~large.jpg",
    title: "Aurora and STEVE from Space",
    source: "NASA",
  },
];

/**
 * @typedef {Object} Wallpaper
 * @property {string} videoUrl
 * @property {string} [posterUrl]
 * @property {string} title
 * @property {string} source
 * @property {string} [date]
 */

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
 * @param {string} url
 * @returns {string}
 */
function toHttps(url) {
  return url.replace(/^http:\/\//i, "https://");
}

/**
 * @param {string[]} collectionUrls
 * @returns {string | undefined}
 */
function pickVideoUrl(collectionUrls) {
  const preferred = ["~medium.mp4", "~mobile.mp4", "~preview.mp4", ".mp4"];
  for (const suffix of preferred) {
    const match = collectionUrls.find((url) => url.includes(suffix));
    if (match) {
      return toHttps(match);
    }
  }
  return undefined;
}

/**
 * @param {string} dayKey
 * @returns {Promise<Wallpaper>}
 */
export async function fetchNasaWallpaper(dayKey) {
  const seed = hashDayKey(dayKey);
  const topic = SEARCH_TOPICS[seed % SEARCH_TOPICS.length];
  const page = (seed % 12) + 1;

  const searchUrl = new URL("https://images-api.nasa.gov/search");
  searchUrl.searchParams.set("q", topic);
  searchUrl.searchParams.set("media_type", "video");
  searchUrl.searchParams.set("page", String(page));

  const searchResponse = await fetch(searchUrl);
  if (!searchResponse.ok) {
    throw new Error(`NASA search failed (${searchResponse.status})`);
  }

  const searchData = await searchResponse.json();
  const items = searchData.collection?.items ?? [];
  if (!items.length) {
    throw new Error("NASA search returned no videos");
  }

  const item = items[seed % items.length];
  const metadata = item.data?.[0];
  const collectionResponse = await fetch(item.href);
  if (!collectionResponse.ok) {
    throw new Error(`NASA collection failed (${collectionResponse.status})`);
  }

  const collectionUrls = await collectionResponse.json();
  const videoUrl = pickVideoUrl(collectionUrls);
  if (!videoUrl) {
    throw new Error("No playable MP4 found in NASA collection");
  }

  const posterUrl = item.links?.find((link) => link.rel === "preview")?.href;

  return {
    videoUrl,
    posterUrl: posterUrl ? toHttps(posterUrl) : undefined,
    title: metadata?.title ?? "NASA Video",
    source: "NASA Image and Video Library",
    date: dayKey,
  };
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
 * @param {string} dayKey
 * @returns {Promise<Wallpaper>}
 */
export async function resolveDailyWallpaper(dayKey = getLocalDayKey()) {
  try {
    return await fetchNasaWallpaper(dayKey);
  } catch {
    return getFallbackWallpaper(dayKey);
  }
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
  if (cached?.date === dayKey && cached.videoUrl) {
    return cached;
  }

  const wallpaper = await resolveDailyWallpaper(dayKey);
  await cacheWallpaper(wallpaper);
  return wallpaper;
}
