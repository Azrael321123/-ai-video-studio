let projects = JSON.parse(
    localStorage.getItem("aivs_projects") || "[]"
);

let deferredInstall = null;

function showPage(name) {
    document.querySelectorAll(".page").forEach(
        p => p.classList.remove("active")
    );

    let page = document.getElementById(name + "Page");

    if (page) page.classList.add("active");

    if (name === "library") renderProjects();
    if (name === "home") renderRecent();
}

function saveProjects() {
    localStorage.setItem(
        "aivs_projects",
        JSON.stringify(projects)
    );
}

function createProject() {
    let name = document.getElementById("projectName").value.trim();
    let prompt = document.getElementById("prompt").value.trim();

    if (!prompt) {
        alert("ჯერ აღწერე შენი სცენა.");
        return;
    }

    if (!name) name = "New Project";

    let style = document.getElementById("style").value;
    let format = document.getElementById("format").value;
    let camera = document.getElementById("camera").value;

    let finalPrompt =
        prompt +
        "\nVisual style: " + style +
        "\nAspect ratio: " + format +
        "\nCamera movement: " + camera;

    let project = {
        id: Date.now(),
        name: name,
        prompt: finalPrompt,
        style: style,
        format: format,
        camera: camera,
        date: new Date().toLocaleString()
    };

    projects.unshift(project);
    saveProjects();

    document.getElementById("generatedPrompt").innerText =
        "PROJECT CREATED\n\n" + finalPrompt;

    renderRecent();
}

function renderProjects() {
    let container = document.getElementById("allProjects");

    if (!projects.length) {
        container.innerHTML = '<div class="empty">პროექტები ჯერ არ არის.</div>';
        return;
    }

    container.innerHTML = projects.map(p => `
        <div class="project-card">
            <b>${escapeHTML(p.name)}</b>
            <p>${escapeHTML(p.style)}</p>
            <small>${escapeHTML(p.date)}</small>
            <button class="secondary full"
            onclick="deleteProject(${p.id})">DELETE</button>
        </div>
    `).join("");
}

function renderRecent() {
    let container = document.getElementById("recentProjects");

    if (!projects.length) {
        container.innerHTML = '<div class="empty">ჯერ პროექტები არ გაქვს.</div>';
        return;
    }

    container.innerHTML = projects.slice(0,3).map(p => `
        <div class="project-card">
            <b>${escapeHTML(p.name)}</b>
            <small>${escapeHTML(p.date)}</small>
        </div>
    `).join("");
}

function deleteProject(id) {
    projects = projects.filter(p => p.id !== id);
    saveProjects();
    renderProjects();
    renderRecent();
}

function createCharacter() {
    let name = document.getElementById("characterName").value;
    let type = document.getElementById("characterType").value;
    let description = document.getElementById("characterDescription").value;

    document.getElementById("characterResult").innerText =
        "CHARACTER CONCEPT\n\n" +
        "Name: " + name +
        "\nType: " + type +
        "\nDescription: " + description +
        "\n\nConcept saved in current session.";
}

function selectEffect(effect) {
    document.getElementById("effectResult").innerText =
        "SELECTED EFFECT: " + effect +
        "\n\nEffect preset selected. Rendering module will be added in a later version.";
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&":"&amp;",
        "<":"&lt;",
        ">":"&gt;",
        '"':"&quot;",
        "'":"&#39;"
    }[c]));
}

document.getElementById("videoFile").addEventListener("change", function(e) {
    let file = e.target.files[0];

    if (!file) return;

    let url = URL.createObjectURL(file);
    let video = document.getElementById("videoPreview");

    video.src = url;
    video.style.display = "block";

    document.getElementById("videoInfo").innerText =
        "FILE: " + file.name +
        "\nSIZE: " + (file.size / 1024 / 1024).toFixed(2) + " MB";
});

function exportProjects() {
    let blob = new Blob(
        [JSON.stringify(projects, null, 2)],
        {type:"application/json"}
    );

    let url = URL.createObjectURL(blob);
    let a = document.createElement("a");

    a.href = url;
    a.download = "AI_Video_Studio_Projects.json";
    a.click();

    URL.revokeObjectURL(url);
}

window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredInstall = e;
});

document.getElementById("installBtn").addEventListener("click", async () => {
    if (deferredInstall) {
        deferredInstall.prompt();
        await deferredInstall.userChoice;
        deferredInstall = null;
    } else {
        alert("iPhone-ზე Safari-ში გახსენი Share → Add to Home Screen.");
    }
});

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
        .catch(err => console.log("SW error:", err));
    });
}

renderRecent();

// ======================================
// AI VIDEO STUDIO - TEXT TO VIDEO v1.0
// Local procedural video generator
// ======================================

let sceneCanvas = null;
let sceneCtx = null;
let sceneAnimation = null;
let currentScenePrompt = "";

function initTextToVideoModule() {
    const result = document.getElementById("generatedPrompt");

    if (!result || document.getElementById("textVideoStudio")) return;

    const studio = document.createElement("div");
    studio.id = "textVideoStudio";

    studio.style.cssText = `
        margin-top:20px;
        padding:16px;
        border-radius:16px;
        background:#171b2b;
        color:white;
    `;

    studio.innerHTML = `
        <h2>🎬 Text to Video Studio</h2>

        <p>შექმენი მოძრავი სცენა ტექსტური აღწერიდან.</p>

        <canvas id="sceneCanvas"
            width="960"
            height="540"
            style="
                width:100%;
                border-radius:12px;
                background:#080d1c;
            ">
        </canvas>

        <div style="display:grid;gap:10px;margin-top:15px;">

            <button id="generateSceneBtn"
                class="secondary full">
                🎥 Generate Scene
            </button>

            <button id="recordSceneBtn"
                class="secondary full">
                ⏺ Record 6 Second Video
            </button>

            <p id="sceneStatus">
                მზად არის გენერაციისთვის.
            </p>

        </div>
    `;

    result.insertAdjacentElement("afterend", studio);

    sceneCanvas = document.getElementById("sceneCanvas");
    sceneCtx = sceneCanvas.getContext("2d");

    document.getElementById("generateSceneBtn")
        .addEventListener("click", generateScene);

    document.getElementById("recordSceneBtn")
        .addEventListener("click", recordScene);

    drawScene(0);
}

function getSceneType(prompt) {
    const p = prompt.toLowerCase();

    if (/space|planet|galaxy|სივრცე|კოსმოსი|პლანეტა/.test(p))
        return "space";

    if (/ocean|sea|წყალი|ზღვა|ოკეანე/.test(p))
        return "ocean";

    if (/forest|tree|ტყე|ხე/.test(p))
        return "forest";

    if (/city|building|ქალაქი|შენობა/.test(p))
        return "city";

    if (/mountain|მთა|მთები/.test(p))
        return "mountain";

    return "fantasy";
}

function generateScene() {
    const promptInput = document.getElementById("prompt");

    currentScenePrompt = promptInput
        ? promptInput.value.trim()
        : "";

    if (!currentScenePrompt) {
        alert("ჯერ ჩაწერე სცენის აღწერა.");
        return;
    }

    if (sceneAnimation) {
        cancelAnimationFrame(sceneAnimation);
    }

    document.getElementById("sceneStatus").innerText =
        "სცენა გენერირდება...";

    drawScene(0);

    const start = performance.now();

    function animate(now) {
        const elapsed = (now - start) / 1000;

        drawScene(elapsed);

        sceneAnimation = requestAnimationFrame(animate);
    }

    sceneAnimation = requestAnimationFrame(animate);

    document.getElementById("sceneStatus").innerText =
        "სცენა შექმნილია: " + getSceneType(currentScenePrompt);
}

function drawScene(time) {
    if (!sceneCtx) return;

    const ctx = sceneCtx;
    const w = sceneCanvas.width;
    const h = sceneCanvas.height;

    const type = getSceneType(currentScenePrompt);

    const backgrounds = {
        space: ["#05051d", "#26134a"],
        ocean: ["#061b3a", "#1684a5"],
        forest: ["#071c19", "#286044"],
        city: ["#11152d", "#67456f"],
        mountain: ["#17284d", "#d18b76"],
        fantasy: ["#10152f", "#713d82"]
    };

    const colors = backgrounds[type];

    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.save();

    const cameraX = Math.sin(time * 0.25) * 18;
    const cameraY = Math.cos(time * 0.2) * 8;

    ctx.translate(cameraX, cameraY);

    // Sun / planet
    const sunX = 730;
    const sunY = 145 + Math.sin(time) * 8;

    ctx.beginPath();
    ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
    ctx.fillStyle = type === "space" ? "#a88cff" : "#ffd18a";
    ctx.fill();

    if (type === "mountain" || type === "fantasy") {
        ctx.fillStyle = "#263657";
        ctx.beginPath();
        ctx.moveTo(0, 420);
        ctx.lineTo(210, 180);
        ctx.lineTo(390, 420);
        ctx.lineTo(570, 210);
        ctx.lineTo(850, 430);
        ctx.lineTo(960, 300);
        ctx.lineTo(1100, 540);
        ctx.lineTo(0, 540);
        ctx.fill();
    }

    if (type === "forest") {
        for (let i = 0; i < 14; i++) {
            const x = i * 85;
            const sway = Math.sin(time + i) * 7;

            ctx.fillStyle = "#153e35";
            ctx.fillRect(x + 25, 310, 18, 230);

            ctx.beginPath();
            ctx.moveTo(x + sway, 360);
            ctx.lineTo(x + 34, 180);
            ctx.lineTo(x + 75 + sway, 360);
            ctx.fill();
        }
    }

    if (type === "city") {
        for (let i = 0; i < 12; i++) {
            const x = i * 85;
            const height = 130 + (i % 4) * 45;

            ctx.fillStyle = "#222943";
            ctx.fillRect(x, 480 - height, 65, height);

            ctx.fillStyle = "#ffe6a1";

            for (let y = 0; y < height - 20; y += 30) {
                ctx.fillRect(x + 12, 495 - height + y, 9, 12);
                ctx.fillRect(x + 38, 495 - height + y, 9, 12);
            }
        }
    }

    if (type === "ocean") {
        for (let i = 0; i < 8; i++) {
            ctx.beginPath();

            for (let x = 0; x <= w; x += 10) {
                const y = 360 + i * 24 +
                    Math.sin(x * 0.018 + time * 2 + i) * 12;

                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }

            ctx.strokeStyle = "rgba(150,220,255,0.4)";
            ctx.lineWidth = 5;
            ctx.stroke();
        }
    }

    if (type === "space") {
        for (let i = 0; i < 100; i++) {
            const x = (i * 137) % w;
            const y = (i * 71) % h;
            const glow = 0.4 + Math.sin(time * 2 + i) * 0.3;

            ctx.globalAlpha = glow;
            ctx.fillStyle = "white";
            ctx.fillRect(x, y, 3, 3);
        }

        ctx.globalAlpha = 1;
    }

    // Animated particles
    for (let i = 0; i < 35; i++) {
        const x = (i * 97 + time * (15 + i % 10)) % w;
        const y = (i * 53 + Math.sin(time + i) * 20) % h;

        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fill();
    }

    ctx.restore();

    // Scene title
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(25, h - 90, w - 50, 65);

    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.fillText("AI VIDEO STUDIO", 45, h - 55);

    ctx.font = "16px Arial";
    ctx.fillText(
        currentScenePrompt.slice(0, 85),
        45,
        h - 30
    );
}

function recordScene() {
    if (!sceneCanvas) return;

    if (!window.MediaRecorder ||
        !sceneCanvas.captureStream) {
        alert("ამ ბრაუზერში ვიდეოჩაწერა მხარდაჭერილი არ არის.");
        return;
    }

    const stream = sceneCanvas.captureStream(30);

    let mimeType = "";

    if (MediaRecorder.isTypeSupported("video/webm;codecs=vp9")) {
        mimeType = "video/webm;codecs=vp9";
    } else if (MediaRecorder.isTypeSupported("video/webm")) {
        mimeType = "video/webm";
    }

    if (!mimeType) {
        alert("ვიდეოს ფორმატი ამ მოწყობილობაზე მხარდაჭერილი არ არის.");
        return;
    }

    const chunks = [];

    const recorder = new MediaRecorder(stream, {
        mimeType: mimeType
    });

    recorder.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "AI_Video_Studio_Scene.webm";
        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 3000);

        stream.getTracks().forEach(track => track.stop());

        document.getElementById("sceneStatus").innerText =
            "ვიდეო ჩაწერილია. შეამოწმე ჩამოტვირთვები.";
    };

    recorder.start();

    document.getElementById("sceneStatus").innerText =
        "ვიდეო იწერება...";

    setTimeout(() => {
        if (recorder.state === "recording") {
            recorder.stop();
        }
    }, 6000);
}

initTextToVideoModule();
