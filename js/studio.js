import { createViewer } from "./viewer.js";
import { setupGraphics } from "./graphics.js";
import { openCard } from "./card.js";

const part = document.querySelector("#part");
const picker = document.querySelector("#custom-color");
const price = document.querySelector("#cost");
const items = document.querySelector("#items");
const status = document.querySelector("#status");
const parts = {
  Swoosh: "스우시",
  Laces: "신발 끈",
  Upper: "갑피",
  Quarter: "옆면",
  ToeOverlay: "앞코 덧댐",
  Eyestay: "끈 구멍 덧댐",
  HeelPanel: "뒤축",
  HeelTab: "뒤축 탭",
  Lining: "안감",
  Midsole: "중창",
  Outsole: "밑창",
  Stitch: "박음질",
};
const palette = {
  "#ff2443": "체리 레드",
  "#fff4df": "크림",
  "#47334f": "다크 플럼",
  "#9026bd": "바이올렛",
  "#ff835e": "감귤",
  "#879ec5": "바다",
  "#fcd265": "노랑",
  "#15131d": "블랙",
};
const presets = [
  {
    name: "Night Ride",
    file: "night-ride",
    note: "루프의 작업실",
    main: "#fff4df",
    trim: "#47334f",
    heel: "#9026bd",
    accent: "#ff2443",
    lace: "#fff4df",
  },
  {
    name: "Jeju Sunset",
    file: "jeju-sunset",
    note: "제주 노을과 감귤",
    main: "#ffdbad",
    trim: "#b34254",
    heel: "#62366b",
    accent: "#ff835e",
    lace: "#fcd265",
  },
  {
    name: "Basalt Wave",
    file: "basalt-wave",
    note: "현무암 위로 부서지는 파도",
    main: "#d2deee",
    trim: "#282a36",
    heel: "#485363",
    accent: "#6996db",
    lace: "#fff4df",
  },
];

function presetColors(preset) {
  return {
    Swoosh: preset.accent,
    Laces: preset.lace,
    Upper: preset.main,
    Quarter: preset.main,
    ToeOverlay: preset.trim,
    Eyestay: preset.trim,
    HeelPanel: preset.heel,
    HeelTab: preset.heel,
    Lining: preset.trim,
    Midsole: "#fff4df",
    Outsole: preset.trim,
    Stitch: preset.trim,
  };
}

let viewer;
let graphics;
let current = presets[0];
let colors = presetColors(current);

function notify(text) {
  status.textContent = text;
  status.hidden = !text;
}

// 누른 횟수 대신 현재 프리셋과 색이 다른 부위만 센다.
function updateEstimate() {
  const original = presetColors(current);
  const changed = Object.keys(parts).filter((key) => colors[key] !== original[key]).length;
  const photos = graphics.layers.filter((item) => item.type === "photo").length;
  const stickers = graphics.layers.length - photos;
  const total = 50000 + changed * 5000 + stickers * 3000 + photos * 15000;
  price.textContent = total.toLocaleString("ko-KR") + "원";
  items.textContent = "색상 " + changed + "곳 · 스티커 " + stickers + "개 · 사진 " + photos + "장";
}

function showColor() {
  const color = colors[part.value];
  picker.value = color;
  document.querySelector("#hex").textContent = color.toUpperCase();
  for (const btn of document.querySelectorAll("#colors button")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.color === color));
  }
}

function paint() {
  viewer.paint({ ...colors, Tread: colors.Outsole, SoleDetail: colors.Outsole, Tip: colors.Laces });
  showColor();
  updateEstimate();
}

function setColor(value) {
  colors[part.value] = value;
  paint();
}

function setTool(id) {
  for (const tool of document.querySelectorAll(".tool")) tool.hidden = tool.id !== id;
  for (const button of document.querySelectorAll("[data-tool]")) {
    button.setAttribute("aria-pressed", String(button.dataset.tool === id));
  }
  graphics.finish();
  notify("");
}

function tapShoe(hit) {
  if (!hit) return;
  if (graphics.move(hit)) return;
  const key = { Tread: "Outsole", SoleDetail: "Outsole", Tip: "Laces" }[hit.part] || hit.part;
  if (parts[key]) {
    setTool("paint");
    part.value = key;
    showColor();
  }
}

function choose(preset) {
  current = preset;
  colors = presetColors(preset);
  document.querySelector("#look").textContent = preset.name;
  for (const button of document.querySelectorAll(".picks button")) {
    button.setAttribute("aria-pressed", String(button.dataset.name === preset.name));
  }
  setTool("paint");
  paint();
}

function setupColors() {
  for (const [key, label] of Object.entries(parts)) part.add(new Option(label, key));
  part.addEventListener("change", showColor);
  picker.addEventListener("input", () => setColor(picker.value));
  document.querySelector("#restore").addEventListener("click", () => {
    setColor(presetColors(current)[part.value]);
  });

  for (const [color, name] of Object.entries(palette)) {
    const button = document.createElement("button");
    button.title = name;
    button.dataset.color = color;
    button.style.backgroundColor = color;
    button.setAttribute("aria-label", name);
    button.addEventListener("click", () => setColor(color));
    document.querySelector("#colors").append(button);
  }

  for (const preset of presets) {
    const button = document.createElement("button");
    button.dataset.name = preset.name;
    button.style.setProperty("--tone", preset.accent);
    const image = new Image();
    image.src = "assets/presets/" + preset.file + ".png";
    image.alt = "";
    const title = document.createElement("strong");
    title.textContent = preset.name;
    const note = document.createElement("span");
    note.textContent = preset.note;
    button.append(image, title, note);
    button.addEventListener("click", () => {
      choose(preset);
      document.querySelector("#studio").scrollIntoView();
      document.querySelector("#model").focus({ preventScroll: true });
    });
    document.querySelector(".picks").append(button);
  }
}

function getDesign() {
  const original = presetColors(current);
  const edits = Object.keys(parts).filter((key) => colors[key] !== original[key]);
  const summary = ["기본 배색 · " + current.name, items.textContent];
  for (const key of edits) summary.push(parts[key] + " · " + (palette[colors[key]] || colors[key]));
  for (const layer of graphics.layers) {
    const location = parts[layer.hit.part] || "신발 표면";
    summary.push(layer.name + " · " + location);
  }
  return { name: current.name, price: price.textContent, summary: summary.join("\n") };
}

function consult(name) {
  const design = getDesign();
  design.name = name || design.name;
  try {
    design.image = viewer.snapshot(600);
    sessionStorage.setItem("sole-lab-design", JSON.stringify(design));
    location.href = "contact.html";
  } catch {
    notify(
      "자동 전달이 어려워요. 아래 내용을 복사해 제작 상담에 붙여 주세요.\n" +
        design.name +
        "\n" +
        design.summary +
        "\n" +
        design.price,
    );
  }
}

async function start() {
  viewer = await createViewer(document.querySelector("#model"), tapShoe);
  document.querySelector("#fallback").hidden = true;
  graphics = setupGraphics(viewer, updateEstimate, notify);
  setupColors();
  for (const button of document.querySelectorAll("[data-view]")) {
    button.addEventListener("click", () => viewer.setView(button.dataset.view));
  }
  for (const button of document.querySelectorAll("[data-tool]")) {
    button.addEventListener("click", () => setTool(button.dataset.tool));
  }
  document.querySelector("#make-card").addEventListener("click", () => {
    openCard({ ...getDesign(), image: viewer.snapshot() }, consult);
  });
  document.querySelector("#consult").addEventListener("click", (event) => {
    event.preventDefault();
    consult();
  });
  choose(current);
  document.querySelector("#studio").classList.add("ready");
}

start().catch((error) => {
  console.error(error);
  document.querySelector("#help").textContent = "3D를 표시할 수 없어요. 제작 상담은 이용할 수 있습니다.";
  document.querySelector("#fallback").hidden = false;
  document.querySelector("#model canvas")?.remove();
});
