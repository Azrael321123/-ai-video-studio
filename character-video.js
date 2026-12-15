
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* AI VIDEO STUDIO — CHARACTER VIDEO V3 */

const old = document.getElementById("characterVideoStudio");
if (old) old.remove();

const css = document.createElement("style");
css.textContent = `
#characterVideoStudio {
  background:#101321;color:white;padding:18px;
  border-radius:16px;margin:20px 0;font-family:Arial,sans-serif;
}
#characterVideoStudio input,
#characterVideoStudio select {
  box-sizing:border-box;width:100%;padding:12px;
  margin:6px 0 12px;border-radius:8px;
  background:#20263a;color:white;border:1px solid #444;
}
#characterVideoStudio button {
  padding:11px 14px;margin:4px;border:0;
  border-radius:8px;background:#7957ff;color:white;
}
#characterVideoCanvas {
  width:100%;height:430px;display:block;
  background:#080b16;border-radius:12px;
}
#characterVideoStatus {color:#b8b9ce}
`;
document.head.appendChild(css);

const panel = document.createElement("section");
panel.id = "characterVideoStudio";

panel.innerHTML = `
  <h2>Character Video Studio V3</h2>
  <p>შექმენი სცენა, დაამატე პერსონაჟი და ჩაწერე ვიდეო.</p>

  <label>სცენის ფონი</label>
  <select id="videoEnvironment">
    <option value="forest">ჯადოსნური ტყე</option>
    <option value="city">ღამის ქალაქი</option>
    <option value="space">კოსმოსი</option>
    <option value="ocean">ოკეანე</option>
    <option value="desert">უდაბნო</option>
  </select>

  <label>ანიმაცია</label>
  <select id="videoMotion">
    <option value="idle">Idle — დგომა</option>
    <option value="walk">Walk — სიარული</option>
    <option value="run">Run — სირბილი</option>
    <option value="fly">Fly — ფრენა</option>
  </select>

  <label>კამერა</label>
  <select id="videoCamera">
    <option value="static">უძრავი კამერა</option>
    <option value="orbit">კინემატოგრაფიული მოძრაობა</option>
    <option value="close">ახლო ხედით</option>
  </select>

  <canvas id="characterVideoCanvas"></canvas>

  <button id="loadVideoCharacter">პერსონაჟის დამატება</button>
  <button id="startCharacterRecording">ვიდეოს ჩაწერა</button>
  <button id="stopCharacterRecording">ჩაწერის დასრულება</button>

  <p id="characterVideoStatus">მზად არის.</p>
`;

const target =
  document.querySelector("#createPage") ||
  document.querySelector("main") ||
  document.body;

target.appendChild(panel);

const canvas = document.getElementById("characterVideoCanvas");
const status = document.getElementById("characterVideoStatus");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10202a);
scene.fog = new THREE.Fog(0x10202a, 10, 30);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(0, 1.5, 8);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;

scene.add(new THREE.HemisphereLight(0xffffff, 0x333344, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(5, 8, 5);
sun.castShadow = true;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  new THREE.MeshStandardMaterial({ color: 0x263b35 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.6;
ground.receiveShadow = true;
scene.add(ground);

const character = new THREE.Group();
scene.add(character);

let parts = {};
let config = null;
let recorder = null;
let chunks = [];
let recording = false;
let startTime = performance.now();

function material(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.7
  });
}

function sphere(parent, x, y, z, sx, sy, sz, mat) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 18),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, x, y, z, radius, height, mat) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 16),
    mat
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function createVideoCharacter(data) {
  character.clear();
  parts = {};

  const bodyMat = material(data?.color ?? 0x8b91ad);
  const darkMat = material(data?.darkColor ?? 0x292b3b);
  const eyeMat = material(data?.eyeColor ?? 0xffffff);

  parts.body = new THREE.Group();
  character.add(parts.body);

  sphere(parts.body, 0, 0, 0, 0.65, 0.85, 0.4, bodyMat);

  parts.head = new THREE.Group();
  parts.head.position.y = 1.15;
  parts.body.add(parts.head);

  sphere(parts.head, 0, 0.35, 0, 0.45, 0.5, 0.42, bodyMat);

  for (const side of [-1, 1]) {
    sphere(parts.head, side * 0.17, 0.4, 0.37,
      0.09, 0.1, 0.07, eyeMat);
  }

  parts.arms = [];
  parts.legs = [];

  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.65, 0.4, 0);
    parts.body.add(arm);

    cylinder(arm, 0, -0.42, 0, 0.14, 0.85, bodyMat);
    parts.arms.push(arm);

    const leg = new THREE.Group();
    leg.position.set(side * 0.28, -0.55, 0);
    character.add(leg);

    cylinder(leg, 0, -0.43, 0, 0.19, 0.85, darkMat);
    sphere(leg, 0, -0.87, 0.12, 0.23, 0.13, 0.3, darkMat);
    parts.legs.push(leg);
  }

  if (data?.horns) {
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.6, 12),
        darkMat
      );
      horn.position.set(side * 0.3, 1.25, 0);
      parts.head.add(horn);
    }
  }

  parts.wings = [];

  if (data?.wings) {
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.55, 0.45, -0.2);
      parts.body.add(wing);

      const shape = sphere(
        wing, side * 0.4, 0.15, 0,
        0.65, 0.8, 0.1, darkMat
      );

      shape.rotation.z = side * -0.4;
      parts.wings.push({ group: wing, side });
    }
  }

  if (data?.tail) {
    parts.tail = cylinder(
      parts.body, 0, -0.35, -0.6, 0.09, 1.1, darkMat
    );
    parts.tail.rotation.x = Math.PI / 2;
  }

  if (data?.spikes) {
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.35, 10),
        darkMat
      );
      spike.position.set(0, 0.55 - i * 0.22, -0.4);
      parts.body.add(spike);
    }
  }

  character.position.set(0, 0, 0);
}

function setEnvironment(name) {
  const settings = {
    forest: [0x10291e, 0x263b35],
    city: [0x10152c, 0x34364c],
    space: [0x050515, 0x17172e],
    ocean: [0x06334a, 0x174c62],
    desert: [0x684326, 0x9a7040]
  };

  const colors = settings[name] || settings.forest;

  scene.background = new THREE.Color(colors[0]);
  scene.fog.color.setHex(colors[0]);
  ground.material.color.setHex(colors[1]);

  // Remove previous decorative objects.
  scene.children
    .filter(object => object.userData.decoration)
    .forEach(object => scene.remove(object));

  if (name === "forest") {
    for (let i = 0; i < 16; i++) {
      const tree = new THREE.Group();
      const x = (i % 4 - 1.5) * 3;
      const z = -3 - Math.floor(i / 4) * 3;

      const trunk = cylinder(
        tree, 0, 0, 0, 0.16, 1.6, material(0x54351f)
      );
      trunk.position.y = -0.8;

      const leaves = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 2.4, 8),
        material(0x17633c)
      );
      leaves.position.y = 0.8;
      tree.add(leaves);

      tree.position.set(x, 0, z);
      tree.userData.decoration = true;
      scene.add(tree);
    }
  }

  if (name === "city") {
    for (let i = 0; i < 18; i++) {
      const height = 1.5 + Math.random() * 4;
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, height, 1.2),
        material(0x303b59)
      );
      building.position.set(
        (i % 6 - 2.5) * 2,
        height / 2 - 1.6,
        -5 - Math.floor(i / 6) * 3
      );
      building.userData.decoration = true;
      scene.add(building);
    }
  }

  if (name === "space") {
    for (let i = 0; i < 90; i++) {
      const star = new THREE.Mesh(
        new THREE.SphereGeometry(0.025, 8, 8),
        material(0xffffff)
      );
      star.position.set(
        (Math.random() - 0.5) * 25,
        Math.random() * 10 - 2,
        -Math.random() * 18
      );
      star.userData.decoration = true;
      scene.add(star);
    }
  }
}

document.getElementById("videoEnvironment").onchange = event => {
  setEnvironment(event.target.value);
};

document.getElementById("loadVideoCharacter").onclick = () => {
  const saved = JSON.parse(
    localStorage.getItem("aiStudioCharacters") || "[]"
  );

  if (!saved.length) {
    status.textContent =
      "ჯერ Character Generator-ში შექმენი და შეინახე პერსონაჟი.";
    return;
  }

  config = saved[saved.length - 1].config;
  createVideoCharacter(config);
  status.textContent = "შენახული პერსონაჟი დაემატა ვიდეოს სცენას.";
};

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
  const mode = document.getElementById("videoMotion").value;
  const cameraMode = document.getElementById("videoCamera").value;

  if (mode === "walk" || mode === "run") {
    const speed = mode === "run" ? 12 : 6;
    const swing = Math.sin(t * speed) * 0.55;

    parts.legs?.forEach((leg, i) => {
      leg.rotation.x = swing * (i === 0 ? 1 : -1);
    });

    parts.arms?.forEach((arm, i) => {
      arm.rotation.x = -swing * (i === 0 ? 1 : -1);
    });

    character.position.y =
      Math.abs(Math.sin(t * speed)) * 0.1;
  } else {
    parts.legs?.forEach(leg => leg.rotation.x = 0);
    parts.arms?.forEach(arm => arm.rotation.x = 0);
    character.position.y = 0;
  }

  if (mode === "fly") {
    character.position.y = 0.4 + Math.sin(t * 3) * 0.12;

    parts.wings?.forEach(wing => {
      wing.group.rotation.z =
        wing.side * (0.5 + Math.sin(t * 10) * 0.35);
    });
  } else {
    parts.wings?.forEach(wing => {
      wing.group.rotation.z = wing.side * 0.15;
    });
  }

  if (cameraMode === "orbit") {
    camera.position.x = Math.sin(t * 0.3) * 2;
    camera.position.z = 8;
    camera.lookAt(0, 0, 0);
  } else if (cameraMode === "close") {
    camera.position.set(0, 1.4, 5);
    camera.lookAt(0, 0.2, 0);
  } else {
    camera.position.set(0, 1.5, 8);
    camera.lookAt(0, 0, 0);
  }

  renderer.render(scene, camera);
}

animate();

document.getElementById("startCharacterRecording").onclick = () => {
  if (recording) return;

  if (!canvas.captureStream || !window.MediaRecorder) {
    status.textContent = "ამ ბრაუზერს ვიდეოს ჩაწერა არ აქვს მხარდაჭერილი.";
    return;
  }

  const stream = canvas.captureStream(30);
  const mimeType = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm"
  ].find(type => MediaRecorder.isTypeSupported(type));

  if (!mimeType) {
    status.textContent = "ვიდეო ფორმატი არ არის მხარდაჭერილი.";
    return;
  }

  chunks = [];
  recorder = new MediaRecorder(stream, { mimeType });

  recorder.ondataavailable = event => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "AI-Character-Scene.webm";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 3000);
    stream.getTracks().forEach(track => track.stop());

    status.textContent = "ვიდეო მზად არის და ჩამოტვირთვა დაიწყო.";
  };

  recorder.start();
  recording = true;
  status.textContent = "ვიდეო იწერება...";
};

document.getElementById("stopCharacterRecording").onclick = () => {
  if (!recording || !recorder) {
    status.textContent = "ჩაწერა ჯერ არ დაწყებულა.";
    return;
  }

  recording = false;
  recorder.stop();
};

setEnvironment("forest");
animate();
