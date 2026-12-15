
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(function () {
  function startV8() {
    if (document.getElementById("facialAnimationV8")) return;

    const panel = document.createElement("section");
    panel.id = "facialAnimationV8";

    panel.style.cssText = `
      background:#171827;
      color:white;
      padding:18px;
      margin:20px 0;
      border-radius:16px;
      font-family:Arial,sans-serif;
    `;

    panel.innerHTML = `
      <h2>V8 – Facial Animation & Lip Sync</h2>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">
        <button type="button" data-emotion="happy">ბედნიერი</button>
        <button type="button" data-emotion="sad">მოწყენილი</button>
        <button type="button" data-emotion="angry">გაბრაზებული</button>
        <button type="button" data-emotion="surprised">გაკვირვებული</button>
        <button type="button" data-emotion="neutral">ნეიტრალური</button>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="v8Blink">დახამხამება</button>
        <button type="button" id="v8Reset">თავიდან</button>
      </div>

      <h3>ქართული აუდიო</h3>

      <input
        type="file"
        id="v8AudioFile"
        accept="audio/*,.mp3,.wav,.m4a"
        style="display:block;width:100%;margin:12px 0;color:white"
      >

      <audio
        id="v8AudioPlayer"
        controls
        playsinline
        preload="metadata"
        style="display:block;width:100%;margin:12px 0">
      </audio>

      <button type="button" id="v8AudioPlay">
        აუდიოს გაშვება და ტუჩების მოძრაობა
      </button>

      <p id="v8Status">აირჩიე აუდიო ფაილი</p>

      <div id="v8Canvas"
        style="width:100%;height:420px;background:#090b18;
        border-radius:12px;overflow:hidden">
      </div>
    `;

    const target = document.querySelector("#createPage");

    if (!target) {
      console.error("V8: createPage ვერ მოიძებნა");
      return;
    }

    target.appendChild(panel);

    const canvasBox = panel.querySelector("#v8Canvas");
    const status = panel.querySelector("#v8Status");

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090b18);

    const camera = new THREE.PerspectiveCamera(
      40, 1, 0.1, 100
    );

    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );

    canvasBox.appendChild(renderer.domElement);

    function resize() {
      const width = canvasBox.clientWidth;
      const height = canvasBox.clientHeight;

      if (!width || !height) return;

      renderer.setSize(width, height, false);

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }

    if (window.ResizeObserver) {
      const observer = new ResizeObserver(resize);
      observer.observe(canvasBox);
    }

    window.addEventListener("resize", resize);

    scene.add(new THREE.AmbientLight(0xffffff, 1.5));

    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(3, 4, 5);
    scene.add(light);

    const head = new THREE.Group();
    scene.add(head);

    function sphere(parent, color, x, y, z, sx, sy, sz) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 24),
        new THREE.MeshStandardMaterial({
          color: color,
          roughness: 0.7
        })
      );

      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);

      parent.add(mesh);

      return mesh;
    }

    // სახე
    sphere(
      head, 0xe2ad83,
      0, 0, 0,
      1.05, 1.35, 0.85
    );

    // თვალები
    const eyeWhite1 = sphere(
      head, 0xffffff,
      -0.42, 0.3, 0.72,
      0.2, 0.25, 0.1
    );

    const eyeWhite2 = sphere(
      head, 0xffffff,
      0.42, 0.3, 0.72,
      0.2, 0.25, 0.1
    );

    sphere(
      head, 0x222222,
      -0.42, 0.3, 0.81,
      0.09, 0.13, 0.05
    );

    sphere(
      head, 0x222222,
      0.42, 0.3, 0.81,
      0.09, 0.13, 0.05
    );

    // წარბები
    const brow1 = sphere(
      head, 0x442b20,
      -0.42, 0.62, 0.75,
      0.23, 0.045, 0.06
    );

    const brow2 = sphere(
      head, 0x442b20,
      0.42, 0.62, 0.75,
      0.23, 0.045, 0.06
    );

    // ცხვირი
    sphere(
      head, 0xd8956d,
      0, 0.02, 0.86,
      0.13, 0.2, 0.13
    );

    // პირი
    const mouth = sphere(
      head, 0x401015,
      0, -0.48, 0.79,
      0.25, 0.025, 0.06
    );

    sphere(
      head, 0xffffff,
      0, -0.45, 0.85,
      0.17, 0.018, 0.025
    );

    let emotion = "neutral";
    let blinkTime = 0;

    function setEmotion(value) {
      emotion = value;

      brow1.rotation.z = 0;
      brow2.rotation.z = 0;

      mouth.scale.y = 0.025;

      if (value === "happy") {
        mouth.scale.y = 0.09;
      }

      if (value === "sad") {
        brow1.rotation.z = -0.3;
        brow2.rotation.z = 0.3;
        mouth.scale.y = 0.04;
      }

      if (value === "angry") {
        brow1.rotation.z = 0.3;
        brow2.rotation.z = -0.3;
      }

      if (value === "surprised") {
        mouth.scale.y = 0.16;
        eyeWhite1.scale.y = 0.3;
        eyeWhite2.scale.y = 0.3;
      } else {
        eyeWhite1.scale.y = 0.25;
        eyeWhite2.scale.y = 0.25;
      }
    }

    panel.querySelectorAll("[data-emotion]").forEach(button => {
      button.addEventListener("click", function () {
        setEmotion(this.dataset.emotion);
      });
    });

    panel.querySelector("#v8Blink").addEventListener("click", () => {
      blinkTime = 0.2;
    });

    panel.querySelector("#v8Reset").addEventListener("click", () => {
      setEmotion("neutral");
      head.rotation.set(0, 0, 0);
      mouth.scale.y = 0.025;
    });

    // აუდიო სისტემა
    const audioFile = panel.querySelector("#v8AudioFile");
    const audioPlayer = panel.querySelector("#v8AudioPlayer");
    const audioButton = panel.querySelector("#v8AudioPlay");

    let audioContext = null;
    let analyser = null;
    let audioSource = null;
    let audioData = null;
    let audioURL = null;

    audioFile.addEventListener("change", function () {
      const file = this.files && this.files[0];

      if (!file) {
        status.textContent = "ფაილი არ არის არჩეული";
        return;
      }

      if (audioURL) {
        URL.revokeObjectURL(audioURL);
      }

      audioPlayer.pause();

      audioURL = URL.createObjectURL(file);
      audioPlayer.src = audioURL;
      audioPlayer.load();

      status.textContent =
        "არჩეულია: " + file.name +
        " (" + Math.round(file.size / 1024) + " KB)";

      audioPlayer.oncanplay = function () {
        status.textContent = "აუდიო მზადაა: " + file.name;
      };

      audioPlayer.onerror = function () {
        status.textContent = "აუდიოს წაკითხვა ვერ მოხერხდა";
      };
    });

    audioButton.addEventListener("click", async function () {
      if (!audioPlayer.src) {
        status.textContent = "ჯერ აირჩიე აუდიო ფაილი";
        return;
      }

      try {
        const AudioContextClass =
          window.AudioContext ||
          window.webkitAudioContext;

        if (AudioContextClass && !audioContext) {
          try {
            audioContext = new AudioContextClass();

            analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;

            audioSource =
              audioContext.createMediaElementSource(audioPlayer);

            audioSource.connect(analyser);
            analyser.connect(audioContext.destination);

            audioData = new Uint8Array(
              analyser.frequencyBinCount
            );
          } catch (audioError) {
            console.warn("Audio analysis unavailable:", audioError);
            audioContext = null;
            analyser = null;
          }
        }

        if (audioContext) {
          await audioContext.resume();
        }

        await audioPlayer.play();

        status.textContent = "აუდიო უკრავს";
      } catch (error) {
        status.textContent =
          "აუდიოს გაშვების შეცდომა: " + error.message;
      }
    });

    // ანიმაცია
    const clock = new THREE.Clock();

    function animate() {
      requestAnimationFrame(animate);

      const dt = clock.getDelta();

      if (blinkTime > 0) {
        blinkTime -= dt;
        eyeWhite1.scale.y = 0.02;
        eyeWhite2.scale.y = 0.02;
      } else if (emotion !== "surprised") {
        eyeWhite1.scale.y = 0.25;
        eyeWhite2.scale.y = 0.25;
      }

      let level = 0;

      if (
        analyser &&
        audioData &&
        !audioPlayer.paused
      ) {
        analyser.getByteFrequencyData(audioData);

        let total = 0;

        for (let i = 0; i < audioData.length; i++) {
          total += audioData[i];
        }

        level = total / audioData.length / 255;
      }

      if (!audioPlayer.paused && analyser) {
        mouth.scale.y = 0.025 + level * 0.8;
      } else if (audioPlayer.paused && emotion === "neutral") {
        mouth.scale.y = 0.025;
      }

      head.rotation.y =
        Math.sin(performance.now() * 0.0005) * 0.05;

      resize();

      renderer.render(scene, camera);
    }

    animate();

    status.textContent = "V8 მზადაა. აირჩიე აუდიო.";
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startV8);
  } else {
    startV8();
  }
})();
