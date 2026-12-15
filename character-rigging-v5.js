
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* AI VIDEO STUDIO V5
   Real 3D Skeleton Rigging
*/

let scene, camera, renderer, clock;
let skeletonModel = null;
let animationMode = "idle";
let recording = false;
let recorder = null;
let chunks = [];

const panelId = "characterRiggingV5";

function createV5Panel() {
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
    <h2>🦴 Character Rigging Studio V5</h2>
    <p>Real 3D Skeleton • Bone Animation • Joint Control</p>

    <button id="v5Create">➕ ჩონჩხიანი პერსონაჟის შექმნა</button>

    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:15px 0">
      <button data-anim="idle">Idle</button>
      <button data-anim="walk">Walk</button>
      <button data-anim="run">Run</button>
      <button data-anim="jump">Jump</button>
      <button data-anim="dance">Dance</button>
    </div>

    <h3>სახსრების მართვა</h3>

    <label>მარცხენა ხელი</label>
    <input id="v5LeftArm" type="range" min="-120" max="120" value="0" style="width:100%">

    <label>მარჯვენა ხელი</label>
    <input id="v5RightArm" type="range" min="-120" max="120" value="0" style="width:100%">

    <label>მარცხენა ფეხი</label>
    <input id="v5LeftLeg" type="range" min="-90" max="90" value="0" style="width:100%">

    <label>მარჯვენა ფეხი</label>
    <input id="v5RightLeg" type="range" min="-90" max="90" value="0" style="width:100%">

    <label>თავის მოძრაობა</label>
    <input id="v5Head" type="range" min="-60" max="60" value="0" style="width:100%">

    <div id="v5Status" style="margin:12px 0;color:#8deaff">
      მზად არის
    </div>

    <div id="v5Canvas" style="
      width:100%;
      height:430px;
      border-radius:12px;
      overflow:hidden;
      background:#080d1c;
    "></div>

    <div style="margin-top:12px">
      <button id="v5Record">⏺️ ჩაწერა</button>
      <button id="v5Stop">⏹️ შენახვა</button>
    </div>
  `;

  const target =
    document.getElementById("createPage") ||
    document.querySelector("main") ||
    document.body;

  target.appendChild(panel);

  panel.querySelectorAll("button").forEach(button => {
    button.style.cssText = `
      padding:10px 14px;
      border:0;
      border-radius:8px;
      background:#394a79;
      color:white;
      font-weight:bold;
      margin:3px;
    `;
  });

  initializeV5(panel);
}

function initializeV5(panel) {
  const container = panel.querySelector("#v5Canvas");

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101a32);

  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 2.5, 8);
  camera.lookAt(0, 1.5, 0);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true
  });

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;

    renderer.setSize(w, h);
    camera.aspect = w / h;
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
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshStandardMaterial({ color: 0x252d45 })
  );

  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.04;
  floor.receiveShadow = true;
  scene.add(floor);

  clock = new THREE.Clock();

  panel.querySelector("#v5Create").onclick = createSkeletonCharacter;

  panel.querySelectorAll("[data-anim]").forEach(button => {
    button.onclick = () => {
      animationMode = button.dataset.anim;
      resetJointSliders();
      setStatus("ანიმაცია: " + animationMode);
    };
  });

  const jointControls = [
    ["v5LeftArm", "leftArm"],
    ["v5RightArm", "rightArm"],
    ["v5LeftLeg", "leftLeg"],
    ["v5RightLeg", "rightLeg"],
    ["v5Head", "head"]
  ];

  jointControls.forEach(([id, boneName]) => {
    panel.querySelector("#" + id).oninput = event => {
      if (!skeletonModel) return;

      animationMode = "manual";

      const bone = skeletonModel.bones[boneName];
      bone.rotation.x = THREE.MathUtils.degToRad(
        Number(event.target.value)
      );
    };
  });

  panel.querySelector("#v5Record").onclick = startRecording;
  panel.querySelector("#v5Stop").onclick = stopRecording;

  animate();
}

function createBone(name, x, y, z) {
  const bone = new THREE.Bone();
  bone.name = name;
  bone.position.set(x, y, z);
  return bone;
}

function createSkeletonCharacter() {
  if (skeletonModel) {
    scene.remove(skeletonModel.group);
  }

  const root = new THREE.Group();

  function bone(name, x, y, z) {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    return b;
  }

  function part(parent, geometry, color, position) {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.65
      })
    );

    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Skeleton hierarchy
  const hips = bone("hips", 0, 1, 0);
  const spine = bone("spine", 0, 0.55, 0);
  const chest = bone("chest", 0, 0.45, 0);
  const neck = bone("neck", 0, 0.35, 0);
  const head = bone("head", 0, 0.3, 0);

  const leftArm = bone("leftArm", -0.5, 0.25, 0);
  const rightArm = bone("rightArm", 0.5, 0.25, 0);

  const leftForearm = bone("leftForearm", 0, -0.65, 0);
  const rightForearm = bone("rightForearm", 0, -0.65, 0);

  const leftLeg = bone("leftLeg", -0.23, -0.2, 0);
  const rightLeg = bone("rightLeg", 0.23, -0.2, 0);

  const leftFoot = bone("leftFoot", 0, -0.8, 0);
  const rightFoot = bone("rightFoot", 0, -0.8, 0);

  hips.add(spine);
  spine.add(chest);
  chest.add(neck);
  neck.add(head);

  chest.add(leftArm);
  chest.add(rightArm);

  leftArm.add(leftForearm);
  rightArm.add(rightForearm);

  hips.add(leftLeg);
  hips.add(rightLeg);

  leftLeg.add(leftFoot);
  rightLeg.add(rightFoot);

  root.add(hips);

  // Visible body parts attached to bones
  part(chest, new THREE.CapsuleGeometry(0.38, 0.8, 6, 12),
    0x638cff, [0, -0.35, 0]);

  part(head, new THREE.SphereGeometry(0.42, 24, 20),
    0xffc69c, [0, 0, 0]);

  part(neck, new THREE.CylinderGeometry(0.13, 0.15, 0.35, 12),
    0xffc69c, [0, 0.12, 0]);

  part(leftArm, new THREE.CapsuleGeometry(0.13, 0.55, 4, 10),
    0x638cff, [0, -0.32, 0]);

  part(rightArm, new THREE.CapsuleGeometry(0.13, 0.55, 4, 10),
    0x638cff, [0, -0.32, 0]);

  part(leftForearm, new THREE.CapsuleGeometry(0.11, 0.5, 4, 10),
    0xffc69c, [0, -0.3, 0]);

  part(rightForearm, new THREE.CapsuleGeometry(0.11, 0.5, 4, 10),
    0xffc69c, [0, -0.3, 0]);

  part(leftLeg, new THREE.CapsuleGeometry(0.16, 0.65, 4, 10),
    0x344c88, [0, -0.38, 0]);

  part(rightLeg, new THREE.CapsuleGeometry(0.16, 0.65, 4, 10),
    0x344c88, [0, -0.38, 0]);

  part(leftFoot, new THREE.BoxGeometry(0.25, 0.15, 0.4),
    0x222222, [0, -0.05, 0.12]);

  part(rightFoot, new THREE.BoxGeometry(0.25, 0.15, 0.4),
    0x222222, [0, -0.05, 0.12]);

  // Joint markers
  const bones = [
    hips, spine, chest, neck, head,
    leftArm, rightArm,
    leftForearm, rightForearm,
    leftLeg, rightLeg, leftFoot, rightFoot
  ];

  bones.forEach(b => {
    part(b, new THREE.SphereGeometry(0.055, 10, 10),
      0xffc857, [0, 0, 0]);
  });

  // Three.js skeleton object
  const skeleton = new THREE.Skeleton(bones);

  skeletonModel = {
    group: root,
    skeleton,
    bones: {
      hips, spine, chest, neck, head,
      leftArm, rightArm,
      leftForearm, rightForearm,
      leftLeg, rightLeg,
      leftFoot, rightFoot
    }
  };

  scene.add(root);

  setStatus("ჩონჩხიანი პერსონაჟი შეიქმნა!");
}



  const root = new THREE.Group();

  const hips = createBone("hips", 0, 1.0, 0);
  const spine = createBone("spine", 0, 0.55, 0);
  const chest = createBone("chest", 0, 0.45, 0);
  const neck = createBone("neck", 0, 0.35, 0);
  const head = createBone("head", 0, 0.3, 0);

  const leftArm = createBone("leftArm", -0.5, 0.3, 0);
  const rightArm = createBone("rightArm", 0.5, 0.3, 0);

  const leftForearm = createBone("leftForearm", 0, -0.65, 0);
  const rightForearm = createBone("rightForearm", 0, -0.65, 0);

  const leftLeg = createBone("leftLeg", -0.23, -0.2, 0);
  const rightLeg = createBone("rightLeg", 0.23, -0.2, 0);

  const leftFoot = createBone("leftFoot", 0, -0.8, 0);
  const rightFoot = createBone("rightFoot", 0, -0.8, 0);

  hips.add(spine);
  spine.add(chest);
  chest.add(neck);
  neck.add(head);

  chest.add(leftArm);
  chest.add(rightArm);

  leftArm.add(leftForearm);
  rightArm.add(rightForearm);

  hips.add(leftLeg);
  hips.add(rightLeg);

  leftLeg.add(leftFoot);
  rightLeg.add(rightFoot);

  root.add(hips);

  const bones = [
    hips, spine, chest, neck, head,
    leftArm, rightArm, leftForearm, rightForearm,
    leftLeg, rightLeg, leftFoot, rightFoot
  ];

  const geometry = new THREE.CapsuleGeometry(0.35, 1.1, 4, 8);

  const material = new THREE.MeshStandardMaterial({
    color: 0x638cff,
    roughness: 0.65,
    skinning: true
  });

  const positions = geometry.attributes.position;
  const skinIndices = [];
  const skinWeights = [];

  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);

    let boneIndex = 0;

    if (y > 0.35) boneIndex = 2;
    else if (y > -0.15) boneIndex = 1;

    skinIndices.push(boneIndex, 0, 0, 0);
    skinWeights.push(1, 0, 0, 0);
  }

  geometry.setAttribute(
    "skinIndex",
    new THREE.Uint16BufferAttribute(skinIndices, 4)
  );

  geometry.setAttribute(
    "skinWeight",
    new THREE.Float32BufferAttribute(skinWeights, 4)
  );

  const indices = bones.map((bone, index) => index);

  const skeleton = new THREE.Skeleton(bones);

  const mesh = new THREE.SkinnedMesh(geometry, material);

  mesh.add(hips);
  mesh.bind(skeleton);
  mesh.castShadow = true;

  root.add(mesh);

  // Visual joint markers
  const jointMaterial = new THREE.MeshStandardMaterial({
    color: 0xffc857
  });

  bones.forEach(bone => {
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      jointMaterial
    );

    marker.position.set(0, 0, 0);
    bone.add(marker);
  });

  scene.add(root);

  skeletonModel = {
    group: root,
    bones: {
      hips, spine, chest, neck, head,
      leftArm, rightArm,
      leftForearm, rightForearm,
      leftLeg, rightLeg,
      leftFoot, rightFoot
    },
    skeleton
  };

  root.position.x = 0;

  setStatus("3D ჩონჩხი შეიქმნა. სახსრები მზად არის.");
}

function resetJointSliders() {
  [
    "v5LeftArm",
    "v5RightArm",
    "v5LeftLeg",
    "v5RightLeg",
    "v5Head"
  ].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.value = 0;
  });
}

function animate() {
  requestAnimationFrame(animate);

  if (skeletonModel) {
    const time = clock.getElapsedTime();
    const b = skeletonModel.bones;

    if (animationMode === "idle") {
      b.spine.rotation.z = Math.sin(time * 2) * 0.025;
      b.head.rotation.x = Math.sin(time) * 0.04;
    }

    if (animationMode === "walk" || animationMode === "run") {
      const speed = animationMode === "run" ? 9 : 4;
      const amount = animationMode === "run" ? 0.8 : 0.45;
      const swing = Math.sin(time * speed) * amount;

      b.leftLeg.rotation.x = swing;
      b.rightLeg.rotation.x = -swing;

      b.leftArm.rotation.x = -swing * 0.7;
      b.rightArm.rotation.x = swing * 0.7;

      b.leftForearm.rotation.x = -0.25;
      b.rightForearm.rotation.x = -0.25;

      b.hips.position.y = 1 + Math.abs(Math.sin(time * speed)) * 0.08;
    }

    if (animationMode === "jump") {
      b.hips.position.y = 1 + Math.abs(Math.sin(time * 3)) * 0.8;
      b.leftArm.rotation.z = 0.6;
      b.rightArm.rotation.z = -0.6;
    }

    if (animationMode === "dance") {
      b.hips.rotation.y = Math.sin(time * 4) * 0.5;
      b.leftArm.rotation.z = Math.sin(time * 5) * 0.8;
      b.rightArm.rotation.z = -Math.sin(time * 5) * 0.8;
      b.head.rotation.z = Math.sin(time * 3) * 0.2;
    }
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

function setStatus(message) {
  const status = document.getElementById("v5Status");
  if (status) status.textContent = message;
}

function startRecording() {
  if (!renderer || recording) return;

  const stream = renderer.domElement.captureStream(30);

  recorder = new MediaRecorder(stream, {
    mimeType: "video/webm"
  });

  chunks = [];

  recorder.ondataavailable = event => {
    if (event.data.size) chunks.push(event.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "AI-Video-Studio-V5.webm";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setStatus("ვიდეო შენახულია");
  };

  recorder.start();
  recording = true;
  setStatus("ჩაწერა მიმდინარეობს...");
}

function stopRecording() {
  if (!recording || !recorder) return;

  recorder.stop();
  recording = false;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", createV5Panel);
} else {
  createV5Panel();
}
