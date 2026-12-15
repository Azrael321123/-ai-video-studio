
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

(() => {
  if (document.getElementById("facialAnimationV8")) return;

  const page = document.getElementById("createPage") || document.body;

  const panel = document.createElement("section");
  panel.id = "facialAnimationV8";
  panel.style.cssText = `
    background:#151525;color:white;padding:18px;
    margin:20px 0;border-radius:16px;font-family:Arial;
  `;

  panel.innerHTML = `
    <h2>Facial Animation & Lip Sync V8</h2>
    <p>სახის ანიმაცია და მეტყველება</p>

    <textarea id="v8Text" placeholder="ჩაწერე ტექსტი ქართულად..."
      style="width:100%;height:80px;padding:10px;
      border-radius:8px;"></textarea>

    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;">
      <button id="v8Speak">Speak & Animate</button>
      <button id="v8Stop">Stop</button>
      <button id="v8Blink">Blink</button>
      <button id="v8Reset">Reset</button>
    </div>

    <h3>Emotions</h3>
    <div style="display:flex;flex-wrap:wrap;gap:8px;">
      <button data-emotion="happy">😊 Happy</button>
      <button data-emotion="sad">😢 Sad</button>
      <button data-emotion="angry">😠 Angry</button>
      <button data-emotion="surprised">😮 Surprised</button>
      <button data-emotion="neutral">😐 Neutral</button>
    </div>

    <p id="v8Status">Ready</p>
    
<h3>ქართული აუდიო</h3>

<input
  type="file"
  id="v8AudioFile"
  accept="audio/*"
  style="width:100%;margin:10px 0;"
>

<audio
  id="v8AudioPlayer"
  controls
  style="width:100%;"
></audio>

<button id="v8AudioPlay">
  Play Audio & Animate
</button>
    <div id="v8Canvas"
      style="width:100%;height:420px;background:#080817;
      border-radius:12px;overflow:hidden;"></div>
  `;

  page.appendChild(panel);

  panel.querySelectorAll("button").forEach(button => {
    button.style.cssText = `
      background:#6849dc;color:white;border:0;
      border-radius:8px;padding:10px 13px;
      margin:3px;font-weight:bold;
    `;
  });

  const container = panel.querySelector("#v8Canvas");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080817);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 5);

  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x555577, 2));

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(2, 3, 5);
  scene.add(light);

  const head = new THREE.Group();
  scene.add(head);

  const skin = new THREE.MeshStandardMaterial({color:0xffc49b});
  const dark = new THREE.MeshStandardMaterial({color:0x171020});
  const white = new THREE.MeshStandardMaterial({color:0xffffff});
  const iris = new THREE.MeshStandardMaterial({color:0x2875c9});
  const mouthMat = new THREE.MeshStandardMaterial({color:0x721c32});

  const face = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 48),
    skin
  );
  face.scale.set(0.78, 1, 0.55);
  head.add(face);

  function sphere(parent, mat, x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 24), mat
    );
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    parent.add(mesh);
    return mesh;
  }

  const eyes = [];

  [-0.3, 0.3].forEach(x => {
    const eye = new THREE.Group();
    eye.position.set(x,0.18,0.46);
    head.add(eye);

    sphere(eye, white, 0,0,0,0.16,0.12,0.06);
    sphere(eye, iris, 0,0,0.05,0.075,0.08,0.035);
    sphere(eye, dark, 0,0,0.08,0.035,0.045,0.02);

    const lid = sphere(eye, skin, 0,0.13,0.08,0.17,0.01,0.07);
    eyes.push({eye,lid});
  });

  const mouth = new THREE.Group();
  mouth.position.set(0,-0.38,0.49);
  head.add(mouth);

  const mouthOpening = sphere(
    mouth,mouthMat,0,0,0,0.19,0.015,0.035
  );

  const teeth = sphere(
    mouth,white,0,0.01,0.025,0.13,0.008,0.012
  );

// V8 Audio Reactive Lip Sync
let audioContext = null;
let audioAnalyser = null;
let audioSource = null;
let audioData = null;

const audioFile = panel.querySelector("#v8AudioFile");
const audioPlayer = panel.querySelector("#v8AudioPlayer");
const audioPlay = panel.querySelector("#v8AudioPlay");

audioFile.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) {
        panel.querySelector("#v8Status").textContent =
            "ფაილი არ აირჩა";
        return;
    }

    const audioURL = URL.createObjectURL(file);

    audioPlayer.pause();
    audioPlayer.src = audioURL;
    audioPlayer.load();

    audioPlayer.onloadeddata = function () {
        panel.querySelector("#v8Status").textContent =
            "აუდიო ჩაიტვირთა: " + file.name;
    };

    audioPlayer.onerror = function () {
        panel.querySelector("#v8Status").textContent =
            "აუდიოს წაკითხვა ვერ მოხერხდა";
    };
});

  audioPlayer.src = URL.createObjectURL(file);

  panel.querySelector("#v8Status").textContent =
    "ქართული აუდიო მზადაა";
});

audioPlay.addEventListener("click", async () => {
  if (!audioPlayer.src) {
    panel.querySelector("#v8Status").textContent =
      "ჯერ ატვირთე აუდიო";
    return;
  }

  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    panel.querySelector("#v8Status").textContent =
      "AudioContext მიუწვდომელია";
    return;
  }

  if (!audioContext) {
    audioContext = new AudioContextClass();

    audioAnalyser = audioContext.createAnalyser();
    audioAnalyser.fftSize = 256;

    audioSource =
      audioContext.createMediaElementSource(audioPlayer);

    audioSource.connect(audioAnalyser);
    audioAnalyser.connect(audioContext.destination);

    audioData = new Uint8Array(
      audioAnalyser.frequencyBinCount
    );
  }

  await audioContext.resume();

  try {
    await audioPlayer.play();
    panel.querySelector("#v8Status").textContent =
      "ქართული აუდიო უკრავს";
  } catch (error) {
    panel.querySelector("#v8Status").textContent =
      "აუდიოს გაშვება ვერ მოხერხდა";
  }
});

  const brows = [];

  [-0.3,0.3].forEach(x => {
    const brow = sphere(
      head,dark,x,0.39,0.48,0.18,0.035,0.035
    );
    brows.push(brow);
  });

  let speaking = false;
  let blinkTimer = 0;
  let blinkAmount = 0;
  let emotion = "neutral";
  let speechTimer = 0;

  function setEmotion(value) {
    emotion = value;

    brows[0].rotation.z = 0;
    brows[1].rotation.z = 0;

    if(value === "happy") {
      mouthOpening.scale.y = 0.07;
      brows.forEach(b => b.position.y = 0.40);
    }

    if(value === "sad") {
      mouthOpening.scale.y = 0.025;
      brows[0].rotation.z = -0.25;
      brows[1].rotation.z = 0.25;
    }

    if(value === "angry") {
      mouthOpening.scale.y = 0.025;
      brows[0].rotation.z = 0.3;
      brows[1].rotation.z = -0.3;
    }

    if(value === "surprised") {
      mouthOpening.scale.y = 0.12;
      brows.forEach(b => b.position.y = 0.46);
    }

    if(value === "neutral") {
      mouthOpening.scale.y = 0.015;
      brows.forEach(b => b.position.y = 0.39);
    }

    panel.querySelector("#v8Status").textContent =
      "Emotion: " + value;
  }

  function blink() {
    blinkAmount = 1;
  }

  panel.querySelector("#v8Blink").onclick = blink;

  panel.querySelectorAll("[data-emotion]").forEach(button => {
    button.onclick = () => setEmotion(button.dataset.emotion);
  });

  function stopSpeech() {
    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
    }

    speaking = false;
    mouthOpening.scale.y = 0.015;
    panel.querySelector("#v8Status").textContent = "Stopped";
  }

  panel.querySelector("#v8Stop").onclick = stopSpeech;

  panel.querySelector("#v8Speak").onclick = () => {
    const text = panel.querySelector("#v8Text").value.trim();
    if (!text) {
      panel.querySelector("#v8Status").textContent =
        "ჯერ ჩაწერე ტექსტი";
      return;
    }

    if (!("speechSynthesis" in window)) {
      panel.querySelector("#v8Status").textContent =
        "ამ ბრაუზერს მეტყველების ფუნქცია არ აქვს";
      return;
    }

    speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
utterance.lang = "ka-GE";

const voices = speechSynthesis.getVoices();

const georgianVoice = voices.find(voice =>
  voice.lang.toLowerCase().startsWith("ka")
);

if (georgianVoice) {
  utterance.voice = georgianVoice;
} else {
  panel.querySelector("#v8Status").textContent =
    "ქართული ხმა ამ მოწყობილობაზე ვერ მოიძებნა";
  return;
}

    utterance.onend = () => {
      speaking = false;
      mouthOpening.scale.y = 0.015;
      panel.querySelector("#v8Status").textContent = "Finished";
    };

    utterance.onerror = () => {
      speaking = false;
      panel.querySelector("#v8Status").textContent =
        "ხმის გენერირება ვერ მოხერხდა";
    };

    speechSynthesis.speak(utterance);
  };

  panel.querySelector("#v8Reset").onclick = () => {
    stopSpeech();
    setEmotion("neutral");
    head.rotation.set(0,0,0);
  };

  const clock = new THREE.Clock();

  function resize() {
    const w = container.clientWidth || 400;
    const h = container.clientHeight || 420;
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h);
  }

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(),0.05);
    const t = clock.elapsedTime;

    blinkTimer += dt;

    if(blinkTimer > 3.5) {
      blink();
      blinkTimer = 0;
    }

    if(blinkAmount > 0) {
      blinkAmount = Math.max(0,blinkAmount-dt*8);
    }

    eyes.forEach(({eye,lid}) => {
      eye.scale.y = Math.max(0.08,1-blinkAmount);
      lid.position.y = 0.13-blinkAmount*0.1;
    });

    
let audioLevel = 0;

if (audioAnalyser && audioPlayer && !audioPlayer.paused) {
  audioAnalyser.getByteFrequencyData(audioData);

  let total = 0;
  for (let i = 0; i < audioData.length; i++) {
    total += audioData[i];
  }

  audioLevel = total / audioData.length / 255;
}

if (speaking) {
  speechTimer += dt;
}

if (speaking || audioLevel > 0.015) {
  const movement = speaking
    ? Math.abs(Math.sin(speechTimer * 15)) * 0.08
    : audioLevel * 0.65;

  mouthOpening.scale.y = 0.025 + movement;
} else if (emotion === "neutral") {
  mouthOpening.scale.y = 0.015;
}


    head.rotation.y = Math.sin(t*0.5)*0.08;
    head.rotation.z = Math.sin(t*0.7)*0.025;

    renderer.render(scene,camera);
  }

  resize();
  window.addEventListener("resize",resize);
  animate();

  setEmotion("neutral");

  console.log("Facial Animation V8 loaded");
})();

