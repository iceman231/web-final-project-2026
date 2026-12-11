const contactForm = document.querySelector("#contact-form");
const contactDialog = document.querySelector("#contact-dialog");
const requiredFields = contactForm.querySelectorAll("[required]");
const submitButton = contactForm.querySelector("button[type='submit']");
const ideaField = document.querySelector("#contact-idea");
const dateField = document.querySelector("#contact-date");
const clearDateButton = document.querySelector("#clear-contact-date");

function loadCoverIdea() {
  try {
    const coverIdea = sessionStorage.getItem("bookteul-cover");
    if (coverIdea) {
      sessionStorage.removeItem("bookteul-cover");
      if (ideaField.value.trim() === "") {
        ideaField.value = coverIdea;
        document.querySelector("#contact-cover-note").hidden = false;
      }
    }
  } catch {
    // The form is still usable when session storage is unavailable.
  }
}

function validateField(field) {
  const error = document.getElementById(field.id + "-error");
  let message = "";

  if (field.value.trim() === "") {
    message = field.dataset.requiredMessage;
  } else if (field.validity.typeMismatch) {
    message = "이메일 형식을 확인해 주세요. 예시 name@example.com";
  }

  error.textContent = message;
  error.hidden = message === "";

  if (message) {
    field.setAttribute("aria-invalid", "true");
    return false;
  }

  field.removeAttribute("aria-invalid");
  return true;
}

for (const field of requiredFields) {
  field.addEventListener("input", function () {
    if (field.hasAttribute("aria-invalid")) {
      validateField(field);
    }
  });
}

contactForm.addEventListener("submit", function (event) {
  event.preventDefault();
  let firstInvalid = null;

  for (const field of requiredFields) {
    if (!validateField(field) && firstInvalid === null) {
      firstInvalid = field;
    }
  }

  if (firstInvalid !== null) {
    firstInvalid.focus();
    return;
  }

  contactDialog.showModal();
});

contactForm.noValidate = true;
submitButton.disabled = false;
loadCoverIdea();

let calendar = null;
if (typeof window.flatpickr === "function") {
  dateField.type = "text";
  calendar = window.flatpickr(dateField, {
    locale: window.flatpickr.l10ns.ko || "default",
    dateFormat: "Y-m-d",
    ariaDateFormat: "Y년 m월 d일",
    disableMobile: true
  });
}

clearDateButton.hidden = false;
clearDateButton.addEventListener("click", function () {
  if (calendar) {
    calendar.clear();
  } else {
    dateField.value = "";
  }
});
