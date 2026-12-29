"use strict";

const root = document.documentElement;
const languageButton = document.querySelector("#language");
const themeButton = document.querySelector("#theme");
const translations = document.querySelectorAll("[data-vi]");
const form = document.querySelector("#contact-form");
const message = form.elements.message;
const hint = form.querySelector(".hint");
const email = document.querySelector("#email");
const copyButton = document.querySelector("#copy");
const visits = document.querySelector("#visits");
const visitCount = document.querySelector("#visit-count");
let totalVisits;

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Preferences still apply to this tab when storage is unavailable.
  }
}

function localize(vi, en) {
  return root.lang === "vi" ? vi : en;
}

function updateThemeLabel() {
  themeButton.ariaLabel = root.dataset.theme === "dark"
    ? localize("Chuyển sang chế độ sáng", "Switch to light mode")
    : localize("Chuyển sang chế độ tối", "Switch to dark mode");
}

function setLanguage(lang) {
  root.lang = lang;
  translations.forEach((node) => {
    if (node.textContent !== node.dataset[lang]) node.textContent = node.dataset[lang];
  });
  languageButton.title = localize("Switch to English", "Chuyển sang tiếng Việt");
  languageButton.ariaLabel = localize("EN – ", "VI – ") + languageButton.title;
  updateThemeLabel();
  validateMessage();
  showVisits();
}

translations.forEach((node) => {
  node.dataset.en = node.textContent;
});
let initialLang = "en";
try {
  if (localStorage.getItem("bhl_portfolio_lang") === "vi") initialLang = "vi";
} catch {}
setLanguage(initialLang);

languageButton.addEventListener("click", () => {
  setLanguage(root.lang === "vi" ? "en" : "vi");
  savePreference("bhl_portfolio_lang", root.lang);
});

// The regular Vietnamese font loads only once the page shows Vietnamese text. Fetch it early,
// or the first switch shows the text in another font for a moment.
window.addEventListener("load", () => document.fonts.load('1em "Be Vietnam Pro"', "ữ"));

themeButton.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  updateThemeLabel();
  savePreference("bhl_portfolio_theme", root.dataset.theme);
  window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: root.dataset.theme } }));
});

function showVisits() {
  if (totalVisits === undefined) return;
  visitCount.textContent = totalVisits.toLocaleString(root.lang);
  visits.hidden = false;
}

async function loadVisits() {
  if (location.hostname !== "huuluan.cv" || !visits.dataset.endpoint) return;
  const key = "bhl_portfolio_visited";
  let method = "GET";
  try {
    // Reserve the visit before sending so a quick reload cannot send a second POST.
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      method = "POST";
    }
  } catch {
    // Read only when the browser blocks tab storage.
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(visits.dataset.endpoint, {
      method,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: method === "POST",
      signal: controller.signal,
    });
    if (!response.ok) return;
    const { total } = await response.json();
    if (!Number.isSafeInteger(total) || total < 0) return;
    totalVisits = total;
    showVisits();
  } catch {
    // Keep the footer usable if the counter is offline.
  } finally {
    clearTimeout(timer);
  }
}

if (document.prerendering) {
  document.addEventListener("prerenderingchange", loadVisits, { once: true });
} else {
  loadVisits();
}

// One navigation list serves both layouts.
const menu = document.querySelector("nav");
const menuButton = document.querySelector("#menu-toggle");
const header = document.querySelector("header");

function setMenu(open) {
  menu.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
}

menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (!menuButton.contains(event.target)) setMenu(false);
});
document.addEventListener("focusin", (event) => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.classList.contains("open")) {
    setMenu(false);
    menuButton.focus();
  }
});
matchMedia("(max-width: 740px)").addEventListener("change", (event) => {
  if (!event.matches) setMenu(false);
});

const links = [...menu.querySelectorAll("a")];
const sections = links.map((link) => document.querySelector(link.hash));
let active = 0;

function updateNavigation() {
  header.classList.toggle("scrolled", scrollY > 24);
  const atEnd = Math.ceil(scrollY + innerHeight) >= root.scrollHeight;
  const marker = header.offsetHeight + innerHeight * 0.2;
  let current = 0;
  sections.forEach((section, index) => {
    if (atEnd || section.getBoundingClientRect().top <= marker) current = index;
  });
  if (active !== current) {
    links[active].removeAttribute("aria-current");
    links[current].setAttribute("aria-current", "location");
    active = current;
  }
}

window.addEventListener("scroll", updateNavigation, { passive: true });
window.addEventListener("resize", updateNavigation);
new ResizeObserver(updateNavigation).observe(document.body);
updateNavigation();

let copyTimer;
copyButton.addEventListener("click", async () => {
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(email.textContent);
    copyButton.textContent = localize("Đã chép!", "Copied!");
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = localize("Hãy sao chép địa chỉ đã chọn", "Copy the selected address");
  }
  copyTimer = setTimeout(() => {
    copyButton.textContent = copyButton.dataset[root.lang];
  }, 2500);
});

function validateMessage() {
  const blank = message.value && !message.value.trim();
  message.setCustomValidity(blank ? localize("Vui lòng nhập nội dung.", "Enter a message.") : "");
}

message.addEventListener("input", validateMessage);
form.addEventListener("input", () => {
  hint.textContent = hint.dataset[root.lang];
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = form.elements.name.value.trim();
  const sender = form.elements.email.value.trim();
  const subject = encodeURIComponent(`[Portfolio] ${name}`);
  const body = encodeURIComponent(`${name} <${sender}>\n\n${message.value.trim()}`);
  hint.textContent = localize(
    "Nếu ứng dụng email không mở, bạn có thể sao chép địa chỉ email và gửi thư trực tiếp.",
    "If your email app doesn’t open, copy my email address and send your message directly."
  );
  window.location.href = `${email.href}?subject=${subject}&body=${body}`;
});
