const coverForm = document.querySelector("#cover-form");
const bookKindSelect = document.querySelector("#book-kind");
const coverColorSelect = document.querySelector("#cover-color");
const coverTitleInput = document.querySelector("#cover-title");
const bookPreview = document.querySelector("#book-preview");
const previewKind = document.querySelector("#preview-kind");
const previewTitle = document.querySelector("#preview-title");
const coverConsultButton = document.querySelector("#cover-consult");
const coverStatus = document.querySelector("#cover-status");

const exampleTitles = {
  record: "우리의 첫 전시",
  photo: "제주에서 보낸 사흘",
  essay: "함께 쓴 마지막 장"
};

function updateBookPreview() {
  const bookKind = bookKindSelect.value;

  bookPreview.dataset.kind = bookKind;
  bookPreview.dataset.color = coverColorSelect.value;
  previewKind.textContent = bookKindSelect.selectedOptions[0].textContent.trim();
  previewTitle.textContent = coverTitleInput.value.trim() || exampleTitles[bookKind];
  coverStatus.textContent = "";
  coverStatus.hidden = true;
}

bookKindSelect.addEventListener("change", updateBookPreview);
coverColorSelect.addEventListener("change", updateBookPreview);
coverTitleInput.addEventListener("input", updateBookPreview);

coverForm.addEventListener("submit", function (event) {
  event.preventDefault();
  updateBookPreview();

  const coverColor = coverColorSelect.selectedOptions[0].textContent.trim();
  const coverSummary = [
    "책 종류 · " + previewKind.textContent,
    "표지 색 · " + coverColor,
    "책 제목 · " + previewTitle.textContent
  ].join("\n");

  try {
    sessionStorage.setItem("bookteul-cover", coverSummary);
  } catch {
    coverStatus.hidden = false;
    coverStatus.textContent =
      "선택 내용을 자동으로 전달할 수 없습니다. 아래 내용을 복사한 뒤 상담 양식의 제작 아이디어에 붙여 넣어 주세요.\n\n" +
      coverSummary;
    return;
  }

  window.location.href = "contact.html";
});

updateBookPreview();
coverConsultButton.disabled = false;
window.addEventListener("pageshow", updateBookPreview);
