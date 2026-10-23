"use strict";

// The report remains readable, with original-image links, without JavaScript.
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const records = [...document.querySelectorAll(".record-card")];
const galleryStatus = document.querySelector(".gallery-count");
const dialog = document.querySelector("#image-dialog");
const dialogImage = document.querySelector("#lightbox-image");
const dialogCaption = document.querySelector("#lightbox-caption");
const dialogCounter = document.querySelector("#lightbox-counter");
const originalLink = document.querySelector("#lightbox-original");
const previousButton = document.querySelector(".lightbox-prev");
const nextButton = document.querySelector(".lightbox-next");
let currentIndex = 0;
let activeImages = [];
let returnFocusTo = null;

function selectFilter(category) {
  let count = 0;
  records.forEach((record) => {
    const visible = category === "all" || record.dataset.category === category;
    record.hidden = !visible;
    if (visible) count += 1;
  });
  filterButtons.forEach((button) => {
    const active = button.dataset.filter === category;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  galleryStatus.textContent = `显示 ${count} 张记录`;
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => selectFilter(button.dataset.filter));
});
document.querySelectorAll("[data-tool-jump]").forEach((link) => {
  link.addEventListener("click", () => selectFilter(link.dataset.toolJump));
});

function renderImage(index) {
  currentIndex = (index + activeImages.length) % activeImages.length;
  const link = activeImages[currentIndex];
  dialogImage.src = link.href;
  dialogImage.alt = link.querySelector("img").alt;
  dialogCaption.textContent = link.dataset.caption;
  dialogCounter.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(activeImages.length).padStart(2, "0")}`;
  originalLink.href = link.href;
  previousButton.disabled = activeImages.length < 2;
  nextButton.disabled = activeImages.length < 2;
}

document.querySelectorAll("[data-lightbox]").forEach((link) => {
  link.addEventListener("click", (event) => {
    // Modifier-clicks and browsers without <dialog> retain normal image links.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof dialog.showModal !== "function") return;
    event.preventDefault();
    const sourceCard = link.closest(".record-card");
    if (sourceCard) {
      activeImages = records.filter((record) => !record.hidden).map((record) => record.querySelector("[data-lightbox]"));
      renderImage(activeImages.indexOf(link));
    } else {
      activeImages = records.map((record) => record.querySelector("[data-lightbox]"));
      renderImage(activeImages.findIndex((imageLink) => imageLink.href === link.href));
    }
    returnFocusTo = link;
    dialog.showModal();
    document.body.classList.add("modal-open");
    document.querySelector(".lightbox-close").focus();
  });
});

document.querySelector(".lightbox-close").addEventListener("click", () => dialog.close());
previousButton.addEventListener("click", () => renderImage(currentIndex - 1));
nextButton.addEventListener("click", () => renderImage(currentIndex + 1));
dialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    renderImage(currentIndex + (event.key === "ArrowRight" ? 1 : -1));
  }
});
dialog.addEventListener("close", () => {
  document.body.classList.remove("modal-open");
  if (returnFocusTo) returnFocusTo.focus({ preventScroll: true });
});

document.querySelector("#print-report").addEventListener("click", () => window.print());

// Mark the current chapter without adding browser-history entries.
if ("IntersectionObserver" in window) {
  const navigationLinks = [...document.querySelectorAll(".nav nav a")];
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navigationLinks.forEach((link) => {
        const active = link.hash === `#${entry.target.id}`;
        link.classList.toggle("is-current", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-15% 0px -65% 0px", threshold: 0 });
  document.querySelectorAll("#tools, #records, #practice, #reflection").forEach((section) => sectionObserver.observe(section));
}
