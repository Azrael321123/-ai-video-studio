
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  if (document.getElementById("advancedMotionV7")) return;

  const page = document.getElementById("createPage") || document.body;

  const panel = document.createElement("section");
  panel.id = "advancedMotionV7";
  panel.style.cssText = `
    background:#151525;color:white;padding:18px;
    margin:20px 0;border-radius:16px;
    font-family:Arial,sans-serif;
  `;

  panel.innerHTML = `
    <h2>Advanced Motion System V7</h2>
    <p>Advanced character movement controls</p>

    <textarea id="v7Prompt"
      placeholder="მაგ: walk, wave, jump, turn"
      style="width:100%;height:65px;padding:10px;
      border-radius:8px;"></textarea>

    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;">
      <button data-motion="idle">Idle</button>
      <button data-motion="walk">Walk</button>
      <button data-motion="run">Run</button>
      <button data-motion="jump">Jump</button>
      <button data-motion="dance">Dance</button>
      <button data-motion="wave">Wave</button>
    </div>

    <label>Movement speed: <span id="v7SpeedValue">1</span></label>
    <input id="v7Speed" type="range" min="0.3" max="3"
      step="0.1" value="1" style="width:100%;">

    <label>Body tilt</label>
    <input id="v7Tilt" type="range" min="-0.8" max="0.8"
      step="0.05" value="0" style="width:100%;">

    <label>Head rotation</label>
    <input id="v7Head" type="range" min="-1" max="1"
      step="0.05" value="0" style="width:100%;">

    <button id="v7Play">Play sequence</button>
    <button id="v7Stop">Stop</button>
    <button id="v7Reset">Reset</button>

    <div id="v7Status" style="margin:12px 0;">
      Ready
    </div>

    <div id="v7Canvas"
      style="width:100%;height:420px;background:#080817;
      border-radius:12px;overflow:hidden;"></div>
  `;

  page.appendChild(panel);

  panel.querySelectorAll("button").forEach(button => {
    button.style.cssText = `
      padding:10px 14px;border:0;border-radius:8px;
      background:#6546dc;color:white;font-weight:bold;
      margin:3px;cursor:pointer;
    `;
  });

  const container = panel.querySelector("#v7Canvas");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080817);

  const camera = new THREE.PerspectiveCamera(
    45, 1, 0.1, 100
  );
  camera.position.set(0, 2, 7);

  const renderer = new THREE.WebGLRenderer({
    antialias: true
  });

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x343355, 2));

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(3, 5, 5);
  scene.add(light);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3, 48),
    new THREE.MeshStandardMaterial({
      color: 0x252545,
      roughness: 0.8
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.4;
  scene.add(floor);

  const material = new THREE.MeshStandardMaterial({
    color: 0x7955ff,
    roughness: 0.55
  });

  const skin = new THREE.MeshStandardMaterial({
    color: 0xffc49b
  });

  const root = new THREE.Group();
  scene.add(root);

  const torso = new THREE.Group();
  root.add(torso);

  function part(parent, geometry, mat, x, y, z) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  part(torso, new THREE.BoxGeometry(0.9, 1.2, 0.45),
    material, 0, 0.25, 0);

  const head = new THREE.Group();
  head.position.set(0, 1.05, 0);
  torso.add(head);

  part(head, new THREE.SphereGeometry(0.38, 24, 24),
    skin, 0, 0.25, 0);

  part(head, new THREE.SphereGeometry(0.055, 12, 12),
    new THREE.MeshBasicMaterial({color:0x111111}),
    -0.13, 0.3, 0.34);

  part(head, new THREE.SphereGeometry(0.055, 12, 12),
    new THREE.MeshBasicMaterial({color:0x111111}),
    0.13, 0.3, 0.34);

  const arms = [];
  const legs = [];

  function createLimb(x, y, length, parent, isArm) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    parent.add(pivot);

    const limbMaterial = isArm ? skin : material;

    part(pivot,
      new THREE.CapsuleGeometry(0.13, length - 0.2, 4, 8),
      limbMaterial, 0, -length / 2, 0);

    if (isArm) {
      part(pivot, new THREE.SphereGeometry(0.13, 12, 12),
        skin, 0, -length, 0);
      arms.push(pivot);
    } else {
      legs.push(pivot);
    }

    return pivot;
  }

  createLimb(-0.55, 0.65, 0.9, torso, true);
  createLimb(0.55, 0.65, 0.9, torso, true);
  createLimb(-0.25, -0.35, 0.95, torso, false);
  createLimb(0.25, -0.35, 0.95, torso, false);

  const clock = new THREE.Clock();

  let motion = "idle";
  let sequence = [];
  let sequenceIndex = 0;
  let elapsed = 0;
  let playing = true;
  let speed = 1;

  function setMotion(name) {
    motion = name;
    elapsed = 0;
    panel.querySelector("#v7Status").textContent =
      "Motion: " + name;
  }

  function parseSequence() {
    const text = panel.querySelector("#v7Prompt")
      .value.toLowerCase();

    const commands = [
      "walk", "run", "jump", "dance", "wave", "idle"
    ];

    sequence = commands.filter(command =>
      text.includes(command)
    );

    if (!sequence.length) sequence = ["idle"];

    sequenceIndex = 0;
    setMotion(sequence[0]);
    playing = true;
  }

  panel.querySelectorAll("[data-motion]").forEach(button => {
    button.addEventListener("click", () => {
      setMotion(button.dataset.motion);
      playing = true;
    });
  });

  panel.querySelector("#v7Play").onclick = parseSequence;

  panel.querySelector("#v7Stop").onclick = () => {
    playing = false;
    setMotion("idle");
  };

  panel.querySelector("#v7Reset").onclick = () => {
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    arms.forEach(a => a.rotation.set(0, 0, 0));
    legs.forEach(a => a.rotation.set(0, 0, 0));
    sequenceIndex = 0;
    elapsed = 0;
    setMotion("idle");
  };

  panel.querySelector("#v7Speed").oninput = event => {
    speed = Number(event.target.value);
    panel.querySelector("#v7SpeedValue").textContent =
      speed.toFixed(1);
  };

  function resize() {
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 420;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    if (playing) elapsed += dt * speed;

    const t = elapsed * 4;

    torso.rotation.z = Math.sin(t) * 0.04;
    head.rotation.z =
      Number(panel.querySelector("#v7Head").value);

    torso.rotation.x =
      Number(panel.querySelector("#v7Tilt").value);

    arms.forEach(a => a.rotation.set(0, 0, 0));
    legs.forEach(a => a.rotation.set(0, 0, 0));

    if (motion === "walk" || motion === "run") {
      const amount = motion === "run" ? 0.9 : 0.55;
      arms[0].rotation.x = Math.sin(t) * amount;
      arms[1].rotation.x = -Math.sin(t) * amount;
      legs[0].rotation.x = -Math.sin(t) * amount;
      legs[1].rotation.x = Math.sin(t) * amount;
      root.position.y = Math.abs(Math.sin(t * 2)) * 0.08;
    }

    if (motion === "jump") {
      root.position.y = Math.abs(Math.sin(t)) * 1.2;
    }

    if (motion === "wave") {
      arms[1].rotation.z = -2.2;
      arms[1].rotation.x = Math.sin(t * 2) * 0.5;
    }

    if (motion === "dance") {
      arms[0].rotation.z = Math.sin(t) * 1.2;
      arms[1].rotation.z = -Math.sin(t) * 1.2;
      legs[0].rotation.x = Math.sin(t) * 0.7;
      legs[1].rotation.x = -Math.sin(t) * 0.7;
      root.rotation.y = Math.sin(t * 0.5) * 0.5;
    }

    if (playing && sequence.length &&
        elapsed > 3 && sequenceIndex < sequence.length - 1) {
      sequenceIndex++;
      elapsed = 0;
      setMotion(sequence[sequenceIndex]);
    }

    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener("resize", resize);
  animate();

  console.log("Advanced Motion System V7 loaded");
})();
