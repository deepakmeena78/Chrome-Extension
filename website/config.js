/**
 * Set VITE_CHROME_STORE_ID in `.env` after publishing to the Chrome Web Store.
 * Find the ID in your listing URL:
 * https://chromewebstore.google.com/detail/<name>/<EXTENSION_ID>
 */
const storeId = import.meta.env.VITE_CHROME_STORE_ID?.trim() ?? "";

export const siteConfig = {
  name: "Live Wallpaper New Tab",
  tagline: "Stunning nature live wallpapers on every new tab",
  description:
    "Replace your Chrome New Tab with free Full HD nature videos and smooth animated scenes. A fresh wallpaper is picked automatically every day.",
  version: "1.1.0",
  chromeWebStoreId: storeId,
};

/**
 * @returns {string | null}
 */
export function getChromeWebStoreUrl() {
  if (!siteConfig.chromeWebStoreId) {
    return null;
  }

  return `https://chromewebstore.google.com/detail/${siteConfig.chromeWebStoreId}`;
}
