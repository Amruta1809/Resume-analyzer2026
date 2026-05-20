import * as pdfjsLib from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs";

const form = document.querySelector("#analyzer-form");
const fileInput = document.querySelector("#resume-file");
const jobDescriptionInput = document.querySelector("#job-description");
const statusEl = document.querySelector("#status");
const submitButton = document.querySelector("#submit-button");
const resultsPanel = document.querySelector("#results-panel");
const scoreValue = document.querySelector("#score-value");
const scoreSummary = document.querySelector("#score-summary");
const skillGapsList = document.querySelector("#skill-gaps");
const suggestionsList = document.querySelector("#suggestions");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const file = fileInput.files?.[0];
  if (!file) {
    setStatus("Choose a resume file first.", true);
    return;
  }

  setLoading(true);
  setStatus("Extracting resume text...");
  resultsPanel.hidden = true;

  try {
    const resumeText = await extractResumeText(file);
    if (!resumeText.trim()) {
      throw new Error("No readable text was found in the uploaded file.");
    }

    setStatus("Analyzing your resume...");

    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        resumeText,
        jobDescription: jobDescriptionInput.value.trim(),
      }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error || "The analysis request failed.");
    }

    renderResults(payload);
    setStatus("Analysis complete.");
  } catch (error) {
    setStatus(error.message || "Something went wrong while processing the resume.", true);
  } finally {
    setLoading(false);
  }
});

async function extractResumeText(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "txt") {
    return file.text();
  }

  if (extension === "pdf") {
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data }).promise;
    const pages = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items.map((item) => item.str).join(" ");
      pages.push(text);
    }

    return pages.join("\n");
  }

  throw new Error("Only PDF and TXT files are supported.");
}

function renderResults(result) {
  const score = clampScore(result.ats_score);
  const skillGaps = Array.isArray(result.skill_gaps) ? result.skill_gaps : [];
  const suggestions = Array.isArray(result.suggestions) ? result.suggestions : [];

  scoreValue.textContent = String(score);
  scoreSummary.textContent = summarizeScore(score);
  document.documentElement.style.setProperty("--score", String(score));

  renderList(skillGapsList, skillGaps, "No major skill gaps detected.");
  renderList(suggestionsList, suggestions, "Your resume looks strong already.");

  resultsPanel.hidden = false;
}

function renderList(target, items, emptyMessage) {
  target.innerHTML = "";

  const values = items.length ? items : [emptyMessage];
  for (const value of values) {
    const li = document.createElement("li");
    li.textContent = value;
    target.appendChild(li);
  }
}

function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  submitButton.textContent = isLoading ? "Analyzing..." : "Analyze Resume";
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

function clampScore(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(numeric)));
}

function summarizeScore(score) {
  if (score >= 80) {
    return "Strong ATS alignment with only a few refinements left.";
  }

  if (score >= 60) {
    return "Solid baseline with some clear opportunities to improve fit.";
  }

  return "The resume likely needs sharper keywords, structure, and evidence.";
}
