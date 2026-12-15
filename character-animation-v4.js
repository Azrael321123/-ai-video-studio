
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* AI VIDEO STUDIO V4
   Advanced Character Animation
   Rigging + Facial Expressions + Multiple Characters
*/

const STORAGE_KEY = "aiStudioCharacters";

let scene, camera, renderer, clock;
let characters = [];
let selectedCharacter = null;
let animationMode = "idle";
let recording = false;
let recorder = null;
let recordedChunks = [];

function createPanel() {
  if (document.getElementById("characterV4Panel")) return;

  const panel = document.createElement("section");
  panel.id = "characterV4Panel";
  panel.style.cssText = `
    margin:20px auto;padding:16px;
    background:#151827;color:white;
    border-radius:16px;max-width:900px;
    font-family:Arial,sans-serif;
  `;

  panel.innerHTML = `
    <h2>🎬 Character Animation Studio V4</h2>
    <p>Advanced Rigging • Facial Expressions • Multiple Characters</p>

    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0">
      <button id="v4Add">➕ პერსონაჟის დამატება</button>
      <button id="v4Remove">🗑️ წაშლა</button>
      <button id="v4Idle">Idle</button>
      <button id="v4Walk">Walk</button>
      <button id="v4Run">Run</button>
      <button id="v4Fly">Fly</button>
    </div>

    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0">
      <button data-face="happy">😊 ბედნიერი</button>
      <button data-face="angry">😠 გაბრაზებული</button>
      <button data-face="sad">😢 მოწყენილი</button>
      <button data-face="surprised">😮 გაკვირვებული</button>
      <button data-face="neutral">😐 ჩვეულებრივი</button>
    </div>

    <label>პერსონაჟის მოძრაობის სიჩქარე</label>
    <input id="v4Speed" type="range" min="0.2" max="3" step="0.1" value="1" style="width:100%">

    <label>პირის მოძრაობა</label>
    <input id="v4Mouth" type="range" min="0" max="1" step="0.05" value="0" style="width:100%">

    <label>კამერა</label>
    <select id="v4Camera" style="padding:8px">
      <option value="normal">ჩვეულებრივი</option>
      <option value="close">ახლო ხედი</option>
      <option value="wide">ფართო ხედი</option>
    </select>

    <div id="v4Status" style="margin:10px 0;color:#9ee7ff">
      მზად არის
    </div>

    <div id="v4Canvas" style="
      width:100%;height:420px;
      background:#080b18;border-radius:12px;
      overflow:hidden;
    "></div>

    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      <button id="v4Record">⏺️ ჩაწერა</button>
      <button id="v4Stop">⏹️ შეჩერება და შენახვა</button>
    </div>
  `;

  const target =
    document.getElementById("createPage") ||
    document.querySelector("main") ||
    document.body;

  target.appendChild(panel);

  panel.querySelectorAll("button").forEach(button => {
    button.style.cssText = `
      padding:10px 13px;border:0;border-radius:8px;
      background:#39446d;color:white;font-weight:bold;
      cursor:pointer;
    `;
  });

  initializeV4(panel);
}

function initializeV4(panel) {
  const container = panel.querySelector("#v4Canvas");

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x10182d);
  scene.fog = new THREE.Fog(0x10182d, 12, 30);

  camera = new THREE.PerspectiveCamera(
    45, 1, 0.1, 100
  );
  camera.position.set(0, 3, 10);
  camera.lookAt(0, 1.5, 0);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.appendChild(renderer.domElement);

  const resize = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  new ResizeObserver(resize).observe(container);
  resize();

  scene.add(new THREE.HemisphereLight(0xb9d7ff, 0x252033, 2));

  const light = new THREE.DirectionalLight(0xffffff, 2.5);
  light.position.set(5, 9, 7);
  light.castShadow = true;
  scene.add(light);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({
      color: 0x222b43,
      roughness: 0.9
    })
  );

  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.03;
  floor.receiveShadow = true;
  scene.add(floor);

  clock = new THREE.Clock();

  panel.querySelector("#v4Add").onclick = addCharacter;
  panel.querySelector("#v4Remove").onclick = removeCharacter;

  panel.querySelector("#v4Idle").onclick = () => setAnimation("idle");
  panel.querySelector("#v4Walk").onclick = () => setAnimation("walk");
  panel.querySelector("#v4Run").onclick = () => setAnimation("run");
  panel.querySelector("#v4Fly").onclick = () => setAnimation("fly");

  panel.querySelectorAll("[data-face]").forEach(button => {
    button.onclick = () => setFace(button.dataset.face);
  });

  panel.querySelector("#v4Mouth").oninput = event => {
    if (selectedCharacter) {
      selectedCharacter.mouth.scale.y =
        0.2 + Number(event.target.value) * 2;
    }
  };

  panel.querySelector("#v4Speed").oninput = event => {
    if (selectedCharacter) {
      selectedCharacter.speed = Number(event.target.value);
    }
  };

  panel.querySelector("#v4Camera").onchange = event => {
    const mode = event.target.value;

    camera.position.z =
      mode === "close" ? 6 :
      mode === "wide" ? 14 : 10;

    camera.position.y =
      mode === "close" ? 2.5 : 3;

    camera.lookAt(0, 1.5, 0);
  };

  panel.querySelector("#v4Record").onclick = startRecording;
  panel.querySelector("#v4Stop").onclick = stopRecording;

  animate();
}

function makeMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.65
  });
}

function addPart(parent, geometry, material, position) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createRig(config = {}) {
  const root = new THREE.Group();

  const color = config.color || "#6b8cff";
  const dark = config.darkColor || "#26345d";
  const eyeColor = config.eyeColor || "#ffffff";

  const body = new THREE.Group();
  root.add(body);

  const torso = addPart(
    body,
    new THREE.CapsuleGeometry(0.48, 0.85, 6, 12),
    makeMaterial(color),
    [0, 1.65, 0]
  );

  const head = new THREE.Group();
  head.position.set(0, 2.65, 0);
  body.add(head);

  addPart(
    head,
    new THREE.SphereGeometry(0.58, 24, 16),
    makeMaterial(color),
    [0, 0, 0]
  );

  const eyes = [];

  [-0.2, 0.2].forEach(x => {
    const eye = addPart(
      head,
      new THREE.SphereGeometry(0.09, 12, 12),
      makeMaterial(eyeColor),
      [x, 0.08, 0.49]
    );

    eyes.push(eye);
  });

  const mouth = addPart(
    head,
    new THREE.SphereGeometry(0.13, 16, 12),
    makeMaterial(0x220b18),
    [0, -0.22, 0.52]
  );

  mouth.scale.set(1, 0.2, 0.25);

  const arms = [];
  [-1, 1].forEach(side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.55, 2.15, 0);
    body.add(pivot);

    addPart(
      pivot,
      new THREE.CapsuleGeometry(0.14, 0.65, 4, 8),
      makeMaterial(dark),
      [0, -0.42, 0]
    );

    arms.push(pivot);
  });

  const legs = [];
  [-1, 1].forEach(side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.23, 1.05, 0);
    body.add(pivot);

    addPart(
      pivot,
      new THREE.CapsuleGeometry(0.17, 0.7, 4, 8),
      makeMaterial(dark),
      [0, -0.45, 0]
    );

    legs.push(pivot);
  });

  const wings = [];

  if (config.wings) {
    [-1, 1].forEach(side => {
      const wing = addPart(
        body,
        new THREE.BoxGeometry(0.9, 0.12, 0.55),
        makeMaterial(0x8a9fff),
        [side * 0.8, 2.3, -0.2]
      );

      wing.userData.side = side;
      wings.push(wing);
    });
  }

  if (config.horns) {
    [-1, 1].forEach(side => {
      const horn = addPart(
        head,
        new THREE.ConeGeometry(0.12, 0.55, 10),
        makeMaterial(dark),
        [side * 0.3, 0.55, 0]
      );

      horn.rotation.z = side * -0.25;
    });
  }

  if (config.tail) {
    const tail = addPart(
      body,
      new THREE.CapsuleGeometry(0.09, 0.8, 4, 8),
      makeMaterial(dark),
      [0, 1.2, -0.65]
    );

    tail.rotation.x = 1.2;
    root.userData.tail = tail;
  }

  root.userData.rig = {
    body,
    head,
    arms,
    legs,
    wings,
    eyes,
    mouth
  };

  root.userData.speed = 1;
  root.userData.phase = Math.random() * 6;

  return root;
}

function addCharacter() {
  const saved = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
  );

  const config = saved.length
    ? saved[saved.length - 1]
    : {};

  const character = createRig(config);

  const index = characters.length;
  character.position.x = (index % 3 - 1) * 2.5;
  character.position.z = Math.floor(index / 3) * -1.5;

  scene.add(character);
  characters.push(character);
  selectedCharacter = character;

  setStatus("პერსონაჟი დაემატა. სცენაში: " + characters.length);
}

function removeCharacter() {
  if (!selectedCharacter) return;

  scene.remove(selectedCharacter);
  characters = characters.filter(
    character => character !== selectedCharacter
  );

  selectedCharacter = characters.length
    ? characters[characters.length - 1]
    : null;

  setStatus("პერსონაჟი წაიშალა");
}

function setAnimation(mode) {
  animationMode = mode;
  setStatus("მოძრაობა: " + mode.toUpperCase());
}

function setFace(face) {
  if (!selectedCharacter) {
    setStatus("ჯერ დაამატე პერსონაჟი");
    return;
  }

  const rig = selectedCharacter.userData.rig;

  const settings = {
    happy: { eye: 1.15, mouth: 1.8, tilt: -0.1 },
    angry: { eye: 0.75, mouth: 0.5, tilt: 0.12 },
    sad: { eye: 0.7, mouth: 0.6, tilt: 0.18 },
    surprised: { eye: 1.5, mouth: 2.3, tilt: 0 },
    neutral: { eye: 1, mouth: 0.2, tilt: 0 }
  };

  const expression = settings[face];

  rig.eyes.forEach(eye => {
    eye.scale.y = expression.eye;
  });

  rig.mouth.scale.y = expression.mouth;
  rig.head.rotation.z = expression.tilt;

  setStatus("სახის ემოცია: " + face);
}

function animate() {
  requestAnimationFrame(animate);

  const time = clock.getElapsedTime();

  characters.forEach(character => {
    const rig = character.userData.rig;
    const speed = character.userData.speed || 1;
    const phase = time * speed * 3 + character.userData.phase;

    rig.arms.forEach((arm, index) => {
      const side = index === 0 ? 1 : -1;

      if (animationMode === "walk") {
        arm.rotation.x = Math.sin(phase) * 0.55 * side;
      } else if (animationMode === "run") {
        arm.rotation.x = Math.sin(phase * 1.7) * 0.9 * side;
      } else {
        arm.rotation.x = 0;
      }
    });

    rig.legs.forEach((leg, index) => {
      const side = index === 0 ? 1 : -1;

      if (animationMode === "walk") {
        leg.rotation.x = Math.sin(phase) * 0.55 * side;
      } else if (animationMode === "run") {
        leg.rotation.x = Math.sin(phase * 1.7) * 0.9 * side;
      } else {
        leg.rotation.x = 0;
      }
    });

    rig.wings.forEach((wing, index) => {
      const side = wing.userData.side;

      wing.rotation.z =
        animationMode === "fly"
          ? Math.sin(phase * 3) * 0.8 * side
          : 0.1 * side;
    });

    if (animationMode === "fly") {
      character.position.y =
        0.4 + Math.sin(phase * 2) * 0.2;
    } else {
      character.position.y =
        Math.sin(time * 2 + character.userData.phase) * 0.04;
    }

    if (animationMode === "idle") {
      rig.body.rotation.y =
        Math.sin(time * 0.6 + character.userData.phase) * 0.08;
    } else {
      rig.body.rotation.y = 0;
    }
  });

  renderer.render(scene, camera);
}

function setStatus(message) {
  const status = document.getElementById("v4Status");
  if (status) status.textContent = message;
}

function startRecording() {
  if (recording || !renderer) return;

  const stream = renderer.domElement.captureStream(30);

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";

  recorder = new MediaRecorder(stream, { mimeType });
  recordedChunks = [];

  recorder.ondataavailable = event => {
    if (event.data.size > 0) {
      recordedChunks.push(event.data);
    }
  };

  recorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "AI-Video-Studio-V4.webm";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("ვიდეო შენახულია");
  };

  recorder.start();
  recording = true;
  setStatus("მიმდინარეობს ჩაწერა...");
}

function stopRecording() {
  if (!recording || !recorder) return;

  recorder.stop();
  recording = false;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", createPanel);
} else {
  createPanel();
}
