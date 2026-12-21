import * as THREE from "three";
import { GLTFLoader } from "../vendor/three/loaders/GLTFLoader.js";
import { DecalGeometry } from "../vendor/three/DecalGeometry.js";

// 신발은 제자리에 두고 카메라를 돌리면 표면에 붙인 그림도 같은 위치에 남는다.
export async function createViewer(mount, onTap) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 1.5, -1.5, 0.01, 50);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const { scene: shoe } = await new GLTFLoader().loadAsync("assets/models/af1-studio.glb");
  const center = new THREE.Box3().setFromObject(shoe).getCenter(new THREE.Vector3());
  shoe.position.sub(center);
  shoe.updateMatrixWorld(true);

  const materials = {};
  shoe.traverse((mesh) => {
    if (!mesh.isMesh) return;
    materials[mesh.material.name] = mesh.material;
    mesh.material.roughness = 0.75;
  });

  const sun = new THREE.DirectionalLight(0xfffaff, 2.35);
  sun.position.set(4, 7, 4);
  const rim = new THREE.DirectionalLight(0xeaedff, 1.5);
  rim.position.set(-3, 3, -3);
  scene.add(shoe, sun, rim, new THREE.HemisphereLight(0xffffff, 0xe6dafa, 1.5));
  mount.append(renderer.domElement);

  const surface = buildSurface(shoe);
  let angle = -0.41;
  let elevation = 0.31;
  let zoom = 1;
  const clamp = THREE.MathUtils.clamp;

  function draw() {
    const aspect = renderer.domElement.width / renderer.domElement.height;
    camera.position.setFromSphericalCoords(7, Math.PI / 2 - elevation, angle);
    camera.lookAt(0, 0, 0);
    // 위에서 내려다보거나 세로로 돌렸을 때도 앞코와 뒤축이 잘리지 않게 한다.
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const height = Math.max(1.23, surface.extent(up) * 1.08);
    const half = Math.max(2.02, height * aspect) / zoom;
    camera.left = -half;
    camera.right = half;
    camera.top = half / aspect;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function resize() {
    const scale = Math.min(2, devicePixelRatio);
    renderer.setSize(mount.clientWidth * scale, mount.clientHeight * scale, false);
    draw();
  }

  new ResizeObserver(resize).observe(mount);
  resize();

  function paint(colors) {
    for (const [name, material] of Object.entries(materials)) {
      material.color.set(colors[name] || "#fff4df");
    }
    draw();
  }

  // 화면 비율과 확대 상태가 달라도 카드에는 신발 전체가 보이게 한다.
  function snapshot(width = 1200) {
    const previousZoom = zoom;
    zoom = 1;
    try {
      renderer.setSize(width, Math.round((width * 2) / 3), false);
      draw();
      return renderer.domElement.toDataURL("image/png");
    } finally {
      zoom = previousZoom;
      resize();
    }
  }

  const angles = { front: -Math.PI / 2, left: 0, right: Math.PI, back: Math.PI / 2 };
  function setView(view) {
    if (view === "in" || view === "out") {
      zoom = clamp(zoom * (view === "in" ? 1.2 : 1 / 1.2), 0.7, 2.8);
    } else {
      angle = angles[view] ?? -0.41;
      elevation = view === "reset" ? 0.31 : 0.13;
      zoom = 1;
    }
    draw();
  }

  const ray = new THREE.Raycaster();
  function pick(x, y) {
    ray.setFromCamera({ x, y }, camera);
    const hit = ray.intersectObject(shoe, true)[0];
    if (!hit) return null;
    // 투사 방향은 카메라 쪽으로 맞춰 뒷면에서도 그림이 뒤집히지 않게 한다.
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    if (normal.dot(ray.ray.direction) > 0) normal.negate();
    // 가파른 곡면에서도 그림을 알아볼 수 있도록 시선과 표면 방향의 중간을 사용한다.
    normal.lerp(ray.ray.direction.clone().negate(), 0.48).normalize();
    const orientation = new THREE.Quaternion()
      .setFromUnitVectors(camera.getWorldDirection(new THREE.Vector3()).negate(), normal)
      .multiply(camera.quaternion);
    return { point: hit.point, orientation, part: hit.object.material.name };
  }

  let drag = null;
  mount.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    mount.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, angle, elevation, moved: false };
  });
  mount.addEventListener("pointermove", (e) => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (!drag.moved) return;
    angle = drag.angle - dx * 0.012;
    elevation = clamp(drag.elevation + dy * 0.012, -1.5, 1.5);
    draw();
  });
  mount.addEventListener("pointerup", (e) => {
    if (!drag || !e.isPrimary) return;
    if (!drag.moved) {
      const rect = mount.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      onTap(pick(2 * x - 1, 1 - 2 * y));
    }
    drag = null;
  });
  mount.addEventListener("lostpointercapture", () => {
    drag = null;
  });
  mount.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      setView(e.deltaY < 0 ? "in" : "out");
    },
    { passive: false },
  );
  mount.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"].includes(e.key)) return;
    e.preventDefault();
    if (e.key === "Enter") return onTap(pick(0, 0));
    if (e.key === "ArrowLeft") angle -= 0.2;
    if (e.key === "ArrowRight") angle += 0.2;
    if (e.key === "ArrowUp") elevation = Math.min(1.5, elevation + 0.15);
    if (e.key === "ArrowDown") elevation = Math.max(-1.5, elevation - 0.15);
    draw();
  });

  // 인접한 부품 경계에서도 한 장의 그림이 이어지도록 가까운 삼각형만 모아서 투사한다.
  function project(layer) {
    const { point, orientation } = layer.hit;
    const rotation = new THREE.Euler().setFromQuaternion(orientation);
    rotation.z += THREE.MathUtils.degToRad(-layer.rotation);
    const width = layer.size / 100 / Math.max(1, layer.ratio);
    const size = new THREE.Vector3(width, width * layer.ratio, Math.min(0.42, layer.size / 155));
    const nearby = surface.near(point, size.length() / 2);
    const geometry = new DecalGeometry(nearby, point, rotation, size);
    nearby.geometry.dispose();
    if (layer.mesh) {
      layer.mesh.geometry.dispose();
      layer.mesh.geometry = geometry;
    } else {
      const texture = new THREE.CanvasTexture(layer.canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -3,
      });
      layer.mesh = new THREE.Mesh(geometry, material);
      layer.mesh.renderOrder = layer.id;
      scene.add(layer.mesh);
    }
    layer.mesh.material.opacity = layer.opacity / 100;
    draw();
  }

  function remove(layer) {
    scene.remove(layer.mesh);
    layer.mesh.geometry.dispose();
    layer.mesh.material.map.dispose();
    layer.mesh.material.dispose();
    draw();
  }

  return { paint, setView, snapshot, project, remove, pick };
}

// 월드 좌표로 변환한 모델의 정점은 최초 한 번만 계산한다.
function buildSurface(shoe) {
  const triangles = [];
  const vertex = new THREE.Vector3();
  shoe.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { index, attributes } = mesh.geometry;
    for (let i = 0; i < index.count; i++) {
      vertex.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(mesh.matrixWorld);
      triangles.push(vertex.x, vertex.y, vertex.z);
    }
  });
  const positions = new Float32Array(triangles);
  const bounds = new THREE.Box3();
  const sphere = new THREE.Sphere();
  const mesh = new THREE.Mesh();
  function extent(up) {
    let high = 0;
    for (let i = 0; i < positions.length; i += 3) {
      const y = positions[i] * up.x + positions[i+1] * up.y + positions[i+2] * up.z;
      high = Math.max(high, Math.abs(y));
    }
    return high;
  }
  function near(point, radius) {
    const nearby = [];
    sphere.set(point, radius);
    for (let i = 0; i < positions.length; i += 9) {
      bounds.makeEmpty();
      for (let offset = 0; offset < 9; offset += 3) {
        bounds.expandByPoint(vertex.fromArray(positions, i + offset));
      }
      if (sphere.intersectsBox(bounds)) {
        for (let j = i; j < i + 9; j++) nearby.push(positions[j]);
      }
    }
    mesh.geometry = new THREE.BufferGeometry();
    mesh.geometry.setAttribute("position", new THREE.Float32BufferAttribute(nearby, 3));
    return mesh;
  }
  return { extent, near };
}
