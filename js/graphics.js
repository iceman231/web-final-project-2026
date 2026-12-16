const stickers = {
  bolt: "번개",
  star: "별",
  flame: "불꽃",
  orange: "제주 감귤",
  wave: "제주 파도",
  peak: "한라산 노을",
};

// 업로드한 원본 대신 긴 변이 최대 1024px인 캔버스만 3D 표면에 올린다.
async function readImage(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const scale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function setupGraphics(viewer, update, notify) {
  const layers = [];
  const select = document.querySelector("#layer");
  const controls = ["size", "rotation", "opacity"];
  const upload = document.querySelector("#photo-file");
  let nextId = 1;
  let selected = null;

  function selectLayer(layer) {
    selected = layer;
    document.querySelector("#layers").hidden = !layers.length;
    document.querySelector("#adjust").hidden = !layer;
    document.querySelector("#remove-layer").disabled = !layer;
    select.replaceChildren(new Option("편집할 그림 선택", ""));
    for (const item of layers) {
      select.add(new Option(item.id + ". " + item.name, item.id));
    }
    select.value = layer ? layer.id : "";
    if (layer) {
      for (const key of controls) document.getElementById(key).value = layer[key];
    }
    document.querySelector("#help").textContent = layer
      ? "신발을 눌러 이동 · 드래그로 회전"
      : "드래그로 회전 · 부위를 눌러 색상 선택";
  }

  async function add(url, type, name) {
    notify("");
    const canvas = await readImage(url);
    // 처음에는 현재 보이는 면에 놓고, 이후에는 사용자가 누른 지점으로 이동한다.
    const offset = [0, 0.3, -0.36][layers.length % 3];
    const hit = viewer.pick(offset, -0.16) || viewer.pick(0, 0);
    if (!hit) return notify("신발의 각도를 바꾼 후 다시 선택해 주세요.");
    const ratio = canvas.height / canvas.width;
    const size = type === "photo" ? 66 : 46;
    const layer = { id: nextId++, name, type, canvas, hit, ratio, size, rotation: 0, opacity: 100 };
    viewer.project(layer);
    layers.push(layer);
    selectLayer(layer);
    update();
  }

  for (const [file, name] of Object.entries(stickers)) {
    const button = document.createElement("button");
    const image = new Image();
    image.src = "assets/stickers/" + file + ".svg";
    image.alt = name;
    button.title = name + " 붙이기";
    button.append(image);
    button.addEventListener("click", () => {
      add(image.src, "sticker", name).catch(() => notify("스티커를 불러오지 못했어요."));
    });
    document.querySelector("#sticker-list").append(button);
  }

  upload.addEventListener("change", async () => {
    const file = upload.files[0];
    if (!file) return;
    upload.value = "";
    if (!["image/png", "image/jpeg"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      return notify("10MB 이하의 PNG 또는 JPG 사진을 선택해 주세요.");
    }
    const url = URL.createObjectURL(file);
    try {
      await add(url, "photo", "내 사진");
    } catch {
      notify("사진을 열 수 없어요. 다른 사진을 선택해 주세요.");
    } finally {
      URL.revokeObjectURL(url);
    }
  });

  select.addEventListener("change", () => {
    selectLayer(layers.find((item) => item.id === Number(select.value)));
  });

  for (const key of controls) {
    document.getElementById(key).addEventListener("input", (event) => {
      if (!selected) return;
      selected[key] = Number(event.target.value);
      viewer.project(selected);
    });
  }

  function finish() {
    selectLayer(null);
  }

  document.querySelector("#finish").addEventListener("click", finish);
  document.querySelector("#remove-layer").addEventListener("click", () => {
    if (!selected) return;
    viewer.remove(selected);
    layers.splice(layers.indexOf(selected), 1);
    finish();
    update();
  });

  function move(hit) {
    if (!selected) return false;
    selected.hit = hit;
    viewer.project(selected);
    return true;
  }

  finish();
  return { layers, move, finish };
}
