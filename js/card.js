const dialog = document.querySelector("#drop-card");
const canvas = document.querySelector("#card-canvas");
const ctx = canvas.getContext("2d");
const nameField = document.querySelector("#card-name");
const authorField = document.querySelector("#card-author");
const saveButton = document.querySelector("#card-save");
const message = document.querySelector("#card-message");
const consultButton = document.querySelector("#card-consult");
const cream = "#fff4df";
const ink = "#110e18";
let currentShoe;

function designName() {
  return nameField.value.trim() || nameField.placeholder;
}

function drawCard(shoe) {
  const name = designName();
  const author = authorField.value.trim() || "익명";
  const date = new Date();
  const stamp = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, "0")).join(".");
  canvas.setAttribute("aria-label", name + " · " + author + " · " + stamp + " · 한정판 발매 카드");

  // 상단은 한정판 라벨, 중앙은 3D 화면, 하단은 디자이너와 모델 출처다.
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = cream;
  ctx.font = "102px Bangers, sans-serif";
  ctx.fillText("SOLE LAB", 54, 112);
  ctx.fillStyle = "#ff4759";
  ctx.font = "76px Bangers, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("1 OF 1", 1140, 107);
  ctx.textAlign = "left";

  const backdrop = ctx.createLinearGradient(0, 150, 1200, 950);
  backdrop.addColorStop(0, "#7537d2");
  backdrop.addColorStop(.6, "#972169");
  backdrop.addColorStop(1, "#ff394e");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 150, 1200, 800);

  // 망점 크기를 줄여 가며 시안의 인쇄 질감을 표현한다.
  ctx.fillStyle = "rgba(15, 7, 25, .4)";
  ctx.beginPath();
  for (let row = 0; row < 16; row++) {
    for (let x = 10; x < 1200; x += 20) {
      const radius = (16 - row) * .45;
      const y = 160 + row * 20;
      ctx.moveTo(x + radius, y);
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  ctx.save();
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 25;
  ctx.shadowColor = "rgba(20, 8, 33, .58)";
  ctx.drawImage(shoe, 0, 150, 1200, 800);
  ctx.restore();

  ctx.fillStyle = cream;
  ctx.fillRect(0, 950, 1200, 320);
  ctx.fillStyle = ink;
  ctx.font = "bold 30px Arial, sans-serif";
  ctx.fillText("CUSTOM SNEAKERS", 56, 1014);
  ctx.textAlign = "right";
  ctx.fillText(stamp, 1144, 1014);
  ctx.textAlign = "left";
  fitText(name, 1128, 98);
  fitText("DESIGNED BY   " + author, 1212, 42);

  ctx.fillStyle = cream;
  ctx.font = '28px Arial, "Malgun Gothic", sans-serif';
  ctx.fillText("Air Force1 · kiria_d / Sketchfab · 재질 분리 및 커스텀 적용", 56, 1323);
  ctx.fillText("CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/", 56, 1366);
}

// 긴 한글 제목과 닉네임도 카드 안에 들어가도록 글자 크기를 맞춘다.
function fitText(text, y, size) {
  ctx.font = '900 ' + size + 'px "Malgun Gothic", sans-serif';
  const width = ctx.measureText(text).width;
  if (width > 1088) {
    ctx.font = '900 ' + Math.floor(1088 * size / width) + 'px "Malgun Gothic", sans-serif';
  }
  ctx.fillText(text, 56, y, 1088);
}

document.querySelector("#card-close").addEventListener("click", () => dialog.close());

saveButton.addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "SOLE-LAB-" + designName() + ".png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

export function openCard(data, onConsult) {
  // 사용자가 직접 바꾼 이름은 창을 닫아도 유지한다.
  if (nameField.value === nameField.placeholder) nameField.value = "";
  nameField.placeholder = data.name || "SOLE LAB";
  if (!nameField.value.trim()) nameField.value = nameField.placeholder;

  const shoe = new Image();
  currentShoe = shoe;
  nameField.oninput = null;
  authorField.oninput = null;
  saveButton.disabled = true;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  message.textContent = "발매 카드를 만드는 중이에요.";
  consultButton.onclick = () => {
    dialog.close();
    onConsult(designName());
  };
  dialog.showModal();
  shoe.src = data.image;
  Promise.all([shoe.decode(), document.fonts.load("102px Bangers").catch(() => [])])
    .then(() => {
      if (!dialog.open || shoe !== currentShoe) return;
      const redraw = () => drawCard(shoe);
      nameField.oninput = redraw;
      authorField.oninput = redraw;
      redraw();
      saveButton.disabled = false;
      message.textContent = "";
    })
    .catch(() => {
      if (!dialog.open || shoe !== currentShoe) return;
      message.textContent = "신발을 불러오지 못했어요. 창을 닫고 다시 시도해 주세요.";
    });
}
