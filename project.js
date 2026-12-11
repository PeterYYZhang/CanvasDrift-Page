"use strict";

const cases = {
  fisherman: {
    label: "Fisherman",
    prompt: "Close-up portrait of an elderly fisherman with a weathered face and a white beard, wearing a knitted wool cap, a harbor with boats in the background, soft natural light, 85mm photograph.",
    details: ["Eye", "Beard edge"],
  },
  macaws: {
    label: "Macaws",
    prompt: "A pair of scarlet macaws perched on a branch in the Amazon rainforest, vibrant feathers, dense jungle.",
    details: ["Eye", "Wing feathers"],
  },
};
const methods = [
  ["ours", "CanvasDrift"],
  ["pixel", "1K + bicubic"],
  ["hiflow", "HiFlow"],
  ["imax", "I-Max"],
];
const caseButtons = Array.from(document.querySelectorAll("[data-case]"));
const comparison = document.querySelector("#comparison-results");
const detailButtons = [...document.querySelectorAll("[data-detail]")];
const detailPanel = document.querySelector("#comparison-detail");
const wipeRange = document.querySelector("#wipe-range");
let activeCase = "fisherman";

function showDetail(index) {
  const region = cases[activeCase].details[index];
  for (const button of detailButtons) {
    button.textContent = cases[activeCase].details[Number(button.dataset.detail)];
    button.setAttribute("aria-pressed", String(Number(button.dataset.detail) === index));
  }
  for (const [id, method, label] of [
    ["#wipe-base", "pixel", "1K + bicubic"],
    ["#wipe-ours", "ours", "CanvasDrift"],
  ]) {
    const image = document.querySelector(id);
    image.src = `assets/${activeCase}-${method}-detail-${index + 1}.webp`;
    image.alt = `${label} — ${region} crop`;
  }
}

function revealDetail() {
  const value = Number(wipeRange.value);
  detailPanel.style.setProperty("--cut", `${value}%`);
  wipeRange.setAttribute("aria-valuetext", `${value} percent CanvasDrift`);
  detailPanel.querySelector(".wipe-label-ours").hidden = value === 0;
  detailPanel.querySelector(".wipe-label-base").hidden = value === 100;
}

function imageLink(path, label, caption = "") {
  const link = document.createElement("a");
  link.href = path;
  const image = document.createElement("img");
  image.src = path;
  image.alt = label;
  image.loading = "lazy";
  link.append(image);
  if (caption) {
    const tag = document.createElement("span");
    tag.classList.add("crop-label");
    tag.textContent = caption;
    link.append(tag);
  }
  return link;
}

function showCase(id) {
  const selected = cases[id];
  activeCase = id;
  for (const button of caseButtons) {
    button.setAttribute("aria-pressed", String(id === button.dataset.case));
  }
  document.querySelector("#case-prompt").textContent = selected.prompt;
  const panels = methods.map(([key, title]) => {
    const card = document.createElement("article");
    card.classList.add("comparison-card");
    if (key === "ours") card.classList.add("ours");
    const heading = document.createElement("h3");
    heading.textContent = title;
    const prefix = `assets/${id}-${key}`;
    const scene = imageLink(`${prefix}-scene.webp`, `${selected.label} generated with ${title}`);
    const crops = document.createElement("div");
    crops.classList.add("crops");
    selected.details.forEach((region, index) => {
      crops.append(imageLink(`${prefix}-detail-${index + 1}.webp`, `${title} — ${region} crop`, region));
    });
    card.append(heading, scene, crops);
    return card;
  });
  comparison.replaceChildren(...panels);
  showDetail(0);
}

caseButtons.forEach((button) => button.addEventListener("click", () => showCase(button.dataset.case)));
detailButtons.forEach((button) => button.addEventListener("click", () => showDetail(Number(button.dataset.detail))));
wipeRange.addEventListener("input", revealDetail);
showCase("fisherman");
revealDetail();

const explainer = document.querySelector("#paper-explainer");
const explainerChapters = [...document.querySelectorAll(".video-chapters a")].map((link) => ({
  link,
  time: Number(link.hash.slice(3)),
}));
let pendingChapterTime = null;
explainer.addEventListener("loadedmetadata", () => {
  if (pendingChapterTime === null) return;
  explainer.currentTime = pendingChapterTime;
  pendingChapterTime = null;
});
for (const { link, time } of explainerChapters) {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !explainer.canPlayType("video/mp4")) return;
    event.preventDefault();
    if (explainer.readyState) explainer.currentTime = time;
    else pendingChapterTime = time;
    explainer.scrollIntoView({ block: "nearest" });
    explainer.play().catch(() => {});
  });
}
explainer.addEventListener("timeupdate", () => {
  const active = explainerChapters.findLast(({ time }) => time <= explainer.currentTime);
  for (const chapter of explainerChapters) {
    if (chapter === active) chapter.link.setAttribute("aria-current", "true");
    else chapter.link.removeAttribute("aria-current");
  }
});

const galleryCards = [...document.querySelectorAll(".gallery figure")];
const galleryFilters = [...document.querySelectorAll("[data-filter]")];
function filterGallery(filter) {
  let visible = 0;
  galleryCards.forEach((card) => {
    card.hidden = filter !== "all" && card.dataset.style !== filter;
    if (!card.hidden) visible += 1;
  });
  galleryFilters.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  });
  document.querySelector("#gallery-count").textContent = `${visible} images`;
}

galleryFilters.forEach((button) => button.addEventListener("click", () => filterGallery(button.dataset.filter)));
window.addEventListener("hashchange", () => {
  const item = document.getElementById(window.location.hash.slice(1));
  if (item?.matches(".gallery figure[hidden]")) {
    filterGallery("all");
    item.scrollIntoView();
  }
});

const hero = document.querySelector("#top");
const motion = document.querySelector("#hero-motion");
const motionToggle = document.querySelector("#hero-motion-toggle");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let heroVisible = false;
let motionChoice = null;

function syncMotion() {
  const automatic = !reducedMotion.matches && !navigator.connection?.saveData;
  const shouldPlay = heroVisible && !document.hidden && (motionChoice ?? automatic);
  if (!shouldPlay) {
    motion.pause();
    return;
  }
  if (!motion.hasAttribute("src")) motion.src = motion.dataset.src;
  motion.play().catch(() => { motionToggle.textContent = "Play background"; });
}

motionToggle.hidden = !motion.canPlayType("video/mp4");
motionToggle.addEventListener("click", () => {
  motionChoice = motion.paused;
  syncMotion();
});
motion.addEventListener("playing", () => {
  motion.classList.add("is-playing");
  motionToggle.textContent = "Pause background";
});
motion.addEventListener("pause", () => { motionToggle.textContent = "Play background"; });
motion.addEventListener("error", () => {
  motion.classList.remove("is-playing");
  motionToggle.hidden = true;
});
reducedMotion.addEventListener("change", syncMotion);
document.addEventListener("visibilitychange", syncMotion);

const chapterLinks = [...document.querySelectorAll(".topbar nav a")];
const chapterSections = chapterLinks.map((link) => document.getElementById(link.hash.slice(1)));
if ("IntersectionObserver" in window) {
  const motionObserver = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncMotion();
  }, { threshold: 0.12 });
  motionObserver.observe(hero);
  const visibleChapters = new Set();
  const chapterObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleChapters.add(entry.target);
      else visibleChapters.delete(entry.target);
    }
    const current = chapterSections.findLastIndex((section) => visibleChapters.has(section));
    chapterLinks.forEach((link, index) => {
      if (index === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-20% 0px -64% 0px" });
  chapterSections.forEach((section) => chapterObserver.observe(section));
} else {
  heroVisible = true;
  syncMotion();
}

const viewer = document.querySelector("#viewer");
const viewerImage = document.querySelector("#viewer-image");
for (const link of document.querySelectorAll(".inspect")) {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof viewer.showModal !== "function") return;
    const sample = examples[link.dataset.example];
    if (!sample) return;
    event.preventDefault();
    document.querySelector("#viewer-title").textContent = sample.title;
    document.querySelector("#viewer-meta").textContent = `${sample.model} · ${sample.width} × ${sample.height} · Seed ${sample.seed}`;
    document.querySelector("#viewer-prompt").textContent = sample.prompt;
    document.querySelector("#viewer-original").href = link.href;
    viewerImage.alt = link.querySelector("img").alt;
    viewerImage.src = link.href;
    viewer.showModal();
  });
}

document.querySelector("#close-viewer").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => {
  if (event.target !== viewer) return;
  const bounds = viewer.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
});
viewer.addEventListener("close", () => viewerImage.removeAttribute("src"));

const copy = document.querySelector("#copy-command");
const status = document.querySelector("#copy-status");
copy.addEventListener("click", async () => {
  const code = document.querySelector("#run-command");
  try {
    await navigator.clipboard.writeText(code.textContent);
    copy.textContent = "Copied";
    status.textContent = "Commands copied to the clipboard.";
    window.setTimeout(() => { copy.textContent = "Copy commands"; }, 2000);
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(code);
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = "Commands selected. Use your browser’s copy shortcut.";
  }
});
