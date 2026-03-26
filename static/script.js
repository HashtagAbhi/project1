const resumeInput = document.getElementById("resumeInput");
const uploadBtn = document.getElementById("uploadBtn");
const analyzeBtn = document.getElementById("analyzeBtn");
const downloadBtn = document.getElementById("downloadBtn");
const dropZone = document.getElementById("dropZone");
const statusSection = document.getElementById("statusSection");
const previewSection = document.getElementById("previewSection");
const resultsSection = document.getElementById("resultsSection");
const resumePreview = document.getElementById("resumePreview");
const uploadedFileName = document.getElementById("uploadedFileName");
const reportTimestamp = document.getElementById("reportTimestamp");
const previewMeta = document.getElementById("previewMeta");
const selectedFileLabel = document.getElementById("selectedFileLabel");
const previewState = document.getElementById("previewState");
const reportState = document.getElementById("reportState");
const detectedSkillsCount = document.getElementById("detectedSkillsCount");
const suggestedSkillsCount = document.getElementById("suggestedSkillsCount");
const dropzoneTitle = document.getElementById("dropzoneTitle");
const dropzoneSubtitle = document.getElementById("dropzoneSubtitle");
const uploadConfirmation = document.getElementById("uploadConfirmation");
const uploadConfirmationIcon = document.getElementById("uploadConfirmationIcon");
const uploadConfirmationTitle = document.getElementById("uploadConfirmationTitle");
const uploadConfirmationText = document.getElementById("uploadConfirmationText");
const scoreValue = document.getElementById("scoreValue");
const scoreProgress = document.getElementById("scoreProgress");
const scoreRing = document.querySelector(".score-ring");

let uploadedResumeText = "";
let latestAnalysisResult = null;

const statusConfig = {
    info: { icon: "fa-circle-info", label: "Update" },
    primary: { icon: "fa-bolt", label: "Working" },
    success: { icon: "fa-circle-check", label: "Success" },
    warning: { icon: "fa-triangle-exclamation", label: "Attention" },
    danger: { icon: "fa-circle-xmark", label: "Error" },
};

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => {
        const map = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };
        return map[char];
    });
}

function showStatus(message, type = "info") {
    const config = statusConfig[type] || statusConfig.info;
    const isLoading = type === "primary";
    const lead = isLoading
        ? '<span class="loading-indicator" aria-hidden="true"></span>'
        : `<i class="fa-solid ${config.icon}" aria-hidden="true"></i>`;

    statusSection.innerHTML = `
        <article class="status-message ${type}">
            ${lead}
            <div>
                <strong>${config.label}</strong>
                <p>${escapeHtml(message)}</p>
            </div>
        </article>
    `;
}

function setButtonLoading(button, isLoading, idleHtml, loadingHtml) {
    if (isLoading) {
        button.disabled = true;
        button.innerHTML = loadingHtml;
        return;
    }

    button.disabled = false;
    button.innerHTML = idleHtml;
}

function animateNumber(element, targetValue) {
    const currentValue = Number(element.textContent) || 0;
    const startTime = performance.now();
    const duration = 700;

    function step(timestamp) {
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const nextValue = Math.round(currentValue + (targetValue - currentValue) * eased);
        element.textContent = String(nextValue);

        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }

    requestAnimationFrame(step);
}

function updateScore(score) {
    const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
    animateNumber(scoreValue, safeScore);
    scoreProgress.style.width = `${safeScore}%`;

    const degree = Math.round((safeScore / 100) * 360);
    scoreRing.style.background =
        `conic-gradient(#15130f 0deg, #15130f ${degree}deg, rgba(21, 19, 15, 0.14) ${degree}deg)`;
}

function updateKeywordCounts(keywordData = {}) {
    const matchedCount = keywordData.matched_skills?.length || 0;
    const suggestedCount = keywordData.suggested_skills?.length || 0;

    detectedSkillsCount.textContent = String(matchedCount).padStart(2, "0");
    suggestedSkillsCount.textContent = String(suggestedCount).padStart(2, "0");
}

function renderList(elementId, items) {
    const list = document.getElementById(elementId);
    list.innerHTML = "";

    const safeItems = items && items.length ? items : ["No items available."];
    safeItems.forEach((item) => {
        const listItem = document.createElement("li");
        listItem.textContent = item;
        list.appendChild(listItem);
    });
}

function renderChips(elementId, items, secondary = false) {
    const container = document.getElementById(elementId);
    container.innerHTML = "";

    if (!items || items.length === 0) {
        container.innerHTML = '<span class="subtle-pill">No keywords found.</span>';
        return;
    }

    items.forEach((item) => {
        const chip = document.createElement("span");
        chip.className = `chip ${secondary ? "secondary" : ""}`.trim();
        chip.textContent = item;
        container.appendChild(chip);
    });
}

function updatePreviewMetaData(text) {
    const characterCount = text.length;
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
    previewMeta.textContent = `${characterCount.toLocaleString()} chars / ${wordCount.toLocaleString()} words`;
}

function setPreviewState(hasPreview) {
    previewState.textContent = hasPreview ? "Ready" : "Waiting";
}

function setReportState(value) {
    reportState.textContent = value;
}

function setUploadConfirmation(state, options = {}) {
    const fileName = options.fileName || "";
    const configMap = {
        idle: {
            icon: "fa-circle",
            title: "Waiting for upload",
            text: "Choose a file, then click Upload Resume.",
            className: "",
        },
        selected: {
            icon: "fa-file-lines",
            title: "File selected",
            text: fileName ? `${fileName} is selected and ready to upload.` : "Your file is ready to upload.",
            className: "",
        },
        loading: {
            icon: "fa-rotate",
            title: "Uploading resume",
            text: "Extracting resume text and preparing the preview.",
            className: "is-loading",
        },
        ready: {
            icon: "fa-circle-check",
            title: "Upload complete",
            text: fileName
                ? `${fileName} was uploaded successfully. You can analyze it now.`
                : "Your resume was uploaded successfully. You can analyze it now.",
            className: "is-ready",
        },
        error: {
            icon: "fa-triangle-exclamation",
            title: "Upload failed",
            text: options.message || "Please try uploading the document again.",
            className: "",
        },
    };

    const config = configMap[state] || configMap.idle;
    uploadConfirmation.className = "upload-confirmation";
    if (config.className) {
        uploadConfirmation.classList.add(config.className);
    }
    uploadConfirmationIcon.className = `fa-solid ${config.icon}`;
    uploadConfirmationTitle.textContent = config.title;
    uploadConfirmationText.textContent = config.text;
}

function setDropzoneState(state, fileName = "") {
    dropZone.classList.remove("has-file", "is-uploaded");

    if (state === "selected") {
        dropZone.classList.add("has-file");
        dropzoneTitle.textContent = fileName ? `${fileName} selected` : "Resume selected";
        dropzoneSubtitle.textContent = "Click Upload Resume to extract text and unlock analysis.";
        return;
    }

    if (state === "uploaded") {
        dropZone.classList.add("is-uploaded");
        dropzoneTitle.textContent = "Resume uploaded successfully";
        dropzoneSubtitle.textContent = fileName
            ? `${fileName} is ready. You can analyze it now or replace it.`
            : "Your document is ready. You can analyze it now or replace it.";
        return;
    }

    dropzoneTitle.textContent = "Drag and drop your resume here";
    dropzoneSubtitle.textContent = "or click to browse PDF, DOCX, or TXT";
}

function renderResults(payload) {
    const { analysis, keyword_data: keywordData } = payload;
    const generatedAt = new Date().toLocaleString();

    updateScore(analysis.resume_score);
    document.getElementById("overallFeedback").textContent = analysis.overall_feedback;
    reportTimestamp.textContent = generatedAt;
    renderList("strengthsList", analysis.strengths);
    renderList("weaknessesList", analysis.weaknesses);
    renderList("missingSkillsList", analysis.missing_skills);
    renderList("formattingList", analysis.formatting_suggestions);
    renderChips("matchedSkills", keywordData.matched_skills, true);
    renderChips("suggestedSkills", keywordData.suggested_skills);
    updateKeywordCounts(keywordData);

    resultsSection.classList.remove("d-none");
    downloadBtn.classList.add("is-visible");
    setReportState("Ready");
    requestAnimationFrame(() => resultsSection.classList.add("is-visible"));
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function uploadResume() {
    const file = resumeInput.files[0];

    if (!file) {
        showStatus("Please select a resume file first.", "warning");
        return;
    }

    const formData = new FormData();
    formData.append("resume", file);

    setButtonLoading(
        uploadBtn,
        true,
        "",
        '<span class="loading-indicator" aria-hidden="true"></span><span>Uploading...</span>'
    );
    analyzeBtn.disabled = true;
    setPreviewState(false);
    setReportState("Idle");
    setUploadConfirmation("loading");
    showStatus("Uploading and extracting resume text...", "primary");

    try {
        const response = await fetch("/upload", {
            method: "POST",
            body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Upload failed.");
        }

        uploadedResumeText = data.resume_text;
        resumePreview.value = uploadedResumeText;
        uploadedFileName.textContent = data.filename;
        selectedFileLabel.textContent = data.filename;
        updatePreviewMetaData(uploadedResumeText);
        previewSection.classList.remove("d-none");
        previewSection.classList.add("is-visible");
        analyzeBtn.disabled = false;
        setPreviewState(true);
        setUploadConfirmation("ready", { fileName: data.filename });
        setDropzoneState("uploaded", data.filename);

        renderChips("matchedSkills", data.keyword_data.matched_skills, true);
        renderChips("suggestedSkills", data.keyword_data.suggested_skills);
        updateKeywordCounts(data.keyword_data);

        showStatus("Resume uploaded successfully. You can analyze it now.", "success");
        previewSection.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
        setUploadConfirmation("error", { message: error.message });
        showStatus(error.message, "danger");
    } finally {
        setButtonLoading(
            uploadBtn,
            false,
            '<i class="fa-solid fa-arrow-up-from-bracket"></i><span>Upload Resume</span>',
            ""
        );
    }
}

async function analyzeResume() {
    if (!uploadedResumeText) {
        showStatus("Upload a resume before starting the analysis.", "warning");
        return;
    }

    setButtonLoading(
        analyzeBtn,
        true,
        "",
        '<span class="loading-indicator" aria-hidden="true"></span><span>Analyzing...</span>'
    );
    showStatus("Analyzing your resume with AI...", "primary");
    setReportState("Running");

    try {
        const response = await fetch("/analyze", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ resume_text: uploadedResumeText }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Analysis failed.");
        }

        latestAnalysisResult = data;
        renderResults(data);
        showStatus("Analysis complete. Review the feedback below.", "success");
    } catch (error) {
        setReportState("Error");
        showStatus(error.message, "danger");
    } finally {
        setButtonLoading(
            analyzeBtn,
            false,
            '<i class="fa-solid fa-chart-line"></i><span>Analyze Resume</span>',
            ""
        );
        analyzeBtn.disabled = false;
    }
}

function downloadReport() {
    if (!latestAnalysisResult) {
        showStatus("Analyze a resume before downloading the report.", "warning");
        return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        showStatus("PDF library failed to load. Please refresh and try again.", "danger");
        return;
    }

    const { analysis, keyword_data: keywordData } = latestAnalysisResult;
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 42;
    const contentWidth = pageWidth - margin * 2;
    let y = 48;

    const addWrappedText = (text, x, currentY, options = {}) => {
        const {
            fontSize = 11,
            color = [31, 41, 55],
            maxWidth = contentWidth,
            lineGap = 6,
            style = "normal",
        } = options;

        pdf.setFont("helvetica", style);
        pdf.setFontSize(fontSize);
        pdf.setTextColor(...color);

        const lines = pdf.splitTextToSize(text, maxWidth);
        pdf.text(lines, x, currentY);
        return currentY + lines.length * (fontSize + lineGap);
    };

    const ensureSpace = (requiredHeight = 40) => {
        if (y + requiredHeight > pageHeight - 40) {
            pdf.addPage();
            y = 48;
        }
    };

    const addSection = (title, items, bulletColor = [15, 118, 110]) => {
        ensureSpace(70);
        pdf.setFillColor(248, 250, 252);
        pdf.roundedRect(margin, y - 18, contentWidth, 24, 8, 8, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(13);
        pdf.setTextColor(17, 24, 39);
        pdf.text(title, margin + 12, y);
        y += 24;

        const safeItems = items && items.length ? items : ["No items available."];
        safeItems.forEach((item) => {
            ensureSpace(30);
            pdf.setFillColor(...bulletColor);
            pdf.circle(margin + 7, y - 4, 2.5, "F");
            y = addWrappedText(item, margin + 18, y, { maxWidth: contentWidth - 20, lineGap: 4 });
            y += 2;
        });
        y += 8;
    };

    pdf.setFillColor(15, 118, 110);
    pdf.roundedRect(margin, y, contentWidth, 95, 18, 18, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(22);
    pdf.text("AI Resume Analyzer Report", margin + 22, y + 30);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.text(`Generated: ${new Date().toLocaleString()}`, margin + 22, y + 52);
    pdf.text(`Source file: ${uploadedFileName.textContent || "Uploaded resume"}`, margin + 22, y + 70);

    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(pageWidth - 145, y + 18, 90, 58, 14, 14, "F");
    pdf.setTextColor(15, 118, 110);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(26);
    pdf.text(String(analysis.resume_score), pageWidth - 115, y + 45);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.text("Resume Score", pageWidth - 124, y + 61);
    y += 125;

    ensureSpace(80);
    pdf.setTextColor(17, 24, 39);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);
    pdf.text("Overall Feedback", margin, y);
    y += 18;
    y = addWrappedText(analysis.overall_feedback || "No feedback generated.", margin, y, {
        fontSize: 11,
        color: [55, 65, 81],
        lineGap: 5,
    });
    y += 12;

    addSection("Strengths", analysis.strengths, [15, 118, 110]);
    addSection("Weaknesses", analysis.weaknesses, [180, 83, 9]);
    addSection("Missing Skills", analysis.missing_skills, [220, 38, 38]);
    addSection("Formatting Suggestions", analysis.formatting_suggestions, [59, 130, 246]);
    addSection("Detected Skills", keywordData.matched_skills, [15, 118, 110]);
    addSection("Suggested ATS Keywords", keywordData.suggested_skills, [245, 158, 11]);

    const fileName = (uploadedFileName.textContent || "resume")
        .replace(/\.[^/.]+$/, "")
        .replace(/[^a-z0-9-_ ]/gi, "")
        .trim()
        .replace(/\s+/g, "-")
        .toLowerCase() || "resume";

    pdf.save(`${fileName}-analysis-report.pdf`);
}

function syncSelectedFileLabel() {
    const file = resumeInput.files[0];
    selectedFileLabel.textContent = file ? file.name : "No file selected yet";
    setDropzoneState(file ? "selected" : "idle", file?.name || "");
    setUploadConfirmation(file ? "selected" : "idle", { fileName: file?.name || "" });
}

function bindDropzoneInteractions() {
    if (!dropZone) {
        return;
    }

    ["dragenter", "dragover"].forEach((eventName) => {
        dropZone.addEventListener(eventName, (event) => {
            event.preventDefault();
            dropZone.classList.add("is-dragover");
        });
    });

    ["dragleave", "dragend", "drop"].forEach((eventName) => {
        dropZone.addEventListener(eventName, (event) => {
            event.preventDefault();
            if (eventName === "drop" && event.dataTransfer?.files?.length) {
                resumeInput.files = event.dataTransfer.files;
                syncSelectedFileLabel();
            }
            dropZone.classList.remove("is-dragover");
        });
    });
}

function installRevealAnimations() {
    const revealNodes = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
        revealNodes.forEach((node) => node.classList.add("is-visible"));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.16 }
    );

    revealNodes.forEach((node) => observer.observe(node));
}

resumeInput.addEventListener("change", syncSelectedFileLabel);
uploadBtn.addEventListener("click", uploadResume);
analyzeBtn.addEventListener("click", analyzeResume);
downloadBtn.addEventListener("click", downloadReport);

bindDropzoneInteractions();
installRevealAnimations();
updateKeywordCounts();
setUploadConfirmation("idle");
