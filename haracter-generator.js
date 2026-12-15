
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const style = document.createElement("style");
style.textContent = `
#characterStudio {
  background:#101522;color:white;padding:16px;
  border-radius:16px;margin:20px 0;font-family:Arial;
}
#characterStudio input {
  width:100%;box-sizing:border-box;padding:13px;
  border-radius:9px;border:1px solid #46516a;
  background:#202b40;color:white;margin:8px 0;
}
#characterStudio button {
  padding:12px;border:0;border-radius:9px;
  background:#7657ed;color:white;font-weight:bold;
  margin:5px;cursor:pointer;
}
#characterCanvas {
  width:100%;height:430px;display:block;
  background:#090e1b;border-radius:12px;
}
#characterStudio .info {color:#aebbd3;font-size:13px}
#characterStudio h2 {margin-top:0}
`;
document.head.appendChild(style);

const panel = document.createElement("section");
panel.id = "characterStudio";
panel.innerHTML = `
<h2>AI CHARACTER GENERATOR</h2>
<p class="info">Describe your human or monster. The generator will build a 3D character.</p>
<input id="characterPrompt"
placeholder="Example: A giant monster with four arms, wings and red glowing eyes">
<div>
<button id="generateCharacter">GENERATE CHARACTER</button>
<button id="saveCharacter">SAVE CHARACTER</button>
<button id="downloadCharacter">EXPORT JSON</button>
</div>
<canvas id="characterCanvas"></canvas>
<p id="characterStatus" class="info">Ready to create.</p>
<div id="characterLibrary"></div>
`;

const target =
  document.querySelector("#createPage") ||
  document.querySelector("main") ||
  document.body;

target.appendChild(panel);

const canvas = document.getElementById("characterCanvas");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090e1b);
scene.fog = new THREE.Fog(0x090e1b, 12, 30);

const camera = new THREE.PerspectiveCamera(
  45, 1, 0.1, 100
);
camera.position.set(5, 3, 8);
camera.lookAt(0, 1.5, 0);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

scene.add(new THREE.HemisphereLight(0xb9d5ff, 0x292039, 2));

const light = new THREE.DirectionalLight(0xffffff, 3);
light.position.set(5, 8, 5);
light.castShadow = true;
scene.add(light);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(8, 64),
  new THREE.MeshStandardMaterial({
    color: 0x18233b,
    roughness: 0.8
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.05;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(16, 32, 0x39476b, 0x202b42);
grid.position.y = -0.035;
scene.add(grid);

let character = new THREE.Group();
scene.add(character);

let savedCharacters = JSON.parse(
  localStorage.getItem("aiCharacters") || "[]"
);

let currentConfig = {};

function material(color, metalness = 0.1) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness
  });
}

function addSphere(parent, x, y, z, sx, sy, sz, mat) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addLimb(parent, a, b, radius, mat) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const direction = new THREE.Vector3().subVectors(end, start);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.75, radius, direction.length(), 16),
    mat
  );
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addWing(parent, side, mat) {
  const wing = new THREE.Group();
  wing.position.set(side * 0.38, 2.5, -0.1);
  wing.rotation.z = side * -0.25;

  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(side * 1.4, 0.8);
  shape.lineTo(side * 2.2, 0.3);
  shape.lineTo(side * 1.5, -0.7);
  shape.lineTo(side * 0.4, -0.5);
  shape.closePath();

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    mat
  );
  mesh.castShadow = true;
  wing.add(mesh);
  parent.add(wing);
}

function addHorn(parent, x, side, mat) {
  const horn = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.65, 12),
    mat
  );
  horn.position.set(x, 3.45, 0);
  horn.rotation.z = side * -0.35;
  horn.castShadow = true;
  parent.add(horn);
}

function createCharacter(config) {
  scene.remove(character);
  character = new THREE.Group();
  scene.add(character);

  const skin = material(config.color);
  const dark = material(config.darkColor);
  const eyeMat = new THREE.MeshStandardMaterial({
    color: config.eyeColor,
    emissive: config.eyeColor,
    emissiveIntensity: 2
  });

  const bodyHeight = config.big ? 1.4 : 1;

  // Body and chest
  addSphere(character, 0, 1.85, 0,
    0.65 * bodyHeight, 0.9 * bodyHeight, 0.38, skin);

  addSphere(character, 0, 2.45, 0,
    0.75 * bodyHeight, 0.48, 0.4, skin);

  // Head
  addSphere(character, 0, 3.05, 0,
    0.43, 0.5, 0.4, skin);

  // Eyes
  addSphere(character, -0.17, 3.12, 0.355,
    0.09, 0.075, 0.055, eyeMat);
  addSphere(character, 0.17, 3.12, 0.355,
    0.09, 0.075, 0.055, eyeMat);

  // Mouth
  addSphere(character, 0, 2.91, 0.38,
    0.17, 0.045, 0.035, dark);

  // Legs
  for (const side of [-1, 1]) {
    addLimb(character,
      [side * 0.3, 1.25, 0],
      [side * 0.35, 0.25, 0],
      0.19, skin
    );

    addSphere(character, side * 0.35, 0.15, 0.12,
      0.22, 0.12, 0.35, dark);
  }

  // Arms
  const armCount = config.fourArms ? 4 : 2;

  for (let i = 0; i < armCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const extra = i >= 2 ? -0.65 : 0;

    const shoulderY = 2.4 + extra;
    const elbowY = 1.75 + extra;
    const handY = 1.15 + extra;

    addLimb(character,
      [side * 0.55, shoulderY, 0],
      [side * 0.95, elbowY, 0],
      0.16, skin
    );

    addLimb(character,
      [side * 0.95, elbowY, 0],
      [side * 1.05, handY, 0],
      0.12, skin
    );

    addSphere(character, side * 1.05, handY, 0,
      0.15, 0.18, 0.14, dark);
  }

  // Monster horns
  if (config.horns) {
    addHorn(character, -0.28, -1, dark);
    addHorn(character, 0.28, 1, dark);
  }

  // Wings
  if (config.wings) {
    addWing(character, -1, dark);
    addWing(character, 1, dark);
  }

  // Tail
  if (config.tail) {
    addLimb(character,
      [0, 1.4, -0.2],
      [0, 0.9, -1.2],
      0.13, dark
    );
    addLimb(character,
      [0, 0.9, -1.2],
      [0.3, 1.1, -1.8],
      0.09, dark
    );
  }

  // Extra monster spikes
  if (config.spikes) {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.45, 8),
        dark
      );
      spike.position.set(0, 2.1 + i * 0.22, -0.4);
      spike.rotation.x = -0.5;
      character.add(spike);
    }
  }

  character.position.y = 0;
  currentConfig = config;
}

function interpretPrompt(prompt) {
  const p = prompt.toLowerCase();

  const monster =
    /monster|demon|creature|beast|მონსტრ|დემონ|არსებ/.test(p);

  const wings = /wing|ფრთ/.test(p);
  const horns = /horn|რქ/.test(p);
  const tail = /tail|კუდ/.test(p);
  const spikes = /spike|thorn|ეკალ/.test(p);
  const fourArms =
    /four arms|4 arms|four hands|ოთხი ხელი/.test(p);

  let color = monster ? 0x537b49 : 0xd9a77d;
  let darkColor = monster ? 0x202b28 : 0x303b55;
  let eyeColor = 0x55ccff;

  if (/red|წითელ/.test(p)) {
    color = 0x8e3434;
    eyeColor = 0xff2020;
  }

  if (/green|მწვანე/.test(p)) color = 0x39884b;
  if (/blue|ლურჯ/.test(p)) color = 0x3566bd;
  if (/black|შავ/.test(p)) color = 0x25252d;
  if (/purple|იასამნისფ/.test(p)) color = 0x783a9c;
  if (/gold|ოქროს/.test(p)) color = 0xc49b3d;

  return {
    type: monster ? "Monster" : "Human",
    color,
    darkColor,
    eyeColor,
    wings,
    horns,
    tail,
    spikes,
    fourArms,
    big: /giant|huge|large|გიგანტ|დიდი/.test(p)
  };
}

document.getElementById("generateCharacter")
.addEventListener("click", () => {
  const prompt = document.getElementById("characterPrompt").value.trim();

  if (!prompt) {
    alert("Please describe your character first.");
    return;
  }

  const config = interpretPrompt(prompt);
  createCharacter(config);

  document.getElementById("characterStatus").textContent =
    config.type + " generated successfully!";
});

document.getElementById("saveCharacter")
.addEventListener("click", () => {
  if (!currentConfig.type) {
    alert("Generate a character first.");
    return;
  }

  savedCharacters.push({
    name: document.getElementById("characterPrompt").value,
    config: currentConfig
  });

  localStorage.setItem(
    "aiCharacters",
    JSON.stringify(savedCharacters)
  );

  renderLibrary();
  document.getElementById("characterStatus").textContent =
    "Character saved!";
});

function renderLibrary() {
  const library = document.getElementById("characterLibrary");
  library.innerHTML = "<h3>MY CHARACTERS</h3>";

  savedCharacters.forEach((item, index) => {
    const button = document.createElement("button");
    button.textContent = item.name || "Character " + (index + 1);

    button.addEventListener("click", () => {
      createCharacter(item.config);
      document.getElementById("characterStatus").textContent =
        "Character loaded.";
    });

    library.appendChild(button);
  });
}

document.getElementById("downloadCharacter")
.addEventListener("click", () => {
  if (!currentConfig.type) {
    alert("Generate a character first.");
    return;
  }

  const blob = new Blob(
    [JSON.stringify({
      prompt: document.getElementById("characterPrompt").value,
      character: currentConfig
    }, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "my-character.json";
  a.click();
  URL.revokeObjectURL(url);
});

function resize() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  if (!width || !height) return;

  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

let dragging = false;
let lastX = 0;

canvas.addEventListener("pointerdown", e => {
  dragging = true;
  lastX = e.clientX;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointerup", () => {
  dragging = false;
});

canvas.addEventListener("pointermove", e => {
  if (!dragging) return;
  character.rotation.y += (e.clientX - lastX) * 0.01;
  lastX = e.clientX;
});

function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}

window.addEventListener("resize", resize);
resize();
renderLibrary();
animate();

// Initial sample character
createCharacter({
  type: "Human",
  color: 0xd9a77d,
  darkColor: 0x303b55,
  eyeColor: 0x55ccff,
  wings: false,
  horns: false,
  tail: false,
  spikes: false,
  fourArms: false,
  big: false
});
