const themeToggle = document.querySelector("#theme-toggle");
const navToggle = document.querySelector("#nav-toggle");
const primaryNav = document.querySelector("#primary-nav");

function setTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  themeToggle.setAttribute("aria-pressed", String(isDark));
}

let savedTheme = null;

try {
  savedTheme = localStorage.getItem("bookteul-theme");
} catch {
  // Local storage may be disabled by the browser.
}

setTheme(savedTheme === "dark");
themeToggle.hidden = false;

themeToggle.addEventListener("click", function () {
  const isDark = !document.body.classList.contains("dark-mode");
  setTheme(isDark);

  try {
    localStorage.setItem("bookteul-theme", isDark ? "dark" : "light");
  } catch {
    // The current page can still change theme without local storage.
  }
});

function setMenu(isOpen) {
  navToggle.setAttribute("aria-expanded", String(isOpen));
  primaryNav.classList.toggle("menu-open", isOpen);
}

navToggle.hidden = false;
primaryNav.classList.add("menu-ready");

navToggle.addEventListener("click", function () {
  setMenu(navToggle.getAttribute("aria-expanded") === "false");
});

primaryNav.addEventListener("click", function (event) {
  if (event.target.closest("a")) {
    setMenu(false);
  }
});

navToggle.closest(".site-header").addEventListener("keydown", function (event) {
  if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    navToggle.focus();
  }
});
