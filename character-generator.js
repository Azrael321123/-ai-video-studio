
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* =====================================
   AI VIDEO STUDIO — CHARACTER GENERATOR
   VERSION 1.0
===================================== */

const style = document.createElement("style");

style.textContent = `
#characterStudio {
  background: #101321;
  color: white;
  padding: 18px;
  border-radius: 16px;
  margin: 20px 0;
  font-family: Arial, sans-serif;
}
#characterStudio h2 { margin-top: 0; }
#characterPrompt {
  width: 100%;
  box-sizing: border-box;
  padding: 13px;
  border-radius: 9px;
  border: 1px solid #444;
  background: #20263a;
  color: white;
  font-size: 15px;
  margin-bottom: 10px;
}
#characterStudio button {
  padding: 11px 15px;
  border: 0;
  border-radius: 8px;
  background: #7957ff;
  color: white;
  margin: 4px;
  cursor: pointer;
}
#characterCanvas {
  width: 100%;
  height: 430px;
  display: block;
  border-radius: 12px;
  background: #080b16;
  touch-action: pan-y;
}
#characterStatus {
  color: #b8b9ce;
  margin-top: 10px;
}
`;

document.head.appendChild(style);

const panel = document.createElement("section");
panel.id = "characterStudio";

panel.innerHTML = `
  <h2>3D Character Generator</h2>
  <p>აღწერე პერსონაჟი და შექმენი მისი 3D მოდელი.</p>

  <input
    id="characterPrompt"
    placeholder="მაგ: მაღალი წითელი მონსტრი რქებით და ფრთებით"
  >

  <button id="generateCharacter">შექმნა</button>
  <button id="saveCharacter">შენახვა</button>
  <button id="exportCharacter">JSON ექსპორტი</button>

  <canvas id="characterCanvas"></canvas>

  <p id="characterStatus">მზად არის პერსონაჟის შესაქმნელად.</p>
`;

const target =
  document.querySelector("#createPage") ||
  document.querySelector("main") ||
  document.body;

target.appendChild(panel);

const canvas = document.getElementById("characterCanvas");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b16);

const camera = new THREE.PerspectiveCamera(
  45,
  1,
  0.1,
  100
);

camera.position.set(0, 2, 8);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

scene.add(new THREE.HemisphereLight(0xffffff, 0x303050, 2));

const light = new THREE.DirectionalLight(0xffffff, 3);
light.position.set(4, 7, 5);
scene.add(light);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(3, 48),
  new THREE.MeshStandardMaterial({
    color: 0x20243a,
    roughness: 0.8
  })
);

floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.55;
scene.add(floor);

const character = new THREE.Group();
scene.add(character);

let currentConfig = {};
let dragging = false;
let previousX = 0;

function material(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.65
  });
}

function sphere(parent, x, y, z, sx, sy, sz, mat) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 18),
    mat
  );

  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);

  return mesh;
}

function cylinder(parent, x, y, z, radius, height, mat) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 16),
    mat
  );

  mesh.position.set(x, y, z);
  parent.add(mesh);

  return mesh;
}

function horn(parent, x, y, z, mat) {
  const mesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.65, 12),
    mat
  );

  mesh.position.set(x, y, z);
  mesh.rotation.z = x > 0 ? -0.35 : 0.35;
  parent.add(mesh);
}

function makeCharacter(config) {
  character.clear();

  const bodyMat = material(config.color);
  const darkMat = material(config.darkColor);
  const eyeMat = material(0xffffff);
  const blackMat = material(0x080808);

  const human = config.type === "human";

  // Body
  sphere(character, 0, 0, 0, 0.72, 1, 0.42, bodyMat);

  // Head
  sphere(
    character,
    0,
    1.25,
    0,
    human ? 0.42 : 0.58,
    human ? 0.5 : 0.55,
    0.45,
    bodyMat
  );

  // Eyes
  for (const side of [-1, 1]) {
    sphere(character, side * 0.19, 1.34, 0.39, 0.09, 0.12, 0.07, eyeMat);
    sphere(character, side * 0.19, 1.34, 0.45, 0.045, 0.07, 0.035, blackMat);
  }

  // Arms
  for (const side of [-1, 1]) {
    const arm = cylinder(
      character,
      side * 0.88,
      0.05,
      0,
      human ? 0.16 : 0.22,
      1.05,
      bodyMat
    );

    arm.rotation.z = side * -0.25;

    sphere(character, side * 0.91, -0.52, 0, 0.2, 0.2, 0.2, darkMat);
  }

  // Legs
  for (const side of [-1, 1]) {
    cylinder(
      character,
      side * 0.32,
      -1.05,
      0,
      0.22,
      0.85,
      darkMat
    );

    sphere(
      character,
      side * 0.32,
      -1.48,
      0.12,
      0.25,
      0.14,
      0.35,
      darkMat
    );
  }

  // Monster horns
  if (config.horns) {
    horn(character, -0.36, 1.78, 0, darkMat);
    horn(character, 0.36, 1.78, 0, darkMat);
  }

  // Wings
  if (config.wings) {
    for (const side of [-1, 1]) {
      const wing = sphere(
        character,
        side * 1.05,
        0.75,
        -0.25,
        0.65,
        0.85,
        0.12,
        darkMat
      );

      wing.rotation.z = side * -0.5;
    }
  }

  // Tail
  if (config.tail) {
    const tail = cylinder(
      character,
      0,
      -0.45,
      -0.75,
      0.13,
      1.1,
      darkMat
    );

    tail.rotation.x = Math.PI / 2;
    tail.rotation.z = -0.6;
  }

  // Spikes
  if (config.spikes) {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.4, 10),
        darkMat
      );

      spike.position.set(0, 0.3 + i * 0.23, -0.4);
      character.add(spike);
    }
  }

  // Four arms
  if (config.fourArms) {
    for (const side of [-1, 1]) {
      const arm = cylinder(
        character,
        side * 0.85,
        -0.45,
        0,
        0.17,
        0.85,
        bodyMat
      );

      arm.rotation.z = side * -0.3;
    }
  }
}

function interpretPrompt(prompt) {
  const p = prompt.toLowerCase();

  const monsterWords = [
    "monster", "demon", "creature", "beast",
    "მონსტრი", "დემონი", "არსება", "ურჩხული"
  ];

  const colorMap = [
    { words: ["red", "წითელი"], color: 0xc62828 },
    { words: ["green", "მწვანე"], color: 0x278b45 },
    { words: ["blue", "ლურჯი"], color: 0x2468c7 },
    { words: ["black", "შავი"], color: 0x252535 },
    { words: ["purple", "იისფერი"], color: 0x7836a8 },
    { words: ["gold", "ოქროსფერი"], color: 0xd6a52c }
  ];

  let color = 0x8b91ad;

  for (const item of colorMap) {
    if (item.words.some(word => p.includes(word))) {
      color = item.color;
      break;
    }
  }

  const monster = monsterWords.some(word => p.includes(word));

  return {
    type: monster ? "monster" : "human",
    color,
    darkColor: 0x292b3b,
    horns: /horn|რქა|რქებით/.test(p),
    wings: /wing|ფრთა|ფრთებით/.test(p),
    tail: /tail|კუდი|კუდით/.test(p),
    spikes: /spike|ეკალი|ეკლებით/.test(p),
    fourArms: /four arms|ოთხი ხელი/.test(p)
  };
}

function resize() {
  const width = canvas.clientWidth || 500;
  const height = canvas.clientHeight || 430;

  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
resize();

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

animate();

document.getElementById("generateCharacter").onclick = () => {
  const prompt = document.getElementById("characterPrompt").value.trim();

  if (!prompt) {
    document.getElementById("characterStatus").textContent =
      "ჯერ აღწერე პერსონაჟი.";
    return;
  }

  currentConfig = interpretPrompt(prompt);
  makeCharacter(currentConfig);

  document.getElementById("characterStatus").textContent =
    "პერსონაჟი შეიქმნა 3D სივრცეში.";
};

document.getElementById("saveCharacter").onclick = () => {
  if (!Object.keys(currentConfig).length) {
    alert("ჯერ შექმენი პერსონაჟი.");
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

  document.getElementById("characterStatus").textContent =
    "პერსონაჟი შენახულია.";
};

document.getElementById("exportCharacter").onclick = () => {
  if (!Object.keys(currentConfig).length) {
    alert("ჯერ შექმენი პერსონაჟი.");
    return;
  }

  const data = {
    prompt: document.getElementById("characterPrompt").value,
    config: currentConfig
  };

  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "character.json";
  a.click();

  URL.revokeObjectURL(url);
};

canvas.addEventListener("pointerdown", event => {
  dragging = true;
  previousX = event.clientX;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", event => {
  if (!dragging) return;

  const movement = event.clientX - previousX;
  character.rotation.y += movement * 0.01;
  previousX = event.clientX;
});

canvas.addEventListener("pointerup", () => {
  dragging = false;
});

canvas.addEventListener("pointercancel", () => {
  dragging = false;
});
