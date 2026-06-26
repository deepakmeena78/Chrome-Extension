import "./style.css";
import { getChromeWebStoreUrl } from "./config.js";

const installButtons = document.querySelectorAll("[data-install-button]");
const storeNote = document.querySelector("[data-store-note]");
const installDialog = /** @type {HTMLDialogElement} */ (
  document.getElementById("install-dialog")
);

const storeUrl = getChromeWebStoreUrl();

for (const button of installButtons) {
  if (storeUrl) {
    button.href = storeUrl;
    button.target = "_blank";
    button.rel = "noopener noreferrer";
    button.setAttribute("aria-label", "Add Live Wallpaper New Tab to Chrome");
  } else {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      installDialog.showModal();
    });
  }
}

if (storeNote) {
  if (storeUrl) {
    storeNote.hidden = false;
    storeNote.textContent =
      "You'll be taken to the Chrome Web Store to complete installation.";
  } else {
    storeNote.hidden = false;
    storeNote.textContent =
      "Not on the Chrome Web Store yet — click the button for manual install steps.";
  }
}
