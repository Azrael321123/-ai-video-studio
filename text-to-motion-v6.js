
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* AI VIDEO STUDIO V6
   Text-to-Motion Engine
*/

let scene, camera, renderer, clock;
let character = null;
let animationFrame = null;
let actions = [];
let currentAction = null;
let actionStart = 0;
let actionIndex = 0;
let playing = false;

const panelId = "textToMotionV6";

function createV6Panel() {
  if (document.getElementById(panelId)) return;

  const panel = document.createElement("section");
  panel.id = panelId;

  panel.style.cssText = `
    margin:20px auto;
    padding:16px;
    max-width:900px;
    background:#111827;
    color:white;
    border-radius:16px;
    font-family:Arial,sans-serif;
  `;

  panel.innerHTML = `
    <h2>🎬 Text-to-Motion Engine V6</h2>
    <p>მართე პერსონაჟის მოძრაობა ტექსტური ბრძანებებით.</p>

    <textarea id="v6Prompt" rows="4"
      placeholder="მაგ: walk forward, wave hand, turn around, jump"
      style="width:100%;box-sizing:border-box;padding:12px;
      border-radius:9px;background:#202b42;color:white;
      border:1px solid #53658b;font-size:15px"></textarea>

    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">
      <button id="v6Generate">✨ მოძრაობის შექმნა</button>
      <button id="v6Play">▶️ შესრულება</button>
      <button id="v6Pause">⏸ შეჩერება</button>
      <button id="v6Reset">↺ თავიდან</button>
    </div>

    <h3>სწრაფი ბრძანებები</h3>
    <div style="display:flex;gap:7px;flex-wrap:wrap">
      <button data-command="walk forward">Walk</button>
      <button data-command="run fast">Run</button>
      <button data-command="jump">Jump</button>
      <button data-command="wave hand">Wave</button>
      <button data-command="dance">Dance</button>
      <button data-command="turn around">Turn</button>
    </div>

    <div id="v6Status" style="margin:14px 0;color:#8deaff">
      მზად არის
    </div>

    <div id="v6Timeline" style="
      min-height:45px;padding:10px;background:#202b42;
      border-radius:9px;margin-bottom:12px">
      მოძრაობები ჯერ არ არის შექმნილი.
    </div>

    <div id="v6Canvas" style="
      width:100%;height:430px;
      background:#080d1c;border-radius:12px;overflow:hidden">
    </div>

    <p style="font-size:12px;color:#9ca9c5">
      V6 იყენებს ტექსტური ბრძანებების ამოცნობის წესებზე დაფუძნებულ
      სისტემას და არა გარე AI სერვისს.
    </p>
  `;

  const target =
    document.getElementById("createPage") ||
    document.querySelector("main") ||
    document.body;

  target.appendChild(panel);

  panel.querySelectorAll("button").forEach(button => {
    button.style.cssText = `
      padding:10px 13px;border:0;border-radius:8px;
      background:#394a79;color:white;font-weight:bold;
      margin:3px;cursor:pointer;
    `;
  });

  initializeV6(panel);
}

function initializeV6(panel) {
  const container = panel.querySelector("#v6Canvas");

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111a31);
  scene.fog = new THREE.Fog(0x111a31, 12, 30);

  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 2.8, 8);
  camera.lookAt(0, 1.5, 0);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true
  });

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  new ResizeObserver(resize).observe(container);
  resize();

  scene.add(new THREE.HemisphereLight(0xffffff, 0x303050, 2));

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(4, 8, 6);
  light.castShadow = true;
  scene.add(light);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x28334d })
  );

  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.04;
  floor.receiveShadow = true;
  scene.add(floor);

  clock = new THREE.Clock();

  createCharacter();

  panel.querySelector("#v6Generate").onclick = generateMotion;
  panel.querySelector("#v6Play").onclick = playMotion;
  panel.querySelector("#v6Pause").onclick = pauseMotion;
  panel.querySelector("#v6Reset").onclick = resetMotion;

  panel.querySelectorAll("[data-command]").forEach(button => {
    button.onclick = () => {
      panel.querySelector("#v6Prompt").value = button.dataset.command;
      generateMotion();
    };
  });

  animate();
}

function material(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
}

function makePart(parent, geometry, color, position) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createCharacter() {
  if (character) scene.remove(character.root);

  const root = new THREE.Group();

  const body = new THREE.Group();
  root.add(body);

  const hips = new THREE.Group();
  hips.position.y = 1.05;
  body.add(hips);

  const torso = new THREE.Group();
  hips.add(torso);

  makePart(
    torso,
    new THREE.CapsuleGeometry(0.38, 0.8, 6, 12),
    0x638cff,
    [0, 0.65, 0]
  );

  const head = new THREE.Group();
  head.position.y = 1.65;
  torso.add(head);

  makePart(
    head,
    new THREE.SphereGeometry(0.4, 20, 16),
    0xffc69c,
    [0, 0.25, 0]
  );

  const eyes = [-0.14, 0.14];

  eyes.forEach(x => {
    makePart(
      head,
      new THREE.SphereGeometry(0.045, 10, 10),
      0x17233d,
      [x, 0.3, 0.36]
    );
  });

  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.48, 1.25, 0);
    torso.add(pivot);

    makePart(
      pivot,
      new THREE.CapsuleGeometry(0.13, 0.55, 4, 10),
      0x638cff,
      [0, -0.35, 0]
    );

    const elbow = new THREE.Group();
    elbow.position.y = -0.65;
    pivot.add(elbow);

    makePart(
      elbow,
      new THREE.CapsuleGeometry(0.11, 0.45, 4, 10),
      0xffc69c,
      [0, -0.28, 0]
    );

    return { pivot, elbow };
  }

  function makeLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.85, 0);
    hips.add(pivot);

    makePart(
      pivot,
      new THREE.CapsuleGeometry(0.15, 0.65, 4, 10),
      0x344c88,
      [0, -0.38, 0]
    );

    const knee = new THREE.Group();
    knee.position.y = -0.75;
    pivot.add(knee);

    makePart(
      knee,
      new THREE.CapsuleGeometry(0.12, 0.45, 4, 10),
      0x638cff,
      [0, -0.28, 0]
    );

    makePart(
      knee,
      new THREE.BoxGeometry(0.25, 0.14, 0.4),
      0x222222,
      [0, -0.6, 0.1]
    );

    return { pivot, knee };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  scene.add(root);

  character = {
    root,
    body,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg
  };
}

function parseCommand(text) {
  const t = text.toLowerCase().trim();

  if (
    t.includes("walk") ||
    t.includes("სიარულ") ||
    t.includes("იარე")
  ) {
    return "walk";
  }

  if (
    t.includes("run") ||
    t.includes("სირბილ") ||
    t.includes("ირბინე")
  ) {
    return "run";
  }

  if (
    t.includes("jump") ||
    t.includes("ხტუნ") ||
    t.includes("ახტი")
  ) {
    return "jump";
  }

  if (
    t.includes("wave") ||
    t.includes("hand") ||
    t.includes("დაქნევ") ||
    t.includes("ხელი")
  ) {
    return "wave";
  }

  if (
    t.includes("dance") ||
    t.includes("ცეკვ")
  ) {
    return "dance";
  }

  if (
    t.includes("turn") ||
    t.includes("rotate") ||
    t.includes("შემობრუნ")
  ) {
    return "turn";
  }

  return "idle";
}

function generateMotion() {
  const input = document.getElementById("v6Prompt");
  const text = input.value.trim();

  if (!text) {
    setStatus("ჩაწერე მოძრაობის ბრძანება.");
    return;
  }

  const parts = text
    .split(/,| then | and then | შემდეგ | და /i)
    .map(item => item.trim())
    .filter(Boolean);

  actions = parts.map(parseCommand);

  actionIndex = 0;
  currentAction = null;
  playing = false;

  const timeline = document.getElementById("v6Timeline");

  timeline.innerHTML = actions.map((action, index) => `
    <div style="padding:5px;border-bottom:1px solid #394a79">
      ${index + 1}. ${action.toUpperCase()}
    </div>
  `).join("");

  setStatus(actions.length + " მოძრაობა შეიქმნა.");
}

function playMotion() {
  if (!actions.length) {
    generateMotion();
  }

  if (!actions.length) return;

  playing = true;
  actionIndex = 0;
  currentAction = null;
  actionStart = clock.getElapsedTime();

  setStatus("მოძრაობების შესრულება...");
}

function pauseMotion() {
  playing = false;
  setStatus("შეჩერებულია.");
}

function resetMotion() {
  playing = false;
  actionIndex = 0;
  currentAction = null;

  createCharacter();

  setStatus("პერსონაჟი საწყის პოზიციაზე დაბრუნდა.");
}

function runAction(type, time, elapsed) {
  const c = character;
  const phase = elapsed * 5;

  // Reset default rotations
  c.leftArm.pivot.rotation.set(0, 0, 0);
  c.rightArm.pivot.rotation.set(0, 0, 0);
  c.leftLeg.pivot.rotation.set(0, 0, 0);
  c.rightLeg.pivot.rotation.set(0, 0, 0);

  c.leftArm.elbow.rotation.set(0, 0, 0);
  c.rightArm.elbow.rotation.set(0, 0, 0);

  c.body.rotation.set(0, 0, 0);

  if (type === "walk" || type === "run") {
    const speed = type === "run" ? 11 : 5;
    const amount = type === "run" ? 0.85 : 0.5;
    const swing = Math.sin(phase * speed / 5) * amount;

    c.leftLeg.pivot.rotation.x = swing;
    c.rightLeg.pivot.rotation.x = -swing;

    c.leftArm.pivot.rotation.x = -swing * 0.8;
    c.rightArm.pivot.rotation.x = swing * 0.8;

    c.hips.position.y = 1.05 + Math.abs(Math.sin(phase * speed / 5)) * 0.08;

    if (type === "walk") {
      c.root.position.z = -elapsed * 0.7;
    } else {
      c.root.position.z = -elapsed * 1.5;
    }
  }

  if (type === "jump") {
    c.root.position.y = Math.max(0, Math.sin(elapsed * 4) * 1.1);
    c.leftArm.pivot.rotation.z = 0.8;
    c.rightArm.pivot.rotation.z = -0.8;
  }

  if (type === "wave") {
    c.rightArm.pivot.rotation.z = -1.8;
    c.rightArm.elbow.rotation.x = Math.sin(phase * 3) * 0.8;
    c.head.rotation.z = Math.sin(phase) * 0.08;
  }

  if (type === "dance") {
    c.hips.rotation.y = Math.sin(phase * 2) * 0.5;
    c.leftArm.pivot.rotation.z = Math.sin(phase * 2) * 0.9;
    c.rightArm.pivot.rotation.z = -Math.sin(phase * 2) * 0.9;
    c.leftLeg.pivot.rotation.x = Math.sin(phase * 2) * 0.4;
    c.rightLeg.pivot.rotation.x = -Math.sin(phase * 2) * 0.4;
  }

  if (type === "turn") {
    c.root.rotation.y = elapsed * 2.5;
  }
}

function updateMotion() {
  if (!playing || !actions.length) return;

  const now = clock.getElapsedTime();

  if (currentAction === null) {
    currentAction = actions[actionIndex];
    actionStart = now;
  }

  const elapsed = now - actionStart;

  runAction(currentAction, now, elapsed);

  const duration = currentAction === "turn" ? 2 : 3;

  if (elapsed >= duration) {
    actionIndex++;
    currentAction = null;

    if (actionIndex >= actions.length) {
      playing = false;
      setStatus("ყველა მოძრაობა დასრულდა!");
    }
  }
}

function animate() {
  animationFrame = requestAnimationFrame(animate);

  if (playing) {
    updateMotion();
  }

  renderer.render(scene, camera);
}

function setStatus(message) {
  const status = document.getElementById("v6Status");
  if (status) status.textContent = message;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", createV6Panel);
} else {
  createV6Panel();
}
