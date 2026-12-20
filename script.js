document.documentElement.classList.add("js");

const header = document.querySelector("[data-header]");
const menuToggle = document.querySelector("[data-menu-toggle]");
const nav = document.querySelector("[data-nav]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const updateHeader = () => {
  header?.classList.toggle("scrolled", window.scrollY > 24);
};

updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

const setMenu = (open, returnFocus = false) => {
  if (!menuToggle || !nav) return;

  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.querySelector(".sr-only").textContent = open ? "Close navigation" : "Open navigation";
  nav.classList.toggle("nav-open", open);
  header?.classList.toggle("menu-active", open);
  document.body.classList.toggle("menu-open", open);

  if (open) {
    nav.querySelector("a")?.focus();
  } else if (returnFocus) {
    menuToggle.focus();
  }
};

menuToggle?.addEventListener("click", () => {
  setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
    setMenu(false, true);
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 900 && menuToggle?.getAttribute("aria-expanded") === "true") {
    setMenu(false);
  }
});

const revealItems = document.querySelectorAll(".reveal");

if (reduceMotion.matches || !("IntersectionObserver" in window)) {
  revealItems.forEach((item) => item.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px" }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
}

const serviceSelect = document.querySelector("[data-service-select]");
document.querySelectorAll("[data-service]").forEach((link) => {
  link.addEventListener("click", () => {
    if (serviceSelect) serviceSelect.value = link.dataset.service;
  });
});

const form = document.querySelector("[data-contact-form]");
const formStatus = document.querySelector("[data-form-status]");
const submitButton = form?.querySelector("[type='submit']");

const setFieldError = (field, message) => {
  const error = form.querySelector(`[data-error-for='${field.name}']`);
  field.setAttribute("aria-invalid", message ? "true" : "false");
  if (error) error.textContent = message;
};

const validateForm = () => {
  const name = form.elements.name;
  const email = form.elements.email;
  const message = form.elements.message;
  let firstInvalid = null;

  const checks = [
    [name, name.value.trim().length >= 2 ? "" : "Please enter your name."],
    [email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : "Please enter a valid email address."],
    [message, message.value.trim().length >= 10 ? "" : "Please add a few details about your project."],
  ];

  checks.forEach(([field, error]) => {
    setFieldError(field, error);
    if (error && !firstInvalid) firstInvalid = field;
  });

  firstInvalid?.focus();
  return !firstInvalid;
};

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  formStatus.classList.remove("success");

  if (!validateForm()) {
    formStatus.textContent = "Please review the highlighted fields.";
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Validating…";
  formStatus.textContent = "";

  window.setTimeout(() => {
    form.reset();
    form.querySelectorAll("[aria-invalid]").forEach((field) => field.setAttribute("aria-invalid", "false"));
    form.querySelectorAll(".field-error").forEach((error) => (error.textContent = ""));
    submitButton.disabled = false;
    submitButton.textContent = "Send Project Inquiry";
    formStatus.textContent = "Prototype complete — your inquiry was validated locally. No data was sent.";
    formStatus.classList.add("success");
  }, 700);
});

form?.querySelectorAll("input, textarea").forEach((field) => {
  field.addEventListener("input", () => {
    if (field.getAttribute("aria-invalid") === "true") setFieldError(field, "");
  });
});

document.querySelectorAll("[data-dialog-open]").forEach((button) => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.dialogOpen)?.showModal();
  });
});

document.querySelectorAll(".info-dialog").forEach((dialog) => {
  dialog.querySelector("[data-dialog-close]")?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const bounds = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= bounds.left &&
      event.clientX <= bounds.right &&
      event.clientY >= bounds.top &&
      event.clientY <= bounds.bottom;
    if (!inside) dialog.close();
  });
});

document.querySelectorAll("[data-social]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const note = document.querySelector("[data-social-note]");
    if (note) {
      note.textContent = `${link.dataset.social} profile is not configured in this prototype.`;
      note.hidden = false;
    }
  });
});

document.querySelectorAll("[data-year]").forEach((year) => {
  year.textContent = new Date().getFullYear();
});
