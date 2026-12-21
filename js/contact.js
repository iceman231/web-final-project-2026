const contactForm = document.querySelector("#contact-form");
const contactDialog = document.querySelector("#contact-dialog");
const requiredFields = contactForm.querySelectorAll("[required]");
const ideaField = document.querySelector("#contact-idea");
const sizeField = document.querySelector("#contact-size");
const dateField = document.querySelector("#contact-date");
const clearDateButton = document.querySelector("#clear-contact-date");

function loadDesign() {
  let design;
  try {
    const saved = sessionStorage.getItem("sole-lab-design");
    if (!saved) return;
    sessionStorage.removeItem("sole-lab-design");
    design = JSON.parse(saved);
  } catch {
    // 저장소가 차단되거나 데이터가 손상되어도 상담 양식은 그대로 쓸 수 있다.
    return;
  }

  if (!design || typeof design.summary !== "string" || !design.summary.trim()) return;

  const title = design.name || "내 스니커즈";
  document.querySelector("#design-name").textContent = title;
  document.querySelector("#design-summary").textContent = design.summary;
  document.querySelector("#design-price").textContent = design.price || "미정";

  if (typeof design.image === "string" && /^data:image\/(png|jpeg);base64,/i.test(design.image)) {
    const image = document.querySelector("#design-image");
    image.addEventListener("load", function () {
      image.hidden = false;
    });
    image.src = design.image;
  }

  document.querySelector("#contact-guide").hidden = true;
  document.querySelector("#design-preview").hidden = false;
  if (ideaField.value.trim() === "") {
    ideaField.value = title + "\n" + design.summary;
    document.querySelector("#contact-idea-hint").hidden = false;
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
  error.hidden = !message;
  if (message) {
    field.setAttribute("aria-invalid", "true");
    return false;
  }
  field.removeAttribute("aria-invalid");
  return true;
}

for (const field of requiredFields) {
  field.addEventListener("input", function () {
    if (field.hasAttribute("aria-invalid")) validateField(field);
  });
}

contactForm.addEventListener("submit", function (event) {
  event.preventDefault();
  let firstInvalid = null;
  for (const field of requiredFields) {
    if (!validateField(field) && !firstInvalid) firstInvalid = field;
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  contactDialog.showModal();
});

contactForm.noValidate = true;
contactForm.querySelector(".contact-submit").disabled = false;
loadDesign();

for (let size = 220; size <= 310; size += 5) {
  sizeField.add(new Option(size + " mm", String(size)));
}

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
  if (calendar) calendar.clear();
  else dateField.value = "";
});
