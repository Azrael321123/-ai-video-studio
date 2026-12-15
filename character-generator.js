
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* AI VIDEO STUDIO — CHARACTER GENERATOR V2 */

const oldPanel = document.getElementById("characterStudio");
if (oldPanel) oldPanel.remove();

const style = document.createElement("style");
style.textContent = `
#characterStudio {
  background:#101321;color:white;padding:18px;
  border-radius:16px;margin:20px 0;font-family:Arial,sans-serif;
}
#characterStudio h2 {margin-top:0}
#characterPrompt {
  width:100%;box-sizing:border-box;padding:13px;
  border-radius:9px;border:1px solid #444;
  background:#20263a;color:white;font-size:15px;
  margin-bottom:10px;
}
#characterStudio button {
  padding:11px 14px;border:0;border-radius:8px;
  background:#7957ff;color:white;margin:4px;
  cursor:pointer;
}
#characterCanvas {
  width:100%;height:430px;display:block;
  border-radius:12px;background:#080b16;
  touch-action:none;
}
#characterStatus {color:#b8b9ce}
`;

document.head.appendChild(style);

const panel = document.createElement("section");
panel.id = "characterStudio";
panel.innerHTML = `
  <h2>Character Generator V2</h2>
  <p>აღწერე პერსონაჟი და შექმენი მისი 3D მოდელი.</p>

  <input id="characterPrompt"
    placeholder="მაგ: იისფერი მონსტრი რქებით და ფრთებით">

  <button id="generateCharacter">შექმნა</button>

  <p>ანიმაციის რეჟიმი:</p>
  <button data-motion="idle">Idle</button>
  <button data-motion="walk">სიარული</button>
  <button data-motion="run">სირბილი</button>
  <button data-motion="fly">ფრენა</button>

  <canvas id="characterCanvas"></canvas>

  <button id="saveCharacter">შენახვა</button>
  <button id="exportCharacter">JSON ექსპორტი</button>

  <p id="characterStatus">მზად არის.</p>
`;

const target =
  document.querySelector("#createPage") ||
  document.querySelector("main") ||
  document.body;

target.appendChild(panel);

const canvas = document.getElementById("characterCanvas");
const status = document.getElementById("characterStatus");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b16);
scene.fog = new THREE.Fog(0x080b16, 10, 25);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 1.2, 7);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;

scene.add(new THREE.HemisphereLight(0xffffff, 0x303050, 2));

const light = new THREE.DirectionalLight(0xffffff, 3);
light.position.set(4, 7, 5);
light.castShadow = true;
scene.add(light);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(3, 48),
  new THREE.MeshStandardMaterial({ color: 0x20243a })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.65;
floor.receiveShadow = true;
scene.add(floor);

const character = new THREE.Group();
scene.add(character);

let parts = {};
let currentConfig = null;
let motion = "idle";
let startTime = performance.now();

function mat(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.65
  });
}

function sphere(parent, x, y, z, sx, sy, sz, material) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 18),
    material
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function limb(parent, length, radius, material) {
  const pivot = new THREE.Group();
  parent.add(pivot);

  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.8, radius, length, 16),
    material
  );

  mesh.position.y = -length / 2;
  mesh.castShadow = true;
  pivot.add(mesh);

  return pivot;
}

function cone(parent, x, y, z, radius, height, material) {
  const mesh = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 16),
    material
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function createCharacter(config) {
  character.clear();
  parts = {};

  const bodyMat = mat(config.color);
  const darkMat = mat(config.darkColor);
  const eyeMat = mat(config.eyeColor);

  // Torso
  parts.body = new THREE.Group();
  character.add(parts.body);

  sphere(parts.body, 0, 0, 0, 0.65, 0.85, 0.38, bodyMat);

  // Head
  parts.head = new THREE.Group();
  parts.head.position.y = 1.15;
  parts.body.add(parts.head);

  sphere(
    parts.head, 0, 0.35, 0,
    config.type === "monster" ? 0.55 : 0.4,
    0.52, 0.43, bodyMat
  );

  // Eyes
  for (const side of [-1, 1]) {
    sphere(parts.head, side * 0.18, 0.4, 0.38,
      0.09, 0.11, 0.07, eyeMat);
  }

  // Arms
  parts.arms = [];

  for (const side of [-1, 1]) {
    const arm = limb(parts.body, 0.85, 0.16, bodyMat);
    arm.position.set(side * 0.68, 0.45, 0);
    arm.rotation.z = side * -0.25;
    parts.arms.push(arm);
  }

  // Legs
  parts.legs = [];

  for (const side of [-1, 1]) {
    const leg = limb(character, 0.9, 0.2, darkMat);
    leg.position.set(side * 0.28, -0.55, 0);
    parts.legs.push(leg);

    sphere(leg, 0, -0.9, 0.12, 0.23, 0.13, 0.3, darkMat);
  }

  // Horns
  if (config.horns) {
    cone(parts.head, -0.35, 0.95, 0, 0.16, 0.65, darkMat);
    cone(parts.head, 0.35, 0.95, 0, 0.16, 0.65, darkMat);
  }

  // Wings
  parts.wings = [];

  if (config.wings) {
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.55, 0.45, -0.2);
      parts.body.add(wing);

      const shape = sphere(
        wing, side * 0.45, 0.15, 0,
        0.65, 0.85, 0.12, darkMat
      );

      shape.rotation.z = side * -0.4;
      parts.wings.push({ group: wing, side });
    }
  }

  // Tail
  if (config.tail) {
    parts.tail = new THREE.Group();
    parts.tail.position.set(0, -0.3, -0.35);
    parts.body.add(parts.tail);

    const tail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.16, 1.2, 12),
      darkMat
    );
    tail.position.z = -0.5;
    tail.rotation.x = Math.PI / 2;
    parts.tail.add(tail);
  }

  // Back spikes
  if (config.spikes) {
    for (let i = 0; i < 5; i++) {
      cone(
        parts.body,
        0, 0.55 - i * 0.23, -0.4,
        0.13, 0.35, darkMat
      );
    }
  }

  // Extra arms
  if (config.fourArms) {
    for (const side of [-1, 1]) {
      const arm = limb(parts.body, 0.75, 0.13, bodyMat);
      arm.position.set(side * 0.72, -0.25, 0);
      parts.arms.push(arm);
    }
  }

  character.position.y = 0;
}

function interpretPrompt(prompt) {
  const p = prompt.toLowerCase();

  const has = (...words) =>
    words.some(word => p.includes(word));

  let color = 0x8b91ad;

  const colors = [
    [["red", "წითელი"], 0xc62828],
    [["green", "მწვანე"], 0x278b45],
    [["blue", "ლურჯი"], 0x2468c7],
    [["black", "შავი"], 0x252535],
    [["purple", "იისფერი"], 0x7836a8],
    [["gold", "ოქროსფერი"], 0xd6a52c],
    [["white", "თეთრი"], 0xe5e5e5]
  ];

  for (const [words, value] of colors) {
    if (has(...words)) {
      color = value;
      break;
    }
  }

  const monster = has(
    "monster", "demon", "creature", "beast",
    "მონსტრი", "დემონი", "ურჩხული", "არსება"
  );

  return {
    type: monster ? "monster" : "human",
    color,
    darkColor: 0x292b3b,
    eyeColor: has("glowing eyes", "მანათობელი თვალები")
      ? 0x00ffff : 0xffffff,
    horns: has("horn", "რქა"),
    wings: has("wing", "ფრთა"),
    tail: has("tail", "კუდ"),
    spikes: has("spike", "ეკალ"),
    fourArms: has("four arms", "ოთხი ხელი")
  };
}

document.getElementById("generateCharacter").onclick = () => {
  const prompt = document.getElementById("characterPrompt").value.trim();

  if (!prompt) {
    status.textContent = "ჯერ აღწერე პერსონაჟი.";
    return;
  }

  currentConfig = interpretPrompt(prompt);
  createCharacter(currentConfig);
  motion = "idle";
  startTime = performance.now();

  status.textContent = "პერსონაჟი შეიქმნა!";
};

document.querySelectorAll("[data-motion]").forEach(button => {
  button.onclick = () => {
    motion = button.dataset.motion;
    startTime = performance.now();
    status.textContent = "ანიმაცია: " + motion;
  };
});

document.getElementById("saveCharacter").onclick = () => {
  if (!currentConfig) {
    status.textContent = "ჯერ შექმენი პერსონაჟი.";
    return;
  }

  const saved = JSON.parse(
    localStorage.getItem("aiStudioCharacters") || "[]"
  );

  saved.push({
    name: document.getElementById("characterPrompt").value,
    config: currentConfig,
    date: new Date().toISOString()
  });

  localStorage.setItem("aiStudioCharacters", JSON.stringify(saved));
  status.textContent = "პერსონაჟი შენახულია!";
};

document.getElementById("exportCharacter").onclick = () => {
  if (!currentConfig) {
    status.textContent = "ჯერ შექმენი პერსონაჟი.";
    return;
  }

  const data = {
    prompt: document.getElementById("characterPrompt").value,
    config: currentConfig,
    animation: motion
  };

  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "character-v2.json";
  a.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Drag to rotate
let dragging = false;
let previousX = 0;

canvas.addEventListener("pointerdown", event => {
  dragging = true;
  previousX = event.clientX;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", event => {
  if (!dragging) return;
  character.rotation.y += (event.clientX - previousX) * 0.01;
  previousX = event.clientX;
});

canvas.addEventListener("pointerup", () => dragging = false);
canvas.addEventListener("pointercancel", () => dragging = false);

function resize() {
  const width = canvas.clientWidth || 500;
  const height = canvas.clientHeight || 430;

  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

const observer = new ResizeObserver(resize);
observer.observe(canvas);
resize();

function animate() {
  requestAnimationFrame(animate);

  const t = (performance.now() - startTime) / 1000;
  const speed = motion === "run" ? 12 : 6;

  character.rotation.y += 0;

  if (motion === "idle") {
    character.position.y = Math.sin(t * 2) * 0.04;
    character.rotation.z = Math.sin(t) * 0.015;
  }

  if (motion === "walk" || motion === "run") {
    const swing = Math.sin(t * speed) * 0.55;

    parts.legs?.forEach((leg, i) => {
      leg.rotation.x = swing * (i === 0 ? 1 : -1);
    });

    parts.arms?.forEach((arm, i) => {
      arm.rotation.x = -swing * (i % 2 === 0 ? 1 : -1);
    });

    character.position.y = Math.abs(Math.sin(t * speed)) *
      (motion === "run" ? 0.14 : 0.07);
  }

  if (motion === "fly") {
    character.position.y = 0.35 + Math.sin(t * 3) * 0.12;

    parts.wings?.forEach(wing => {
      wing.group.rotation.z =
        wing.side * (0.5 + Math.sin(t * 10) * 0.35);
    });

    parts.arms?.forEach(arm => {
      arm.rotation.x = -0.3;
    });
  }

  if (parts.tail) {
    parts.tail.rotation.y = Math.sin(t * 3) * 0.35;
  }

  if (motion !== "fly") {
    parts.wings?.forEach(wing => {
      wing.group.rotation.z = wing.side * 0.15;
    });
  }

  renderer.render(scene, camera);
}

animate();
