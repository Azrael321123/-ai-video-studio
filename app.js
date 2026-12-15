
/* =========================================
   AI VIDEO STUDIO - PROCEDURAL VIDEO ENGINE
   Version 2.0
========================================= */

let projects = [];

try {
    projects = JSON.parse(localStorage.getItem("aivs_projects") || "[]");
    if (!Array.isArray(projects)) projects = [];
} catch {
    projects = [];
}

let currentScenePrompt = "";
let animationFrame = null;
let recording = false;
let mediaRecorder = null;
let recordedChunks = [];
let sceneTime = 0;

// ---------- STORAGE ----------

function saveProjects() {
    localStorage.setItem("aivs_projects", JSON.stringify(projects));
}

// ---------- PAGE NAVIGATION ----------

function showPage(name) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const page = document.getElementById(name + "Page");

    if (page) page.classList.add("active");

    if (name === "library") renderProjects();
    if (name === "home") renderRecent();

    if (name === "create") {
        initializeVideoStudio();
    }
}

// ---------- PROJECT CREATION ----------

function createProject() {
    const name = document.getElementById("projectName").value.trim();
    const prompt = document.getElementById("prompt").value.trim();
    const style = document.getElementById("style").value;
    const format = document.getElementById("format").value;
    const camera = document.getElementById("camera").value;

    if (!prompt) {
        alert("გთხოვ, აღწერე შენი სცენა.");
        return;
    }

    const project = {
        id: Date.now(),
        name: name || "Untitled Project",
        prompt,
        style,
        format,
        camera,
        date: new Date().toLocaleString()
    };

    projects.unshift(project);
    saveProjects();

    document.getElementById("generatedPrompt").innerHTML = `
        <h3>PROJECT CREATED</h3>
        <p>${escapeHTML(prompt)}</p>
        <p>Visual style: ${escapeHTML(style)}</p>
        <p>Aspect ratio: ${escapeHTML(format)}</p>
        <p>Camera movement: ${escapeHTML(camera)}</p>
        <p>ახლა დააჭირე GENERATE SCENE ღილაკს.</p>
    `;

    currentScenePrompt = prompt;
    renderRecent();
}

// ---------- PROJECT LIST ----------

function renderProjects() {
    const container = document.getElementById("allProjects");
    if (!container) return;

    if (!projects.length) {
        container.innerHTML = '<div class="empty">პროექტები ჯერ არ არის.</div>';
        return;
    }

    container.innerHTML = projects.map(project => `
        <div class="result project-card">
            <h3>${escapeHTML(project.name)}</h3>
            <p>${escapeHTML(project.prompt)}</p>
            <small>${escapeHTML(project.date || "")}</small>
            <button class="secondary full"
                onclick="loadProject(${project.id})">
                OPEN PROJECT
            </button>
            <button class="secondary full"
                onclick="deleteProject(${project.id})">
                DELETE
            </button>
        </div>
    `).join("");
}

function renderRecent() {
    const container = document.getElementById("recentProjects");
    if (!container) return;

    if (!projects.length) {
        container.innerHTML = '<div class="empty">ჯერ პროექტები არ გაქვს.</div>';
        return;
    }

    container.innerHTML = projects.slice(0, 3).map(project => `
        <div class="result">
            <b>${escapeHTML(project.name)}</b>
            <p>${escapeHTML(project.prompt)}</p>
        </div>
    `).join("");
}

function loadProject(id) {
    const project = projects.find(item => item.id === id);
    if (!project) return;

    document.getElementById("projectName").value = project.name;
    document.getElementById("prompt").value = project.prompt;
    document.getElementById("style").value = project.style;
    document.getElementById("format").value = project.format;
    document.getElementById("camera").value = project.camera;

    currentScenePrompt = project.prompt;
    showPage("create");
}

function deleteProject(id) {
    if (!confirm("წავშალოთ ეს პროექტი?")) return;

    projects = projects.filter(item => item.id !== id);
    saveProjects();
    renderProjects();
    renderRecent();
}

// ---------- CHARACTER STUDIO ----------

function createCharacter() {
    const name = document.getElementById("characterName").value.trim();
    const type = document.getElementById("characterType").value;
    const description = document.getElementById("characterDescription").value.trim();

    if (!description) {
        alert("აღწერე პერსონაჟი.");
        return;
    }

    document.getElementById("characterResult").innerHTML = `
        <h3>CHARACTER CREATED</h3>
        <p>Name: ${escapeHTML(name || "Unnamed")}</p>
        <p>Type: ${escapeHTML(type)}</p>
        <p>${escapeHTML(description)}</p>
    `;
}

// ---------- EFFECTS STUDIO ----------

function selectEffect(effect) {
    document.getElementById("effectResult").innerHTML = `
        <h3>${escapeHTML(effect)} EFFECT</h3>
        <p>არჩეული ეფექტი: ${escapeHTML(effect)}</p>
        <p>ეფექტის ინტეგრაცია ვიდეოძრავში შემდეგ ეტაპზე დაემატება.</p>
    `;
}

// ---------- TEXT TO VIDEO STUDIO ----------

function initializeVideoStudio() {
    const page = document.getElementById("createPage");
    if (!page || document.getElementById("videoStudio")) return;

    const studio = document.createElement("div");
    studio.id = "videoStudio";

    studio.innerHTML = `
        <div style="
            margin-top:25px;
            padding:16px;
            border:1px solid #38345e;
            border-radius:18px;
            background:#111124;
            color:white;
        ">
            <h2 style="margin-top:0;">TEXT TO VIDEO STUDIO</h2>

            <p style="color:#aaa;">
                შენი სცენის ვიზუალური გენერატორი
            </p>

            <div style="
                width:100%;
                max-width:420px;
                margin:auto;
                background:#050509;
                border-radius:14px;
                overflow:hidden;
            ">
                <canvas id="sceneCanvas"
                    width="540"
                    height="960"
                    style="display:block;width:100%;height:auto;">
                </canvas>
            </div>

            <div id="sceneStatus"
                style="padding:12px;color:#aaa;text-align:center;">
                სცენა ჯერ არ არის გენერირებული.
            </div>

            <button id="generateSceneBtn"
                class="primary full"
                style="margin-top:10px;">
                GENERATE SCENE
            </button>

            <button id="recordSceneBtn"
                class="secondary full"
                style="margin-top:10px;">
                RECORD VIDEO
            </button>

            <button id="stopRecordBtn"
                class="secondary full"
                style="margin-top:10px;"
                disabled>
                STOP & SAVE VIDEO
            </button>

            <p style="font-size:12px;color:#888;">
                ვიდეოს ჩაწერა დამოკიდებულია ბრაუზერის მხარდაჭერაზე.
            </p>
        </div>
    `;

    const result = document.getElementById("generatedPrompt");

    if (result) {
        result.insertAdjacentElement("afterend", studio);
    } else {
        page.appendChild(studio);
    }

    document.getElementById("generateSceneBtn")
        .addEventListener("click", generateScene);

    document.getElementById("recordSceneBtn")
        .addEventListener("click", recordScene);

    document.getElementById("stopRecordBtn")
        .addEventListener("click", stopRecording);

    drawScene();
}

// ---------- SCENE CLASSIFICATION ----------

function getSceneType(prompt) {
    const p = prompt.toLowerCase();

    if (/forest|wood|tree|ტყე|ხე/.test(p)) return "forest";
    if (/city|building|ქალაქ|შენობ/.test(p)) return "city";
    if (/space|planet|galaxy|cosmos|კოსმოს|პლანეტ/.test(p)) return "space";
    if (/ocean|sea|water|ზღვა|ოკეან/.test(p)) return "ocean";
    if (/mountain|snow|მთა|თოვლ/.test(p)) return "mountain";
    if (/desert|უდაბნო/.test(p)) return "desert";

    return "fantasy";
}

// ---------- GENERATE SCENE ----------

function generateScene() {
    const promptInput = document.getElementById("prompt");

    const prompt = promptInput ? promptInput.value.trim() : "";

    if (!prompt) {
        alert("ჯერ აღწერე სცენა Text to Scene ველში.");
        return;
    }

    currentScenePrompt = prompt;
    sceneTime = 0;

    const status = document.getElementById("sceneStatus");
    if (status) {
        status.textContent = "სცენა გენერირდება...";
    }

    drawScene();

    if (status) {
        status.textContent =
            "SCENE GENERATED — " + getSceneType(prompt).toUpperCase();
    }
}

// ---------- PROCEDURAL GRAPHICS ENGINE ----------

function drawScene() {
    const canvas = document.getElementById("sceneCanvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    const prompt = currentScenePrompt.toLowerCase();
    const type = getSceneType(prompt);

    sceneTime += 0.015;

    ctx.clearRect(0, 0, w, h);

    // SKY
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#08071c");
    sky.addColorStop(0.55, "#24204b");
    sky.addColorStop(1, "#090914");

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // STARS
    for (let i = 0; i < 90; i++) {
        const x = (i * 137.5) % w;
        const y = (i * 83.7) % 570;
        const glow = 0.4 + Math.sin(sceneTime * 2 + i) * 0.4;

        ctx.fillStyle = `rgba(255,255,255,${glow})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    if (type === "forest") drawForest(ctx, w, h);
    else if (type === "city") drawCity(ctx, w, h);
    else if (type === "space") drawSpace(ctx, w, h);
    else if (type === "ocean") drawOcean(ctx, w, h);
    else if (type === "mountain") drawMountain(ctx, w, h);
    else if (type === "desert") drawDesert(ctx, w, h);
    else drawFantasy(ctx, w, h);

    // FLOATING LIGHTS
    for (let i = 0; i < 32; i++) {
        const x = (i * 97 + Math.sin(sceneTime + i) * 28 + w) % w;
        const y = (i * 113 + Math.cos(sceneTime + i) * 35 + h) % h;

        ctx.fillStyle = "rgba(130,230,255,0.65)";
        ctx.shadowColor = "#70dfff";
        ctx.shadowBlur = 15;

        ctx.beginPath();
        ctx.arc(x, y, 2 + Math.sin(sceneTime + i) * 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.shadowBlur = 0;

    // CINEMATIC VIGNETTE
    const vignette = ctx.createRadialGradient(
        w / 2, h / 2, 150,
        w / 2, h / 2, 650
    );

    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,0.55)");

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    animationFrame = requestAnimationFrame(drawScene);
}

// ---------- FOREST ----------

function drawForest(ctx, w, h) {
    ctx.fillStyle = "#101b27";
    ctx.fillRect(0, 580, w, 380);

    for (let i = 0; i < 11; i++) {
        const x = i * 65 - 20;
        const height = 300 + Math.sin(i * 3) * 90;

        ctx.fillStyle = i % 2 ? "#102d2c" : "#142b38";

        ctx.beginPath();
        ctx.moveTo(x, 740);
        ctx.lineTo(x + 35, 740 - height);
        ctx.lineTo(x + 80, 740);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#091b20";
        ctx.fillRect(x + 33, 720, 12, 220);
    }

    // GLOWING TREES
    for (let i = 0; i < 6; i++) {
        const x = 35 + i * 100;
        const y = 580 + Math.sin(sceneTime + i) * 8;

        ctx.shadowColor = "#42e6bc";
        ctx.shadowBlur = 35;

        ctx.fillStyle = "rgba(50,220,170,0.7)";
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    }

    // FOREST PATH
    ctx.fillStyle = "#27302f";
    ctx.beginPath();
    ctx.moveTo(190, 960);
    ctx.lineTo(350, 960);
    ctx.lineTo(290, 660);
    ctx.lineTo(250, 660);
    ctx.closePath();
    ctx.fill();
}

// ---------- CITY ----------

function drawCity(ctx, w, h) {
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 590, w, 370);

    for (let i = 0; i < 8; i++) {
        const x = i * 75;
        const height = 170 + (i * 57) % 190;

        ctx.fillStyle = "#20243b";
        ctx.fillRect(x, 780 - height, 65, height + 180);

        for (let j = 0; j < 9; j++) {
            ctx.fillStyle = j % 2 ? "#f6c96c" : "#6cb8e8";
            ctx.fillRect(x + 12, 620 - height + j * 25, 8, 12);
            ctx.fillRect(x + 38, 620 - height + j * 25, 8, 12);
        }
    }

    ctx.fillStyle = "#080a12";
    ctx.fillRect(0, 820, w, 140);
}

// ---------- SPACE ----------

function drawSpace(ctx, w, h) {
    ctx.fillStyle = "#16133a";
    ctx.beginPath();
    ctx.arc(270, 470, 160, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = "#9e6bff";
    ctx.shadowBlur = 70;

    ctx.fillStyle = "#7756b8";
    ctx.beginPath();
    ctx.arc(270, 470, 130, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.strokeStyle = "rgba(220,190,255,0.5)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(270, 470, 210, 55, -0.3, 0, Math.PI * 2);
    ctx.stroke();
}

// ---------- OCEAN ----------

function drawOcean(ctx, w, h) {
    const water = ctx.createLinearGradient(0, 570, 0, h);
    water.addColorStop(0, "#126c8d");
    water.addColorStop(1, "#03172c");

    ctx.fillStyle = water;
    ctx.fillRect(0, 570, w, 390);

    for (let i = 0; i < 18; i++) {
        const y = 600 + i * 20;
        const shift = Math.sin(sceneTime * 2 + i) * 25;

        ctx.strokeStyle = "rgba(130,220,255,0.35)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(shift, y);
        ctx.lineTo(w - shift, y + 5);
        ctx.stroke();
    }
}

// ---------- MOUNTAINS ----------

function drawMountain(ctx, w, h) {
    for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? "#303c57" : "#1c2944";

        ctx.beginPath();
        ctx.moveTo(i * 140 - 100, 700);
        ctx.lineTo(i * 140 + 30, 260 + (i % 2) * 90);
        ctx.lineTo(i * 140 + 180, 700);
        ctx.closePath();
        ctx.fill();
    }

    ctx.fillStyle = "#e7efff";
    ctx.beginPath();
    ctx.moveTo(150, 470);
    ctx.lineTo(230, 330);
    ctx.lineTo(290, 470);
    ctx.closePath();
    ctx.fill();
}

// ---------- DESERT ----------

function drawDesert(ctx, w, h) {
    ctx.fillStyle = "#9b6848";
    ctx.fillRect(0, 620, w, 340);

    for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? "#a9784f" : "#c18b5c";
        ctx.beginPath();
        ctx.ellipse(i * 170, 760 + i * 35, 240, 100, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ---------- FANTASY ----------

function drawFantasy(ctx, w, h) {
    ctx.fillStyle = "#272044";
    ctx.beginPath();
    ctx.arc(270, 420, 145, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = "#ba76ff";
    ctx.shadowBlur = 60;

    ctx.fillStyle = "#b98aff";
    ctx.beginPath();
    ctx.arc(270, 420, 90, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#151329";
    ctx.beginPath();
    ctx.moveTo(0, 720);
    ctx.lineTo(130, 560);
    ctx.lineTo(270, 740);
    ctx.lineTo(400, 540);
    ctx.lineTo(540, 720);
    ctx.lineTo(540, 960);
    ctx.lineTo(0, 960);
    ctx.closePath();
    ctx.fill();
}

// ---------- VIDEO RECORDING ----------

function recordScene() {
    const canvas = document.getElementById("sceneCanvas");

    if (!canvas || !canvas.captureStream || !window.MediaRecorder) {
        alert("ამ ბრაუზერში ვიდეოს ჩაწერა მხარდაჭერილი არ არის.");
        return;
    }

    if (recording) return;

    let stream;

    try {
        stream = canvas.captureStream(30);
    } catch (error) {
        alert("ვიდეოს ჩაწერა ვერ დაიწყო.");
        return;
    }

    const types = [
        "video/mp4",
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm"
    ];

    const supportedType = types.find(type =>
        MediaRecorder.isTypeSupported(type)
    );

    try {
        mediaRecorder = supportedType
            ? new MediaRecorder(stream, { mimeType: supportedType })
            : new MediaRecorder(stream);
    } catch (error) {
        alert("ვიდეოს ფორმატი არ არის მხარდაჭერილი.");
        stream.getTracks().forEach(track => track.stop());
        return;
    }

    recordedChunks = [];

    mediaRecorder.ondataavailable = event => {
        if (event.data && event.data.size > 0) {
            recordedChunks.push(event.data);
        }
    };

    mediaRecorder.onstop = () => {
        const mime = mediaRecorder.mimeType || "video/webm";
        const blob = new Blob(recordedChunks, { type: mime });
        const url = URL.createObjectURL(blob);

        const extension = mime.includes("mp4") ? "mp4" : "webm";

        const link = document.createElement("a");
        link.href = url;
        link.download = "ai-video-studio-scene." + extension;
        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 60000);

        stream.getTracks().forEach(track => track.stop());

        document.getElementById("sceneStatus").textContent =
            "ვიდეო შენახვისთვის მომზადებულია.";
    };

    mediaRecorder.start();
    recording = true;

    document.getElementById("recordSceneBtn").disabled = true;
    document.getElementById("stopRecordBtn").disabled = false;

    document.getElementById("sceneStatus").textContent =
        "მიმდინარეობს ვიდეოს ჩაწერა...";
}

function stopRecording() {
    if (!mediaRecorder || !recording) return;

    mediaRecorder.stop();
    recording = false;

    document.getElementById("recordSceneBtn").disabled = false;
    document.getElementById("stopRecordBtn").disabled = true;
}

// ---------- EXPORT ----------

function exportProjects() {
    const blob = new Blob(
        [JSON.stringify(projects, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ai-video-studio-projects.json";
    link.click();

    URL.revokeObjectURL(url);
}

// ---------- VIDEO LAB ----------

function initializeVideoLab() {
    const input = document.getElementById("videoFile");
    const preview = document.getElementById("videoPreview");
    const info = document.getElementById("videoInfo");

    if (!input || input.dataset.ready) return;
    input.dataset.ready = "true";

    input.addEventListener("change", () => {
        const file = input.files[0];
        if (!file) return;

        preview.src = URL.createObjectURL(file);

        info.textContent =
            file.name + " — " +
            (file.size / 1024 / 1024).toFixed(2) + " MB";
    });
}

// ---------- INSTALL PWA ----------

let installPrompt = null;

window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
});

document.addEventListener("click", async event => {
    if (event.target.id !== "installBtn") return;

    if (!installPrompt) {
        alert("iPhone-ზე Safari-ის Share მენიუდან აირჩიე Add to Home Screen.");
        return;
    }

    installPrompt.prompt();
    installPrompt = null;
});

// ---------- HELPERS ----------

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// ---------- STARTUP ----------

function initializeApp() {
    renderRecent();
    initializeVideoStudio();
    initializeVideoLab();

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./sw.js")
            .catch(error => console.log("Service Worker:", error));
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp);
} else {
    initializeApp();
}
