
import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

let scene, camera, renderer;
let clock;
let trees = [];
let lights = [];
let running = false;

function start3DEngine() {
    const container = document.getElementById("videoStudio");
    if (!container || document.getElementById("threeScene")) return;

    const panel = document.createElement("div");
    panel.innerHTML = `
      <div style="margin-top:25px;padding:15px;background:#111124;
      border:1px solid #45406b;border-radius:18px;color:white">
        <h2>3D SCENE ENGINE</h2>
        <p style="color:#aaa">Interactive 3D Fantasy Environment</p>

        <div id="threeScene" style="width:100%;height:420px;
        overflow:hidden;border-radius:14px;background:#050510"></div>

        <button id="start3D" class="primary full" style="margin-top:12px">
          START 3D ENGINE
        </button>

        <button id="rotate3D" class="secondary full" style="margin-top:8px">
          CAMERA ROTATION: ON
        </button>

        <button id="reset3D" class="secondary full" style="margin-top:8px">
          RESET CAMERA
        </button>

        <p id="threeStatus" style="color:#aaa">
          3D engine ready.
        </p>
      </div>
    `;

    container.appendChild(panel);

    document.getElementById("start3D").onclick = initialize3D;
    document.getElementById("rotate3D").onclick = toggleRotation;
    document.getElementById("reset3D").onclick = resetCamera;

    initialize3D();
}

function initialize3D() {
    if (running) return;

    const target = document.getElementById("threeScene");
    if (!target) return;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08091d);
    scene.fog = new THREE.FogExp2(0x10152a, 0.035);

    camera = new THREE.PerspectiveCamera(
        65,
        target.clientWidth / target.clientHeight,
        0.1,
        300
    );

    camera.position.set(0, 5, 15);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(target.clientWidth, target.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    target.appendChild(renderer.domElement);

    clock = new THREE.Clock();
    trees = [];
    lights = [];

    const ambient = new THREE.AmbientLight(0x9aabff, 1.5);
    scene.add(ambient);

    const moonLight = new THREE.DirectionalLight(0xb4c7ff, 2);
    moonLight.position.set(-8, 15, 8);
    moonLight.castShadow = true;
    scene.add(moonLight);

    createGround();
    createForest();
    createFireflies();
    createMoon();

    running = true;
    document.getElementById("threeStatus").textContent =
        "3D forest generated successfully.";

    animate3D();

    window.addEventListener("resize", resize3D);
}

function createGround() {
    const geometry = new THREE.PlaneGeometry(100, 100, 40, 40);

    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);

        positions.setZ(
            i,
            Math.sin(x * 0.15) * 0.7 +
            Math.cos(y * 0.18) * 0.6
        );
    }

    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
        color: 0x142b26,
        roughness: 1
    });

    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;

    scene.add(ground);
}

function createTree(x, z, scale) {
    const group = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.45, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0x38271f })
    );

    trunk.position.y = 2;
    trunk.castShadow = true;
    group.add(trunk);

    const foliageMaterial = new THREE.MeshStandardMaterial({
        color: 0x123f35,
        roughness: 0.9
    });

    for (let i = 0; i < 3; i++) {
        const foliage = new THREE.Mesh(
            new THREE.ConeGeometry(2.1 - i * 0.35, 3.5, 9),
            foliageMaterial
        );

        foliage.position.y = 3.4 + i * 1.4;
        foliage.castShadow = true;
        group.add(foliage);
    }

    group.position.set(x, 0, z);
    group.scale.setScalar(scale);

    scene.add(group);
    trees.push(group);
}

function createForest() {
    for (let i = 0; i < 75; i++) {
        const x = (Math.random() - 0.5) * 65;
        const z = (Math.random() - 0.5) * 65;

        if (Math.abs(x) < 4 && z > -15 && z < 12) continue;

        createTree(
            x,
            z,
            0.7 + Math.random() * 0.8
        );
    }
}

function createFireflies() {
    const geometry = new THREE.SphereGeometry(0.09, 8, 8);

    for (let i = 0; i < 55; i++) {
        const material = new THREE.MeshBasicMaterial({
            color: 0x66ffcc
        });

        const light = new THREE.Mesh(geometry, material);

        light.position.set(
            (Math.random() - 0.5) * 35,
            1 + Math.random() * 9,
            (Math.random() - 0.5) * 35
        );

        scene.add(light);

        lights.push({
            object: light,
            baseY: light.position.y,
            phase: Math.random() * 6
        });
    }
}

function createMoon() {
    const moon = new THREE.Mesh(
        new THREE.SphereGeometry(2, 32, 32),
        new THREE.MeshBasicMaterial({ color: 0xdde8ff })
    );

    moon.position.set(0, 17, -35);
    scene.add(moon);
}

let rotating = true;
let angle = 0;

function animate3D() {
    if (!running) return;

    requestAnimationFrame(animate3D);

    const t = clock.getElapsedTime();

    lights.forEach(item => {
        item.object.position.y =
            item.baseY + Math.sin(t * 1.5 + item.phase) * 0.6;
    });

    trees.forEach((tree, i) => {
        tree.rotation.z = Math.sin(t * 0.4 + i) * 0.012;
    });

    if (rotating) {
        angle += 0.0015;
        camera.position.x = Math.sin(angle) * 15;
        camera.position.z = Math.cos(angle) * 15;
        camera.lookAt(0, 3, 0);
    }

    renderer.render(scene, camera);
}

function toggleRotation() {
    rotating = !rotating;

    document.getElementById("rotate3D").textContent =
        "CAMERA ROTATION: " + (rotating ? "ON" : "OFF");
}

function resetCamera() {
    angle = 0;
    camera.position.set(0, 5, 15);
    camera.lookAt(0, 3, 0);
}

function resize3D() {
    if (!renderer || !camera) return;

    const target = document.getElementById("threeScene");

    camera.aspect = target.clientWidth / target.clientHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(target.clientWidth, target.clientHeight);
}

window.addEventListener("load", () => {
    start3DEngine();
});
