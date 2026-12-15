
/* =========================================
   AI VIDEO STUDIO
   Complete app.js - Version 1.0
   ========================================= */

let projects = JSON.parse(
    localStorage.getItem("aivs_projects") || "[]"
);

let deferredInstall = null;

let sceneCanvas = null;
let sceneCtx = null;
let sceneAnimation = null;
let currentScenePrompt = "";
let currentSceneType = "fantasy";

/* =========================================
   PAGE NAVIGATION
   ========================================= */

function showPage(name) {
    document.querySelectorAll(".page").forEach(p => {
        p.classList.remove("active");
    });

    const page = document.getElementById(name + "Page");

    if (page) page.classList.add("active");

    if (name === "library") renderProjects();
    if (name === "home") renderRecent();

    if (name === "text" || name === "textToScene") {
        setTimeout(initTextToVideoModule, 100);
    }
}

/* =========================================
   PROJECT MANAGEMENT
   ========================================= */

function saveProjects() {
    localStorage.setItem(
        "aivs_projects",
        JSON.stringify(projects)
    );
}

function createProject() {
    const nameInput = document.getElementById("projectName");
    const promptInput = document.getElementById("prompt");

    const name = nameInput?.value.trim() || "New Project";
    const prompt = promptInput?.value.trim() || "";

    if (!prompt) {
        alert("ჯერ აღწერე შენი სცენა.");
        return;
    }

    const style = document.getElementById("style")?.value || "Cinematic";
    const format = document.getElementById("format")?.value || "16:9";
    const camera = document.getElementById("camera")?.value || "Static";

    const finalPrompt =
        prompt +
        "\nVisual style: " + style +
        "\nAspect ratio: " + format +
        "\nCamera movement: " + camera;

    const project = {
        id: Date.now(),
        name,
        prompt: finalPrompt,
        style,
        format,
        camera,
        date: new Date().toLocaleString()
    };

    projects.unshift(project);
    saveProjects();

    const output = document.getElementById("generatedPrompt");

    if (output) {
        output.innerText =
            "PROJECT CREATED\n\n" + finalPrompt;
    }

    renderRecent();

    // Automatically update the video studio prompt
    currentScenePrompt = prompt;
    currentSceneType = getSceneType(prompt);

    initTextToVideoModule();
}

function renderProjects() {
    const container = document.getElementById("allProjects");

    if (!container) return;

    if (!projects.length) {
        container.innerHTML =
            '<div class="empty">პროექტები ჯერ არ არის.</div>';
        return;
    }

    container.innerHTML = projects.map(p => `
        <div class="project-card">
            <b>${escapeHTML(p.name)}</b>
            <p>${escapeHTML(p.style)}</p>
            <small>${escapeHTML(p.date)}</small>
            <button class="secondary full"
                onclick="deleteProject(${p.id})">
                DELETE
            </button>
        </div>
    `).join("");
}

function renderRecent() {
    const container = document.getElementById("recentProjects");

    if (!container) return;

    if (!projects.length) {
        container.innerHTML =
            '<div class="empty">ჯერ პროექტები არ გაქვს.</div>';
        return;
    }

    container.innerHTML = projects.slice(0, 3).map(p => `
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

/* =========================================
   CHARACTERS
   ========================================= */

function createCharacter() {
    const name = document.getElementById("characterName")?.value || "";
    const type = document.getElementById("characterType")?.value || "";
    const description =
        document.getElementById("characterDescription")?.value || "";

    const result = document.getElementById("characterResult");

    if (result) {
        result.innerText =
            "CHARACTER CONCEPT\n\n" +
            "Name: " + name +
            "\nType: " + type +
            "\nDescription: " + description +
            "\n\nConcept created.";
    }
}

/* =========================================
   EFFECTS
   ========================================= */

function selectEffect(effect) {
    const result = document.getElementById("effectResult");

    if (result) {
        result.innerText =
            "SELECTED EFFECT: " + effect +
            "\n\nEffect preset selected.";
    }
}

/* =========================================
   SECURITY
   ========================================= */

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

/* =========================================
   VIDEO FILE UPLOAD
   ========================================= */

const videoInput = document.getElementById("videoFile");

if (videoInput) {
    videoInput.addEventListener("change", function(e) {
        const file = e.target.files[0];

        if (!file) return;

        const url = URL.createObjectURL(file);
        const video = document.getElementById("videoPreview");

        if (video) {
            video.src = url;
            video.style.display = "block";
        }

        const info = document.getElementById("videoInfo");

        if (info) {
            info.innerText =
                "FILE: " + file.name +
                "\nSIZE: " +
                (file.size / 1024 / 1024).toFixed(2) + " MB";
        }
    });
}

/* =========================================
   EXPORT PROJECTS
   ========================================= */

function exportProjects() {
    const blob = new Blob(
        [JSON.stringify(projects, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "AI_Video_Studio_Projects.json";
    a.click();

    setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* =========================================
   INSTALL APP
   ========================================= */

window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredInstall = e;
});

const installBtn = document.getElementById("installBtn");

if (installBtn) {
    installBtn.addEventListener("click", async () => {
        if (deferredInstall) {
            deferredInstall.prompt();
            await deferredInstall.userChoice;
            deferredInstall = null;
        } else {
            alert(
                "iPhone-ზე Safari-ში გახსენი Share → Add to Home Screen."
            );
        }
    });
}

/* =========================================
   SERVICE WORKER
   ========================================= */

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .catch(err => console.log("SW error:", err));
    });
}

/* =========================================
   TEXT TO VIDEO STUDIO
   ========================================= */

function initTextToVideoModule() {

    if (document.getElementById("textVideoStudio")) return;

    const promptInput = document.getElementById("prompt");

    if (!promptInput) {
        console.warn("Text prompt field not found.");
        return;
    }

    // Find the correct page
    const page = promptInput.closest(".page");

    if (!page) {
        console.warn("Text-to-Scene page not found.");
        return;
    }

    const studio = document.createElement("section");

    studio.id = "textVideoStudio";

    studio.style.cssText = `
        margin:20px 0;
        padding:16px;
        border-radius:18px;
        background:#171b2b;
        color:white;
        width:100%;
        box-sizing:border-box;
    `;

    studio.innerHTML = `
        <h2>🎬 Text to Video Studio</h2>

        <p>
            ტექსტიდან მოძრავი სცენის შექმნა.
        </p>

        <canvas
            id="sceneCanvas"
            width="540"
            height="960"
            style="
                display:block;
                width:100%;
                max-height:650px;
                object-fit:contain;
                border-radius:12px;
                background:#080d1c;
            ">
        </canvas>

        <div style="
            display:grid;
            gap:12px;
            margin-top:15px;
        ">

            <button id="generateSceneBtn"
                class="secondary full">
                🎥 GENERATE SCENE
            </button>

            <button id="recordSceneBtn"
                class="secondary full">
                ⏺ RECORD 6 SECOND VIDEO
            </button>

            <p id="sceneStatus">
                მზად არის გენერაციისთვის.
            </p>

        </div>
    `;

    const output = document.getElementById("generatedPrompt");

    if (output && page.contains(output)) {
        output.insertAdjacentElement("afterend", studio);
    } else {
        page.appendChild(studio);
    }

    sceneCanvas = document.getElementById("sceneCanvas");
    sceneCtx = sceneCanvas.getContext("2d");

    document.getElementById("generateSceneBtn")
        .addEventListener("click", generateScene);

    document.getElementById("recordSceneBtn")
        .addEventListener("click", recordScene);

    drawScene(0);
}

/* =========================================
   SCENE DETECTION
   ========================================= */

function getSceneType(prompt) {

    const p = String(prompt).toLowerCase();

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

/* =========================================
   GENERATE SCENE
   ========================================= */

function generateScene() {

    const promptInput = document.getElementById("prompt");

    currentScenePrompt = promptInput?.value.trim() || "";

    if (!currentScenePrompt) {
        alert("ჯერ ჩაწერე სცენის აღწერა.");
        return;
    }

    currentSceneType = getSceneType(currentScenePrompt);

    if (sceneAnimation) {
        cancelAnimationFrame(sceneAnimation);
    }

    const status = document.getElementById("sceneStatus");

    if (status) {
        status.innerText = "სცენა გენერირდება...";
    }

    const start = performance.now();

    function animate(now) {
        const elapsed = (now - start) / 1000;

        drawScene(elapsed);

        sceneAnimation = requestAnimationFrame(animate);
    }

    sceneAnimation = requestAnimationFrame(animate);

    if (status) {
        status.innerText =
            "სცენა შექმნილია: " + currentSceneType;
    }
}

/* =========================================
   DRAW SCENE
   ========================================= */

function drawScene(time) {

    if (!sceneCtx || !sceneCanvas) return;

    const ctx = sceneCtx;
    const w = sceneCanvas.width;
    const h = sceneCanvas.height;

    const type = currentSceneType;

    const backgrounds = {
        space: ["#05051d", "#26134a"],
        ocean: ["#061b3a", "#1684a5"],
        forest: ["#071c19", "#286044"],
        city: ["#11152d", "#67456f"],
        mountain: ["#17284d", "#d18b76"],
        fantasy: ["#10152f", "#713d82"]
    };

    const colors = backgrounds[type] || backgrounds.fantasy;

    const gradient = ctx.createLinearGradient(0, 0, 0, h);

    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Camera movement
    ctx.save();

    const cameraX = Math.sin(time * 0.25) * 10;
    const cameraY = Math.cos(time * 0.2) * 8;

    ctx.translate(cameraX, cameraY);

    // Sun or glowing planet
    const sunX = w * 0.72;
    const sunY = h * 0.22 + Math.sin(time) * 8;

    const sunGlow = ctx.createRadialGradient(
        sunX, sunY, 10,
        sunX, sunY, 120
    );

    sunGlow.addColorStop(0, "#fff3c0");
    sunGlow.addColorStop(0.3, "#e6a9ff");
    sunGlow.addColorStop(1, "transparent");

    ctx.fillStyle = sunGlow;
    ctx.fillRect(sunX - 120, sunY - 120, 240, 240);

    ctx.beginPath();
    ctx.arc(sunX, sunY, 38, 0, Math.PI * 2);
    ctx.fillStyle = type === "space" ? "#a88cff" : "#ffd18a";
    ctx.fill();

    // Mountains
    if (type === "mountain" || type === "fantasy") {

        ctx.fillStyle = "#263657";

        ctx.beginPath();
        ctx.moveTo(0, h * 0.65);
        ctx.lineTo(w * 0.25, h * 0.35);
        ctx.lineTo(w * 0.48, h * 0.65);
        ctx.lineTo(w * 0.7, h * 0.4);
        ctx.lineTo(w, h * 0.68);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
    }

    // Forest
    if (type === "forest" || type === "fantasy") {

        for (let i = 0; i < 12; i++) {

            const x = i * 55 - 15;
            const sway = Math.sin(time + i) * 5;
            const base = h * 0.8;

            ctx.fillStyle = "#153e35";
            ctx.fillRect(x + 22, base - 110, 12, 150);

            ctx.beginPath();
            ctx.moveTo(x + sway, base - 75);
            ctx.lineTo(x + 28, base - 240);
            ctx.lineTo(x + 65 + sway, base - 75);
            ctx.fillStyle = i % 2 ? "#164b39" : "#226448";
            ctx.fill();

            // Glowing tree lights
            ctx.beginPath();
            ctx.arc(
                x + 28 + sway,
                base - 180,
                7 + Math.sin(time * 2 + i) * 2,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = "#a8ffd8";
            ctx.shadowColor = "#55ffbb";
            ctx.shadowBlur = 20;
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    // City
    if (type === "city") {

        for (let i = 0; i < 9; i++) {

            const x = i * 65;
            const height = 180 + (i % 4) * 65;

            ctx.fillStyle = "#222943";
            ctx.fillRect(x, h * 0.78 - height, 52, height);

            ctx.fillStyle = "#ffe6a1";

            for (let y = 0; y < height - 20; y += 30) {
                ctx.fillRect(x + 10, h * 0.78 - height + y, 8, 12);
                ctx.fillRect(x + 30, h * 0.78 - height + y, 8, 12);
            }
        }
    }

    // Ocean
    if (type === "ocean") {

        for (let i = 0; i < 10; i++) {

            ctx.beginPath();

            for (let x = 0; x <= w; x += 8) {

                const y = h * 0.58 + i * 28 +
                    Math.sin(x * 0.025 + time * 2 + i) * 12;

                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }

            ctx.strokeStyle = "rgba(150,220,255,0.4)";
            ctx.lineWidth = 4;
            ctx.stroke();
        }
    }

    // Space stars
    if (type === "space") {

        for (let i = 0; i < 120; i++) {

            const x = (i * 137) % w;
            const y = (i * 71) % h;
            const glow = 0.4 + Math.sin(time * 2 + i) * 0.3;

            ctx.globalAlpha = glow;
            ctx.fillStyle = "white";
            ctx.fillRect(x, y, 2, 2);
        }

        ctx.globalAlpha = 1;
    }

    // Floating particles
    for (let i = 0; i < 45; i++) {

        const x = (i * 97 + time * (15 + i % 10)) % w;
        const y = (i * 53 + Math.sin(time + i) * 20) % h;

        ctx.beginPath();
        ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);

        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.shadowColor = "#aaffee";
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    ctx.restore();

    // Text overlay
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(15, h - 100, w - 30, 85);

    ctx.fillStyle = "white";
    ctx.font = "bold 22px Arial";
    ctx.fillText("AI VIDEO STUDIO", 30, h - 65);

    ctx.font = "14px Arial";

    const title = currentScenePrompt.slice(0, 48);

    ctx.fillText(title, 30, h - 38);
}

/* =========================================
   RECORD VIDEO
   ========================================= */

function recordScene() {

    if (!sceneCanvas) return;

    if (!window.MediaRecorder ||
        !sceneCanvas.captureStream) {

        alert("ამ ბრაუზერში ვიდეოჩაწერა მხარდაჭერილი არ არის.");
        return;
    }

    const stream = sceneCanvas.captureStream(30);

    const formats = [
        "video/mp4",
        "video/webm;codecs=vp9",
        "video/webm"
    ];

    const mimeType = formats.find(type =>
        MediaRecorder.isTypeSupported(type)
    );

    if (!mimeType) {
        alert("ვიდეოს ფორმატი ამ მოწყობილობაზე მხარდაჭერილი არ არის.");
        stream.getTracks().forEach(track => track.stop());
        return;
    }

    const chunks = [];

    let recorder;

    try {
        recorder = new MediaRecorder(stream, {
            mimeType: mimeType
        });
    } catch (error) {
        alert("ჩაწერის დაწყება ვერ მოხერხდა.");
        stream.getTracks().forEach(track => track.stop());
        return;
    }

    recorder.ondataavailable = e => {
        if (e.data && e.data.size > 0) {
            chunks.push(e.data);
        }
    };

    recorder.onstop = () => {

        const blob = new Blob(chunks, {
            type: mimeType
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;

        const extension = mimeType.includes("mp4")
            ? "mp4"
            : "webm";

        link.download = "AI_Video_Studio_Scene." + extension;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 5000);

        stream.getTracks().forEach(track => track.stop());

        const status = document.getElementById("sceneStatus");

        if (status) {
            status.innerText =
                "ვიდეო ჩაწერილია: " + extension.toUpperCase();
        }
    };

    recorder.start();

    const status = document.getElementById("sceneStatus");

    if (status) {
        status.innerText = "ვიდეო იწერება...";
    }

    setTimeout(() => {

        if (recorder.state === "recording") {
            recorder.stop();
        }

    }, 6000);
}

/* =========================================
   START APPLICATION
   ========================================= */

renderRecent();

// Wait until the page is ready
window.addEventListener("load", () => {
    initTextToVideoModule();
});

// Also initialize if the prompt is already available
if (document.readyState !== "loading") {
    initTextToVideoModule();
}


