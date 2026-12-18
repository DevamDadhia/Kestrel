import { KestrelAPI, getApiBase, setApiBase } from "./api.js";
import {
    APPLICATION_STATUSES,
    DOMAIN_OPTIONS,
    bootstrapWorkspace,
    loadResumeDetails,
    refreshAllData,
    refreshApplications,
    refreshJobs,
    state,
    subscribe
} from "./state.js";
import { closeDrawer, closeModal, escapeHTML, openModal, showToast } from "./ui.js";
import { renderOverviewView } from "./views/overview.js";
import { inspectJobDrawer, renderJobsView } from "./views/jobs.js";
import { renderResumesView } from "./views/resumes.js";
import { inspectApplicationDrawer, renderApplicationsView } from "./views/applications.js";
import { renderPreferencesView } from "./views/preferences.js";
import { renderCopilotView } from "./views/copilot.js";

const ROUTE_META = {
    overview: {
        title: "Overview",
        subtitle: "Strategic summary of your career pipeline and readiness",
        primaryLabel: "+ New Application",
        primaryAction: "newApplication"
    },
    jobs: {
        title: "Job Discovery",
        subtitle: "Search opportunities and rank alignment against your career preferences",
        primaryLabel: "Career Preferences",
        primaryAction: "goPreferences"
    },
    resumes: {
        title: "Resume Vault",
        subtitle: "Manage baseline PDFs, run skill-gap audits, and approve tailored versions",
        primaryLabel: "+ Upload Resume",
        primaryAction: "uploadResume"
    },
    applications: {
        title: "Applications",
        subtitle: "Track stages, manage review gates, and prepare application forms",
        primaryLabel: "+ New Application",
        primaryAction: "newApplication"
    },
    preferences: {
        title: "Career Preferences",
        subtitle: "Calibrate domains, roles, locations, and compensation criteria",
        primaryLabel: "Explore Matched Jobs",
        primaryAction: "goJobs"
    },
    copilot: {
        title: "AI Copilot",
        subtitle: "Orchestrate job search, skill gaps, resume tailoring, and tracking",
        primaryLabel: "Resume Vault",
        primaryAction: "goResumes"
    }
};

const actions = {
    navigate(route) {
        const clean = ROUTE_META[route] ? route : "overview";
        state.route = clean;
        if (window.location.hash !== `#${clean}`) {
            window.location.hash = `#${clean}`;
        }
        closeMobileSidebar();
        renderApp();
    },

    rerender() {
        renderApp();
    },

    inspectJob(jobId) {
        inspectJobDrawer(jobId, actions);
    },

    inspectApplication(appId) {
        inspectApplicationDrawer(appId, actions);
    },

    openUploadResumeModal() {
        openModal({
            title: "Upload Baseline Resume",
            subtitle: "PDF resumes are parsed and indexed for RAG skill-gap analysis and tailoring.",
            bodyHTML: `
                <form id="uploadResumeForm" style="display:flex;flex-direction:column;gap:14px;">
                    <div class="form-field">
                        <label class="form-label" for="uploadResumeType">Career Domain / Track</label>
                        <select class="select" id="uploadResumeType" required>
                            ${DOMAIN_OPTIONS.map((d) => `<option value="${escapeHTML(d)}">${escapeHTML(d)}</option>`).join("")}
                            <option value="General / Multi-disciplinary">General / Multi-disciplinary</option>
                        </select>
                    </div>
                    <div class="form-field">
                        <label class="form-label">PDF Document</label>
                        <label class="dropzone" id="resumeDropzone" for="uploadResumeFile">
                            <input type="file" id="uploadResumeFile" accept=".pdf,application/pdf" class="hidden" required>
                            <div style="font-weight:600;font-size:13px;color:var(--text-primary);" id="dropzoneFileName">Choose a PDF file or drag and drop</div>
                            <div class="form-hint" style="margin-top:4px;">Text-readable PDF up to 10 MB</div>
                        </label>
                    </div>
                </form>
            `,
            footerHTML: `
                <button type="button" class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
                <button type="button" class="btn btn-primary" id="modalUploadSubmitBtn">Upload to Vault</button>
            `
        });

        const fileInput = document.getElementById("uploadResumeFile");
        const dropzone = document.getElementById("resumeDropzone");
        const nameLabel = document.getElementById("dropzoneFileName");

        const setSelectedFile = (file) => {
            if (file) nameLabel.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;
        };

        fileInput.addEventListener("change", () => setSelectedFile(fileInput.files[0]));
        dropzone.addEventListener("dragover", (e) => {
            e.preventDefault();
            dropzone.classList.add("dragover");
        });
        dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
        dropzone.addEventListener("drop", (e) => {
            e.preventDefault();
            dropzone.classList.remove("dragover");
            if (e.dataTransfer.files.length) {
                fileInput.files = e.dataTransfer.files;
                setSelectedFile(e.dataTransfer.files[0]);
            }
        });

        document.getElementById("modalCancelBtn").addEventListener("click", closeModal);
        document.getElementById("modalUploadSubmitBtn").addEventListener("click", async () => {
            const file = fileInput.files[0];
            const resumeType = document.getElementById("uploadResumeType").value;
            if (!file) {
                showToast("Please select a PDF file first.", "error");
                return;
            }
            if (state.demoMode) {
                showToast("Uploading PDFs requires the live FastAPI backend.", "error");
                return;
            }

            const btn = document.getElementById("modalUploadSubmitBtn");
            btn.disabled = true;
            btn.innerHTML = `<span class="spinner"></span><span>Uploading...</span>`;
            try {
                const res = await KestrelAPI.uploadResume(file, resumeType);
                showToast("Resume uploaded and indexed.", "success");
                state.selectedResumeId = res.resume_id;
                await refreshAllData();
                closeModal();
                actions.navigate("resumes");
            } catch (err) {
                showToast(err.message || "Upload failed", "error");
            } finally {
                btn.disabled = false;
                btn.textContent = "Upload to Vault";
            }
        });
    },

    openDiscoverJobsModal() {
        openModal({
            title: "Run Live Job Discovery",
            subtitle: "Search Adzuna and store fresh roles in your Kestrel workspace.",
            bodyHTML: `
                <form id="modalDiscoverForm" style="display:flex;flex-direction:column;gap:12px;">
                    <div class="form-field">
                        <label class="form-label" for="modalDiscoverKw">Role / Keyword</label>
                        <input type="text" class="input" id="modalDiscoverKw" required minlength="2" placeholder="e.g. AI Engineer, Backend Developer, Security Analyst">
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="modalDiscoverLoc">Location (optional)</label>
                        <input type="text" class="input" id="modalDiscoverLoc" placeholder="e.g. San Francisco, London, Remote">
                    </div>
                </form>
            `,
            footerHTML: `
                <button type="button" class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
                <button type="button" class="btn btn-primary" id="modalDiscoverSubmitBtn">Discover Jobs</button>
            `
        });

        document.getElementById("modalCancelBtn").addEventListener("click", closeModal);
        document.getElementById("modalDiscoverSubmitBtn").addEventListener("click", async () => {
            const kw = document.getElementById("modalDiscoverKw").value.trim();
            const loc = document.getElementById("modalDiscoverLoc").value.trim();
            if (kw.length < 2) {
                showToast("Enter at least 2 characters for the keyword.", "error");
                return;
            }
            if (state.demoMode) {
                showToast("Live discovery requires the FastAPI backend.", "error");
                return;
            }
            const btn = document.getElementById("modalDiscoverSubmitBtn");
            btn.disabled = true;
            btn.innerHTML = `<span class="spinner"></span><span>Searching...</span>`;
            try {
                const res = await KestrelAPI.discoverJobs(kw, loc);
                showToast(`Fetched ${res.fetched ?? 0} opportunities (${res.fresh ?? 0} fresh).`, "success");
                await refreshJobs();
                closeModal();
                actions.navigate("jobs");
            } catch (err) {
                showToast(err.message || "Discovery failed", "error");
            } finally {
                btn.disabled = false;
                btn.textContent = "Discover Jobs";
            }
        });
    },

    openNewApplicationModal(prefill = {}) {
        const resumes = state.resumes || [];
        const jobs = state.jobs || [];

        openModal({
            title: "Track New Application",
            subtitle: "Create an application record linked to a job and baseline resume.",
            bodyHTML: `
                <form id="newAppForm" style="display:flex;flex-direction:column;gap:12px;">
                    <div class="form-grid-2">
                        <div class="form-field">
                            <label class="form-label" for="newAppRole">Role Title</label>
                            <input type="text" class="input" id="newAppRole" required value="${escapeHTML(prefill.role || "")}" placeholder="Senior Backend Engineer">
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="newAppCompany">Company</label>
                            <input type="text" class="input" id="newAppCompany" required value="${escapeHTML(prefill.company || "")}" placeholder="Acme Corp">
                        </div>
                    </div>
                    <div class="form-grid-2">
                        <div class="form-field">
                            <label class="form-label" for="newAppStatus">Initial Stage</label>
                            <select class="select" id="newAppStatus">
                                ${APPLICATION_STATUSES.map(
                                    (s) => `<option value="${s}" ${(prefill.status || "SAVED") === s ? "selected" : ""}>${s.replaceAll("_", " ")}</option>`
                                ).join("")}
                            </select>
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="newAppMethod">Method</label>
                            <select class="select" id="newAppMethod">
                                <option value="MANUAL" ${(prefill.application_method || "MANUAL") === "MANUAL" ? "selected" : ""}>MANUAL</option>
                                <option value="KESTREL" ${prefill.application_method === "KESTREL" ? "selected" : ""}>KESTREL</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-grid-2">
                        <div class="form-field">
                            <label class="form-label" for="newAppResume">Baseline Resume</label>
                            <select class="select" id="newAppResume">
                                <option value="">None</option>
                                ${resumes
                                    .map(
                                        (r) => `<option value="${escapeHTML(r.resume_id)}" ${prefill.resume_id === r.resume_id ? "selected" : ""}>${escapeHTML(r.filename)}</option>`
                                    )
                                    .join("")}
                            </select>
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="newAppTailored">Tailored Version</label>
                            <select class="select" id="newAppTailored">
                                <option value="">None</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="newAppJob">Linked Job (optional)</label>
                        <select class="select" id="newAppJob">
                            <option value="">None</option>
                            ${jobs
                                .map(
                                    (j) => `<option value="${j.id}" ${String(prefill.job_id || "") === String(j.id) ? "selected" : ""}>${escapeHTML(j.title)} — ${escapeHTML(j.company)}</option>`
                                )
                                .join("")}
                        </select>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="newAppUrl">Job URL (optional)</label>
                        <input type="url" class="input" id="newAppUrl" value="${escapeHTML(prefill.job_url || "")}" placeholder="https://...">
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="newAppNotes">Notes</label>
                        <textarea class="textarea" id="newAppNotes" rows="2" placeholder="Optional context or next steps...">${escapeHTML(prefill.notes || "")}</textarea>
                    </div>
                </form>
            `,
            footerHTML: `
                <button type="button" class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
                <button type="button" class="btn btn-primary" id="modalNewAppSubmitBtn">Save Application</button>
            `
        });

        const loadNewAppTailored = async (resumeId, preselectId) => {
            const sel = document.getElementById("newAppTailored");
            if (!sel) return;
            sel.innerHTML = `<option value="">None</option>`;
            if (!resumeId || state.demoMode) return;
            try {
                const resp = await KestrelAPI.listTailoredVersions(resumeId);
                (resp?.versions || []).forEach((v) => {
                    const opt = document.createElement("option");
                    opt.value = String(v.tailored_resume_id);
                    opt.textContent = `#${v.tailored_resume_id} (${v.user_approved ? "Approved" : v.review_status})`;
                    if (String(preselectId || "") === String(v.tailored_resume_id)) opt.selected = true;
                    sel.appendChild(opt);
                });
            } catch {
                // ignore
            }
        };

        loadNewAppTailored(prefill.resume_id, prefill.tailored_resume_id);
        document.getElementById("newAppResume").addEventListener("change", (e) => {
            loadNewAppTailored(e.target.value, null);
        });

        document.getElementById("newAppJob").addEventListener("change", (e) => {
            const job = state.jobs.find((j) => String(j.id) === e.target.value);
            if (job) {
                if (!document.getElementById("newAppRole").value.trim()) {
                    document.getElementById("newAppRole").value = job.title;
                }
                if (!document.getElementById("newAppCompany").value.trim()) {
                    document.getElementById("newAppCompany").value = job.company;
                }
                if (!document.getElementById("newAppUrl").value.trim() && job.url) {
                    document.getElementById("newAppUrl").value = job.url;
                }
            }
        });

        document.getElementById("modalCancelBtn").addEventListener("click", closeModal);
        document.getElementById("modalNewAppSubmitBtn").addEventListener("click", async () => {
            const role = document.getElementById("newAppRole").value.trim();
            const company = document.getElementById("newAppCompany").value.trim();
            if (!role || !company) {
                showToast("Role and company are required.", "error");
                return;
            }

            const tailoredVal = document.getElementById("newAppTailored").value;
            const payload = {
                role,
                company,
                status: document.getElementById("newAppStatus").value,
                application_method: document.getElementById("newAppMethod").value,
                resume_id: document.getElementById("newAppResume").value || null,
                tailored_resume_id: tailoredVal ? Number(tailoredVal) : (prefill.tailored_resume_id || null),
                job_id: document.getElementById("newAppJob").value ? Number(document.getElementById("newAppJob").value) : null,
                job_url: document.getElementById("newAppUrl").value.trim() || null,
                notes: document.getElementById("newAppNotes").value.trim() || null
            };

            if (state.demoMode) {
                state.applications.unshift({
                    id: Date.now(),
                    ...payload,
                    user_approved: false,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                });
                showToast("Application added (Preview).", "success");
                closeModal();
                renderApp();
                return;
            }

            try {
                await KestrelAPI.createApplication(payload);
                showToast("Application created.", "success");
                await refreshApplications();
                closeModal();
                renderApp();
            } catch (err) {
                showToast(err.message || "Failed to create application", "error");
            }
        });
    },

    async quickTrackJob(jobId) {
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return;
        actions.openNewApplicationModal({
            job_id: job.id,
            role: job.title,
            company: job.company,
            job_url: job.url,
            resume_id: state.selectedResumeId || ""
        });
    },

    openSkillGapModal(jobId) {
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return;
        if (state.resumes.length === 0) {
            showToast("Upload a baseline resume first to analyze skill gaps.", "error");
            actions.navigate("resumes");
            return;
        }
        state.skillGapJobId = String(job.id);
        state.resumeStudioTab = "skillgap";
        actions.navigate("resumes");
        showToast(`Selected "${job.title}" in Skill Gap Analyzer. Click "Run Skill Gap Analysis".`);
    },

    openTailorModalForJob(jobId) {
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return;
        if (state.resumes.length === 0) {
            showToast("Upload a baseline resume first to tailor it for this role.", "error");
            actions.navigate("resumes");
            return;
        }
        state.tailorJobId = String(job.id);
        state.tailorDraftJD = `${job.title} at ${job.company}\n\n${job.description || ""}`;
        state.resumeStudioTab = "tailoring";
        actions.navigate("resumes");
        showToast(`Loaded "${job.title}" description into Resume Tailoring Studio.`);
    },

    openSettingsModal() {
        openModal({
            title: "Workspace & API Settings",
            subtitle: "Configure your Kestrel FastAPI backend endpoint.",
            bodyHTML: `
                <div class="form-field">
                    <label class="form-label" for="apiBaseInput">Backend API Base URL</label>
                    <input type="url" class="input mono" id="apiBaseInput" value="${escapeHTML(getApiBase())}" placeholder="http://127.0.0.1:8000">
                    <span class="form-hint">Start backend with: <code>uvicorn backend.main:app --reload</code></span>
                </div>
            `,
            footerHTML: `
                <button type="button" class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
                <button type="button" class="btn btn-primary" id="saveApiBtn">Save &amp; Reconnect</button>
            `
        });

        document.getElementById("modalCancelBtn").addEventListener("click", closeModal);
        document.getElementById("saveApiBtn").addEventListener("click", async () => {
            const nextUrl = setApiBase(document.getElementById("apiBaseInput").value);
            document.getElementById("apiStatusSub").textContent = nextUrl;
            closeModal();
            await bootstrapWorkspace();
            showToast(state.apiOnline ? "Connected to Kestrel backend." : "Backend unreachable; using Preview Mode.", state.apiOnline ? "success" : "error");
        });
    }
};

function renderSidebarAndChrome() {
    // Nav counts
    document.getElementById("navJobsCount").textContent = state.jobs.length;
    document.getElementById("navResumesCount").textContent = state.resumes.length;
    document.getElementById("navAppsCount").textContent = state.applications.length;

    // Active nav highlight
    document.querySelectorAll(".nav-item[data-route]").forEach((el) => {
        el.classList.toggle("active", el.dataset.route === state.route);
    });

    // Active profile card
    const activePref =
        state.preferences.find((p) => p.id === state.activePreferenceId) || state.preferences[0];
    document.getElementById("sidebarActiveProfile").textContent = activePref
        ? activePref.profile_name
        : "No preference profile";

    // Connection indicator
    const dot = document.getElementById("apiStatusDot");
    const title = document.getElementById("apiStatusTitle");
    const sub = document.getElementById("apiStatusSub");
    const banner = document.getElementById("demoBanner");

    sub.textContent = getApiBase();
    if (state.apiOnline && !state.demoMode) {
        dot.className = "status-indicator online";
        title.textContent = "API Connected";
        banner.classList.add("hidden");
    } else {
        dot.className = "status-indicator offline";
        title.textContent = "Preview Mode";
        banner.classList.remove("hidden");
    }

    // Topbar
    const meta = ROUTE_META[state.route] || ROUTE_META.overview;
    document.getElementById("topbarTitle").textContent = meta.title;
    document.getElementById("topbarSubtitle").textContent = meta.subtitle;

    const primaryContainer = document.getElementById("topbarPrimaryAction");
    primaryContainer.innerHTML = `<button type="button" class="btn btn-primary btn-sm" id="topbarContextualBtn">${escapeHTML(meta.primaryLabel)}</button>`;
    document.getElementById("topbarContextualBtn").addEventListener("click", () => {
        if (meta.primaryAction === "newApplication") actions.openNewApplicationModal();
        else if (meta.primaryAction === "uploadResume") actions.openUploadResumeModal();
        else if (meta.primaryAction === "goPreferences") actions.navigate("preferences");
        else if (meta.primaryAction === "goJobs") actions.navigate("jobs");
        else if (meta.primaryAction === "goResumes") actions.navigate("resumes");
    });
}

function renderApp() {
    renderSidebarAndChrome();
    const main = document.getElementById("mainView");
    main.classList.remove("view-animate");
    void main.offsetWidth;
    main.classList.add("view-animate");

    switch (state.route) {
        case "jobs":
            renderJobsView(main, actions);
            break;
        case "resumes":
            renderResumesView(main, actions);
            break;
        case "applications":
            renderApplicationsView(main, actions);
            break;
        case "preferences":
            renderPreferencesView(main);
            break;
        case "copilot":
            renderCopilotView(main, actions);
            break;
        case "overview":
        default:
            renderOverviewView(main, actions);
            break;
    }
}

function closeMobileSidebar() {
    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("sidebarBackdrop")?.classList.remove("open");
}

function initShellListeners() {
    // Route clicks
    document.querySelectorAll("[data-route]").forEach((el) => {
        el.addEventListener("click", (e) => {
            e.preventDefault();
            actions.navigate(el.dataset.route);
        });
    });

    window.addEventListener("hashchange", () => {
        const hashRoute = window.location.hash.replace(/^#/, "");
        if (ROUTE_META[hashRoute] && hashRoute !== state.route) {
            state.route = hashRoute;
            renderApp();
        }
    });

    // Mobile menu
    document.getElementById("mobileMenuBtn")?.addEventListener("click", () => {
        document.getElementById("sidebar").classList.add("open");
        document.getElementById("sidebarBackdrop").classList.add("open");
    });
    document.getElementById("sidebarBackdrop")?.addEventListener("click", closeMobileSidebar);

    // Quick Copilot & Shortcuts
    document.getElementById("quickCopilotBtn")?.addEventListener("click", () => {
        actions.navigate("copilot");
        setTimeout(() => document.getElementById("copilotInput")?.focus(), 50);
    });

    document.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            actions.navigate("copilot");
            setTimeout(() => document.getElementById("copilotInput")?.focus(), 50);
        }
        if (e.key === "Escape") {
            closeDrawer();
            closeModal();
            closeMobileSidebar();
        }
    });

    // Overlays close
    document.getElementById("drawerCloseBtn")?.addEventListener("click", closeDrawer);
    document.getElementById("drawerOverlay")?.addEventListener("click", (e) => {
        if (e.target.id === "drawerOverlay") closeDrawer();
    });
    document.getElementById("modalCloseBtn")?.addEventListener("click", closeModal);
    document.getElementById("modalOverlay")?.addEventListener("click", (e) => {
        if (e.target.id === "modalOverlay") closeModal();
    });

    // Settings & Retry
    document.getElementById("openSettingsBtn")?.addEventListener("click", () => actions.openSettingsModal());
    document.getElementById("configureApiBtn")?.addEventListener("click", () => actions.openSettingsModal());
    document.getElementById("retryConnectionBtn")?.addEventListener("click", async () => {
        await bootstrapWorkspace();
        showToast(state.apiOnline ? "Connected to Kestrel backend." : "Still unable to reach backend API.", state.apiOnline ? "success" : "error");
    });
}

async function init() {
    const initialHash = window.location.hash.replace(/^#/, "");
    if (ROUTE_META[initialHash]) {
        state.route = initialHash;
    }

    initShellListeners();
    subscribe(() => renderApp());
    renderApp();
    await bootstrapWorkspace();
}

init();
