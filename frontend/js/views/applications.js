import { KestrelAPI } from "../api.js";
import { APPLICATION_STATUSES, state, refreshApplications } from "../state.js";
import {
    companyAvatar,
    confirmAction,
    escapeHTML,
    formatDate,
    statusBadge,
    showToast,
    openDrawer,
    closeDrawer
} from "../ui.js";

const BOARD_COLUMNS = [
    { key: "SAVED", label: "Saved", dotClass: "seg-saved", colClass: "col-saved" },
    { key: "PREPARING", label: "Preparing", dotClass: "seg-preparing", colClass: "col-preparing" },
    { key: "READY_FOR_REVIEW", label: "Ready for Review", dotClass: "seg-review", colClass: "col-review" },
    { key: "APPLIED", label: "Applied", dotClass: "seg-applied", colClass: "col-applied" },
    { key: "INTERVIEW", label: "Interview", dotClass: "seg-interview", colClass: "col-interview" }
];

export function renderApplicationsView(container, actions) {
    const apps = state.applications || [];
    const viewMode = state.applicationViewMode || "board";
    const statusFilter = state.applicationStatusFilter || "";
    const searchQuery = (state.applicationSearch || "").trim().toLowerCase();

    const filteredApps = apps.filter((a) => {
        if (statusFilter && a.status !== statusFilter) return false;
        if (searchQuery && !`${a.role} ${a.company}`.toLowerCase().includes(searchQuery)) return false;
        return true;
    });

    const outcomes = filteredApps.filter((a) => ["OFFER", "REJECTED", "WITHDRAWN"].includes(a.status));

    container.innerHTML = `
        <div class="panel" style="margin-bottom: 18px;">
            <div class="filter-bar" style="border-bottom:none;justify-content:space-between;">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;flex:1;">
                    <div class="tabs">
                        <button type="button" class="tab-btn ${viewMode === "board" ? "active" : ""}" data-app-view="board">Pipeline Board</button>
                        <button type="button" class="tab-btn ${viewMode === "table" ? "active" : ""}" data-app-view="table">Table View</button>
                    </div>
                    <input type="text" class="input" id="appSearchInput" value="${escapeHTML(state.applicationSearch || "")}" placeholder="Search role or company..." style="max-width:220px;">
                    <select class="select" id="appStatusFilterSelect" style="width:175px;">
                        <option value="">All Statuses (${apps.length})</option>
                        ${APPLICATION_STATUSES.map(
                            (st) => `<option value="${st}" ${statusFilter === st ? "selected" : ""}>${st.replaceAll("_", " ")}</option>`
                        ).join("")}
                    </select>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                    <button type="button" class="btn btn-secondary btn-sm" id="openAutomationToolBtn">Form Prep Copilot</button>
                    <button type="button" class="btn btn-primary btn-sm" id="createAppHeaderBtn">+ New Application</button>
                </div>
            </div>
        </div>

        ${
            filteredApps.length === 0
                ? `<div class="panel">
                    <div class="empty-state">
                        <h3>No applications match this filter</h3>
                        <p>Create an application or save a role from Job Discovery to manage stages and approvals.</p>
                        <button type="button" class="btn btn-primary btn-sm" id="createAppEmptyBtn">+ Add Application</button>
                    </div>
                </div>`
                : viewMode === "table"
                ? renderApplicationsTable(filteredApps)
                : renderApplicationsBoard(filteredApps, outcomes)
        }
    `;

    container.querySelectorAll("[data-app-view]").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.applicationViewMode = btn.dataset.appView;
            renderApplicationsView(container, actions);
        });
    });

    container.querySelector("#appSearchInput")?.addEventListener("input", (e) => {
        state.applicationSearch = e.target.value;
        renderApplicationsView(container, actions);
    });

    container.querySelector("#appStatusFilterSelect")?.addEventListener("change", (e) => {
        state.applicationStatusFilter = e.target.value;
        renderApplicationsView(container, actions);
    });

    container.querySelector("#createAppHeaderBtn")?.addEventListener("click", () => actions.openNewApplicationModal());
    container.querySelector("#createAppEmptyBtn")?.addEventListener("click", () => actions.openNewApplicationModal());
    container.querySelector("#openAutomationToolBtn")?.addEventListener("click", () => openAutomationCopilotDrawer(""));

    container.querySelectorAll("[data-app-id]").forEach((el) => {
        el.addEventListener("click", () => inspectApplicationDrawer(Number(el.dataset.appId), actions));
    });
}

function renderApplicationsBoard(apps, outcomes) {
    return `
        <div class="kanban-board">
            ${BOARD_COLUMNS.map((col) => {
                const items = apps.filter((a) => a.status === col.key);
                return `
                <div class="kanban-col ${col.colClass}">
                    <div class="kanban-col-header">
                        <span class="kanban-col-title"><span class="stage-dot ${col.dotClass}"></span><span>${col.label}</span></span>
                        <span class="nav-badge">${items.length}</span>
                    </div>
                    <div class="kanban-col-body">
                        ${
                            items.length === 0
                                ? `<div class="kanban-empty">Empty stage</div>`
                                : items
                                      .map(
                                          (app) => `
                                    <div class="kanban-card" data-app-id="${app.id}">
                                        <div class="kanban-card-top">
                                            ${companyAvatar(app.company, 30)}
                                            <div style="min-width:0;">
                                                <div class="kanban-card-title">${escapeHTML(app.role)}</div>
                                                <div class="kanban-card-company">${escapeHTML(app.company)}</div>
                                            </div>
                                        </div>
                                        <div class="kanban-card-footer">
                                            <span class="badge badge-neutral">${escapeHTML(app.application_method)}</span>
                                            ${
                                                app.user_approved
                                                    ? `<span class="badge badge-success">Approved</span>`
                                                    : app.status === "READY_FOR_REVIEW"
                                                    ? `<span class="badge badge-warning">Review</span>`
                                                    : `<span class="tabular-nums" style="font-size:11px;color:var(--text-tertiary);">${formatDate(app.updated_at || app.created_at)}</span>`
                                            }
                                        </div>
                                    </div>`
                                      )
                                      .join("")
                        }
                    </div>
                </div>`;
            }).join("")}
        </div>

        ${
            outcomes.length > 0
                ? `<div class="panel" style="margin-top:18px;">
                    <div class="panel-header">
                        <div class="panel-title">Outcomes &amp; Closed Roles</div>
                    </div>
                    ${renderApplicationsTable(outcomes, true)}
                </div>`
                : ""
        }
    `;
}

function renderApplicationsTable(apps, embedded = false) {
    const inner = `
        <div class="table-wrap">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Role &amp; Company</th>
                        <th>Method</th>
                        <th>Status</th>
                        <th>Approval</th>
                        <th>Applied</th>
                        <th>Updated</th>
                    </tr>
                </thead>
                <tbody>
                    ${apps
                        .map(
                            (app) => `
                        <tr data-app-id="${app.id}" style="cursor:pointer;">
                            <td>
                                <div class="entity-cell">
                                    ${companyAvatar(app.company, 32)}
                                    <div>
                                        <span class="row-title">${escapeHTML(app.role)}</span>
                                        <span class="row-sub">${escapeHTML(app.company)}</span>
                                    </div>
                                </div>
                            </td>
                            <td><span class="badge badge-neutral">${escapeHTML(app.application_method)}</span></td>
                            <td>${statusBadge(app.status)}</td>
                            <td>
                                ${
                                    app.user_approved
                                        ? `<span class="badge badge-success">Approved</span>`
                                        : `<span class="badge badge-neutral">Pending</span>`
                                }
                            </td>
                            <td class="tabular-nums" style="font-size:12px;color:var(--text-secondary);">${formatDate(app.applied_at)}</td>
                            <td class="tabular-nums" style="font-size:12px;color:var(--text-secondary);">${formatDate(app.updated_at || app.created_at)}</td>
                        </tr>`
                        )
                        .join("")}
                </tbody>
            </table>
        </div>
    `;
    return embedded ? inner : `<div class="panel">${inner}</div>`;
}

export async function inspectApplicationDrawer(appId, actions) {
    const app = state.applications.find((a) => a.id === appId);
    if (!app) return;

    const resumes = state.resumes || [];

    openDrawer({
        eyebrow: `Application #${app.id} · ${app.company}`,
        title: app.role,
        bodyHTML: `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    ${statusBadge(app.status)}
                    <span class="badge badge-neutral">${escapeHTML(app.application_method)}</span>
                    ${
                        app.user_approved
                            ? `<span class="badge badge-success">User Approved</span>`
                            : `<span class="badge badge-neutral">Not Approved</span>`
                    }
                </div>
                ${companyAvatar(app.company, 36)}
            </div>

            <div class="audit-box">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                    <div>
                        <div class="form-label">Approval Gate</div>
                        <div class="form-hint">
                            ${
                                app.status === "READY_FOR_REVIEW"
                                    ? "Verify details and resume before marking approved."
                                    : "Requires READY FOR REVIEW status before approval."
                            }
                        </div>
                    </div>
                    ${
                        app.status === "READY_FOR_REVIEW"
                            ? `<button type="button" class="btn ${app.user_approved ? "btn-secondary" : "btn-success"} btn-sm" id="drawerAppApproveBtn">
                                ${app.user_approved ? "Revoke Approval" : "Approve"}
                              </button>`
                            : `<button type="button" class="btn btn-secondary btn-sm" id="drawerMoveReviewBtn">Move to Ready for Review</button>`
                    }
                </div>
            </div>

            <form id="drawerEditAppForm" style="display:flex;flex-direction:column;gap:12px;">
                <div class="form-grid-2">
                    <div class="form-field">
                        <label class="form-label" for="editAppStatus">Stage</label>
                        <select class="select" id="editAppStatus">
                            ${APPLICATION_STATUSES.map(
                                (st) => `<option value="${st}" ${app.status === st ? "selected" : ""}>${st.replaceAll("_", " ")}</option>`
                            ).join("")}
                        </select>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="editAppMethod">Method</label>
                        <select class="select" id="editAppMethod">
                            <option value="MANUAL" ${app.application_method === "MANUAL" ? "selected" : ""}>MANUAL</option>
                            <option value="KESTREL" ${app.application_method === "KESTREL" ? "selected" : ""}>KESTREL</option>
                        </select>
                    </div>
                </div>

                <div class="form-grid-2">
                    <div class="form-field">
                        <label class="form-label" for="editAppResume">Baseline Resume</label>
                        <select class="select" id="editAppResume">
                            <option value="">None</option>
                            ${resumes
                                .map(
                                    (r) => `<option value="${escapeHTML(r.resume_id)}" ${app.resume_id === r.resume_id ? "selected" : ""}>${escapeHTML(r.filename)}</option>`
                                )
                                .join("")}
                        </select>
                    </div>
                    <div class="form-field">
                        <label class="form-label" for="editAppTailored">Tailored Version</label>
                        <select class="select" id="editAppTailored">
                            <option value="">None</option>
                        </select>
                    </div>
                </div>

                <div class="form-field">
                    <label class="form-label" for="editAppUrl">Application URL</label>
                    <div style="display:flex;gap:8px;">
                        <input type="url" class="input" id="editAppUrl" value="${escapeHTML(app.job_url || "")}" placeholder="https://...">
                        <button type="button" class="btn btn-secondary btn-sm" id="drawerInspectUrlBtn">Inspect Form</button>
                    </div>
                </div>

                <div class="form-field">
                    <label class="form-label" for="editAppNotes">Notes</label>
                    <textarea class="textarea" id="editAppNotes" rows="3" placeholder="Contacts, interview prep, or submission notes...">${escapeHTML(app.notes || "")}</textarea>
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:6px;">
                    <button type="button" class="btn btn-danger btn-sm" id="drawerDeleteAppBtn">Delete</button>
                    <button type="submit" class="btn btn-primary btn-sm" id="drawerSaveAppBtn">Save Changes</button>
                </div>
            </form>
        `,
        footerHTML: `<button type="button" class="btn btn-secondary" id="drawerCloseFooterBtn">Close</button>`
    });

    const loadTailoredOptions = async (resumeId, currentTailoredId) => {
        const select = document.getElementById("editAppTailored");
        if (!select) return;
        select.innerHTML = `<option value="">None</option>`;
        if (!resumeId || state.demoMode) return;
        try {
            const resp = await KestrelAPI.listTailoredVersions(resumeId);
            (resp?.versions || []).forEach((v) => {
                const opt = document.createElement("option");
                opt.value = String(v.tailored_resume_id);
                opt.textContent = `#${v.tailored_resume_id} (${v.user_approved ? "Approved" : v.review_status})`;
                if (String(currentTailoredId || "") === String(v.tailored_resume_id)) {
                    opt.selected = true;
                }
                select.appendChild(opt);
            });
        } catch {
            // ignore
        }
    };

    loadTailoredOptions(app.resume_id, app.tailored_resume_id);
    document.getElementById("editAppResume")?.addEventListener("change", (e) => {
        loadTailoredOptions(e.target.value, null);
    });

    document.getElementById("drawerCloseFooterBtn")?.addEventListener("click", closeDrawer);

    document.getElementById("drawerMoveReviewBtn")?.addEventListener("click", async () => {
        if (state.demoMode) {
            app.status = "READY_FOR_REVIEW";
            inspectApplicationDrawer(app.id, actions);
            actions.rerender();
            return;
        }
        try {
            await KestrelAPI.updateApplication(app.id, { status: "READY_FOR_REVIEW" });
            showToast("Moved to Ready for Review.", "success");
            await refreshApplications();
            inspectApplicationDrawer(app.id, actions);
        } catch (err) {
            showToast(err.message || "Update failed", "error");
        }
    });

    document.getElementById("drawerAppApproveBtn")?.addEventListener("click", async () => {
        const nextApproved = !app.user_approved;
        if (state.demoMode) {
            app.user_approved = nextApproved;
            inspectApplicationDrawer(app.id, actions);
            actions.rerender();
            return;
        }
        try {
            await KestrelAPI.approveApplication(app.id, nextApproved);
            showToast(nextApproved ? "Application approved." : "Approval revoked.", "success");
            await refreshApplications();
            inspectApplicationDrawer(app.id, actions);
        } catch (err) {
            showToast(err.message || "Approval update failed", "error");
        }
    });

    document.getElementById("drawerInspectUrlBtn")?.addEventListener("click", () => {
        const url = document.getElementById("editAppUrl").value.trim();
        openAutomationCopilotDrawer(url, app.resume_id || "");
    });

    document.getElementById("drawerEditAppForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const tailoredVal = document.getElementById("editAppTailored").value;
        const payload = {
            status: document.getElementById("editAppStatus").value,
            application_method: document.getElementById("editAppMethod").value,
            resume_id: document.getElementById("editAppResume").value || null,
            tailored_resume_id: tailoredVal ? Number(tailoredVal) : null,
            job_url: document.getElementById("editAppUrl").value.trim() || null,
            notes: document.getElementById("editAppNotes").value.trim() || null
        };

        if (state.demoMode) {
            Object.assign(app, payload, { updated_at: new Date().toISOString() });
            showToast("Application updated (Preview).", "success");
            actions.rerender();
            closeDrawer();
            return;
        }

        try {
            await KestrelAPI.updateApplication(app.id, payload);
            showToast("Application updated.", "success");
            await refreshApplications();
            closeDrawer();
        } catch (err) {
            showToast(err.message || "Could not update application", "error");
        }
    });

    document.getElementById("drawerDeleteAppBtn")?.addEventListener("click", async () => {
        const ok = await confirmAction({
            title: "Delete Application",
            message: `Remove "${app.role}" at ${app.company} from your tracker?`,
            confirmLabel: "Delete"
        });
        if (!ok) return;

        if (state.demoMode) {
            state.applications = state.applications.filter((a) => a.id !== app.id);
            showToast("Application deleted (Preview).", "success");
            actions.rerender();
            closeDrawer();
            return;
        }
        try {
            await KestrelAPI.deleteApplication(app.id);
            showToast("Application deleted.", "success");
            await refreshApplications();
            closeDrawer();
        } catch (err) {
            showToast(err.message || "Could not delete application", "error");
        }
    });
}

export function openAutomationCopilotDrawer(initialUrl = "", defaultResumeId = "") {
    const resumes = state.resumes || [];

    openDrawer({
        eyebrow: "Form Prep Copilot",
        title: "Inspect & Stage Application Form",
        bodyHTML: `
            <div class="audit-box">
                <div class="form-label">Human-in-the-Loop Safety</div>
                <p class="form-hint" style="margin-top:3px;">Inspects form fields and stages data + resume attachment, always stopping before submission.</p>
            </div>

            <div class="form-field">
                <label class="form-label" for="autoUrlInput">Application URL</label>
                <div style="display:flex;gap:8px;">
                    <input type="url" class="input" id="autoUrlInput" value="${escapeHTML(initialUrl)}" placeholder="https://boards.greenhouse.io/...">
                    <button type="button" class="btn btn-primary btn-sm" id="autoInspectBtn">Inspect</button>
                </div>
            </div>

            <div class="form-field">
                <label class="form-label" for="autoResumeSelect">Resume PDF to Attach (optional)</label>
                <select class="select" id="autoResumeSelect">
                    <option value="">No attachment</option>
                    ${resumes
                        .map(
                            (r) => `<option value="data/resumes/${escapeHTML(r.resume_id)}.pdf" ${defaultResumeId === r.resume_id ? "selected" : ""}>${escapeHTML(r.filename)}</option>`
                        )
                        .join("")}
                </select>
            </div>

            <div id="autoResultsArea">
                <div class="empty-state" style="padding:24px 12px;">
                    <p>Enter an external application URL and click <strong>Inspect</strong> to detect form fields.</p>
                </div>
            </div>
        `,
        footerHTML: `<button type="button" class="btn btn-secondary" id="autoCloseBtn">Close</button>`
    });

    document.getElementById("autoCloseBtn")?.addEventListener("click", closeDrawer);

    document.getElementById("autoInspectBtn")?.addEventListener("click", async () => {
        const url = document.getElementById("autoUrlInput").value.trim();
        const area = document.getElementById("autoResultsArea");
        if (!url || url.length < 8) {
            showToast("Enter a valid application URL.", "error");
            return;
        }
        if (state.demoMode) {
            showToast("Browser automation inspection requires the live backend API.", "error");
            return;
        }

        const btn = document.getElementById("autoInspectBtn");
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span><span>Inspecting...</span>`;
        try {
            const res = await KestrelAPI.inspectAutomationUrl(url);
            const fields = res.fields || [];
            area.innerHTML = `
                <div style="display:flex;flex-direction:column;gap:12px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;">
                        <div>
                            <div class="form-label">${escapeHTML(res.title || "Detected Form")}</div>
                            <div class="form-hint">${fields.length} field(s) found</div>
                        </div>
                        <span class="badge badge-navy">Review Required</span>
                    </div>

                    ${
                        fields.length === 0
                            ? `<p class="form-hint">No standard input fields detected on initial load.</p>`
                            : `<form id="autoPrepareForm" style="display:flex;flex-direction:column;gap:10px;">
                                ${fields
                                    .filter((f) => f.type !== "file" && f.name)
                                    .slice(0, 12)
                                    .map((f) => {
                                        const label = f.label || f.placeholder || f.name;
                                        return `
                                    <div class="form-field">
                                        <label class="form-label">${escapeHTML(label)} ${f.required ? `<span style="color:var(--error-text);">*</span>` : ""}</label>
                                        ${
                                            f.tag === "textarea"
                                                ? `<textarea class="textarea auto-prep-field" rows="2" data-field-name="${escapeHTML(f.name)}" placeholder="${escapeHTML(f.placeholder || "")}"></textarea>`
                                                : `<input type="text" class="input auto-prep-field" data-field-name="${escapeHTML(f.name)}" placeholder="${escapeHTML(f.placeholder || "")}">`
                                        }
                                    </div>`;
                                    })
                                    .join("")}
                                <button type="submit" class="btn btn-primary" id="autoPrepareSubmitBtn">Pre-fill &amp; Stage for Review</button>
                              </form>`
                    }
                    <div id="autoPrepOutput"></div>
                </div>
            `;

            document.getElementById("autoPrepareForm")?.addEventListener("submit", async (e) => {
                e.preventDefault();
                const formData = {};
                document.querySelectorAll(".auto-prep-field").forEach((inp) => {
                    if (inp.value.trim()) {
                        formData[inp.dataset.fieldName] = inp.value.trim();
                    }
                });
                const resumePath = document.getElementById("autoResumeSelect").value || null;

                const prepBtn = document.getElementById("autoPrepareSubmitBtn");
                prepBtn.disabled = true;
                prepBtn.innerHTML = `<span class="spinner"></span><span>Staging...</span>`;
                try {
                    const prepRes = await KestrelAPI.prepareAutomation({
                        url,
                        form_data: formData,
                        resume_path: resumePath
                    });
                    document.getElementById("autoPrepOutput").innerHTML = `
                        <div class="audit-box" style="border-color:var(--success-border);background:var(--success-bg);">
                            <div class="form-label" style="color:var(--success-text);">Staged (${escapeHTML(prepRes.status)})</div>
                            <div class="form-hint" style="margin-top:4px;">Filled: ${(prepRes.filled_fields || []).join(", ") || "None"} · Resume attached: <strong>${prepRes.resume_attached ? "Yes" : "No"}</strong> · Submitted: <strong>${prepRes.submitted}</strong></div>
                        </div>
                    `;
                    showToast("Application staged for human review.", "success");
                } catch (err) {
                    showToast(err.message || "Preparation failed", "error");
                } finally {
                    prepBtn.disabled = false;
                    prepBtn.textContent = "Pre-fill & Stage for Review";
                }
            });
        } catch (err) {
            area.innerHTML = `<div class="audit-box" style="border-color:var(--error-border);background:var(--error-bg);color:var(--error-text);font-size:12.5px;">${escapeHTML(err.message || "Could not inspect target URL.")}</div>`;
        } finally {
            btn.disabled = false;
            btn.textContent = "Inspect";
        }
    });
}
