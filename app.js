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