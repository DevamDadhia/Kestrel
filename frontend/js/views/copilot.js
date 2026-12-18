import { KestrelAPI } from "../api.js";
import { state } from "../state.js";
import { companyAvatar, escapeHTML, renderScoreRing, statusBadge, showToast } from "../ui.js";

const PROMPT_SUGGESTIONS = [
    "Show my application status",
    "Find AI Engineer jobs",
    "Analyze my skill gap for this role",
    "Tailor my resume for this job"
];

export function renderCopilotView(container, actions) {
    const resumes = state.resumes || [];
    const jobs = state.jobs || [];
    const apps = state.applications || [];
    const messages = state.copilotMessages || [];

    container.innerHTML = `
        <div class="copilot-layout">
            <aside class="panel">
                <div class="panel-header">
                    <div class="panel-title">Context Binding</div>
                </div>
                <div class="panel-body" style="display:flex;flex-direction:column;gap:14px;">
                    <div class="form-field">
                        <label class="form-label" for="copilotResumeCtx">Resume</label>
                        <select class="select" id="copilotResumeCtx">
                            <option value="">None bound</option>
                            ${resumes
                                .map(
                                    (r) => `<option value="${escapeHTML(r.resume_id)}" ${state.copilotContext.resume_id === r.resume_id ? "selected" : ""}>${escapeHTML(r.filename)}</option>`
                                )
                                .join("")}
                        </select>
                    </div>

                    <div class="form-field">
                        <label class="form-label" for="copilotJobCtx">Target Job</label>
                        <select class="select" id="copilotJobCtx">
                            <option value="">None bound</option>
                            ${jobs
                                .map(
                                    (j) => `<option value="${j.id}" ${String(state.copilotContext.job_id) === String(j.id) ? "selected" : ""}>${escapeHTML(j.title)} — ${escapeHTML(j.company)}</option>`
                                )
                                .join("")}
                        </select>
                    </div>

                    <div class="form-field">
                        <label class="form-label" for="copilotAppCtx">Application</label>
                        <select class="select" id="copilotAppCtx">
                            <option value="">All / None specific</option>
                            ${apps
                                .map(
                                    (a) => `<option value="${a.id}" ${String(state.copilotContext.application_id) === String(a.id) ? "selected" : ""}>${escapeHTML(a.role)} (${escapeHTML(a.company)})</option>`
                                )
                                .join("")}
                        </select>
                    </div>

                    <div style="border-top:1px solid var(--border);padding-top:12px;">
                        <div class="form-label" style="margin-bottom:8px;">Quick Prompts</div>
                        <div style="display:flex;flex-direction:column;gap:6px;">
                            ${PROMPT_SUGGESTIONS.map(
                                (p) => `<button type="button" class="prompt-chip copilot-preset-btn" data-prompt="${escapeHTML(p)}">${escapeHTML(p)}</button>`
                            ).join("")}
                        </div>
                    </div>
                </div>
            </aside>

            <section class="panel" style="display:flex;flex-direction:column;">
                <div class="panel-header">
                    <div class="panel-title">Kestrel Career Copilot</div>
                    <button type="button" class="btn btn-ghost btn-xs" id="clearCopilotBtn">Clear</button>
                </div>

                <div class="copilot-thread" id="copilotThread">
                    ${
                        messages.length === 0
                            ? `<div class="empty-state" style="margin:auto;">
                                <div class="empty-state-icon">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                                </div>
                                <h3>Ask Kestrel Copilot</h3>
                                <p>Bind a resume or job on the left, or use a quick prompt to query applications, search jobs, or run diagnostics.</p>
                            </div>`
                            : messages.map((m) => renderCopilotMessage(m)).join("")
                    }
                </div>

                <form id="copilotForm" class="copilot-composer">
                    <input type="text" class="input" id="copilotInput" placeholder="Ask about your applications, jobs, skill gaps, or resume tailoring..." required minlength="3">
                    <button type="submit" class="btn btn-primary" id="copilotSendBtn">Send</button>
                </form>
            </section>
        </div>
    `;

    container.querySelector("#copilotResumeCtx").addEventListener("change", (e) => {
        state.copilotContext.resume_id = e.target.value;
    });
    container.querySelector("#copilotJobCtx").addEventListener("change", (e) => {
        state.copilotContext.job_id = e.target.value;
    });
    container.querySelector("#copilotAppCtx").addEventListener("change", (e) => {
        state.copilotContext.application_id = e.target.value;
    });

    container.querySelector("#clearCopilotBtn").addEventListener("click", () => {
        state.copilotMessages = [];
        renderCopilotView(container, actions);
    });

    container.querySelectorAll(".copilot-preset-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const input = container.querySelector("#copilotInput");
            input.value = btn.dataset.prompt;
            input.focus();
        });
    });

    container.querySelectorAll(".copilot-job-inspect").forEach((btn) => {
        btn.addEventListener("click", () => actions.inspectJob(Number(btn.dataset.jobId)));
    });
    container.querySelectorAll(".copilot-job-track").forEach((btn) => {
        btn.addEventListener("click", () => actions.quickTrackJob(Number(btn.dataset.jobId)));
    });
    container.querySelectorAll(".copilot-app-inspect").forEach((el) => {
        el.addEventListener("click", () => actions.inspectApplication(Number(el.dataset.appId)));
    });

    container.querySelector("#copilotForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = container.querySelector("#copilotInput");
        const query = input.value.trim();
        if (query.length < 3) return;

        state.copilotMessages.push({ role: "user", text: query });
        input.value = "";
        renderCopilotView(container, actions);

        const thread = container.querySelector("#copilotThread");
        thread.scrollTop = thread.scrollHeight;

        const sendBtn = container.querySelector("#copilotSendBtn");
        sendBtn.disabled = true;
        sendBtn.innerHTML = `<span class="spinner"></span>`;

        try {
            let result;
            if (state.demoMode) {
                result = buildDemoOrchestratorResponse(query);
            } else {
                result = await KestrelAPI.runOrchestrator({
                    user_query: query,
                    resume_id: state.copilotContext.resume_id || null,
                    job_id: state.copilotContext.job_id ? Number(state.copilotContext.job_id) : null,
                    application_id: state.copilotContext.application_id ? Number(state.copilotContext.application_id) : null
                });
            }
            state.copilotMessages.push({ role: "assistant", payload: result });
        } catch (err) {
            showToast(err.message || "Copilot request failed", "error");
            state.copilotMessages.push({
                role: "assistant",
                payload: { error: err.message || "Unable to reach Kestrel orchestrator." }
            });
        } finally {
            renderCopilotView(container, actions);
            const updatedThread = container.querySelector("#copilotThread");
            if (updatedThread) updatedThread.scrollTop = updatedThread.scrollHeight;
        }
    });
}

function renderCopilotMessage(msg) {
    if (msg.role === "user") {
        return `
            <div class="chat-msg user">
                <div class="chat-bubble">${escapeHTML(msg.text)}</div>
            </div>
        `;
    }

    const p = msg.payload || {};
    return `
        <div class="chat-msg assistant">
            <div class="chat-bubble" style="display:flex;flex-direction:column;gap:10px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                    <span style="font-size:11.5px;font-weight:600;color:var(--accent-primary);text-transform:uppercase;letter-spacing:0.04em;">Kestrel Orchestrator</span>
                    ${p.intent ? `<span class="badge badge-navy">${escapeHTML(p.intent)}</span>` : ""}
                </div>

                ${p.error ? `<div class="badge badge-error" style="white-space:normal;padding:6px 10px;">${escapeHTML(p.error)}</div>` : ""}

                ${
                    Array.isArray(p.messages) && p.messages.length
                        ? `<div style="display:flex;flex-direction:column;gap:4px;">
                            ${p.messages.map((line) => `<p>${escapeHTML(line)}</p>`).join("")}
                          </div>`
                        : ""
                }

                ${
                    Array.isArray(p.job_results) && p.job_results.length
                        ? `<div style="border-top:1px solid var(--border);padding-top:10px;">
                            <div class="form-label" style="margin-bottom:6px;">Jobs (${p.job_results.length})</div>
                            <div style="display:flex;flex-direction:column;gap:6px;">
                                ${p.job_results
                                    .map(
                                        (j) => `
                                    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;background:var(--bg-surface-tinted);border:1px solid var(--border);border-radius:6px;">
                                        <div class="entity-cell">
                                            ${companyAvatar(j.company, 30)}
                                            <div>
                                                <strong style="font-size:13px;">${escapeHTML(j.title)}</strong>
                                                <div class="form-hint">${escapeHTML(j.company)} · ${escapeHTML(j.location || "Remote")}</div>
                                            </div>
                                        </div>
                                        <div style="display:flex;gap:6px;">
                                            <button type="button" class="btn btn-secondary btn-xs copilot-job-inspect" data-job-id="${j.id}">Inspect</button>
                                            <button type="button" class="btn btn-primary btn-xs copilot-job-track" data-job-id="${j.id}">+ Track</button>
                                        </div>
                                    </div>`
                                    )
                                    .join("")}
                            </div>
                          </div>`
                        : ""
                }

                ${
                    Array.isArray(p.application_results) && p.application_results.length
                        ? `<div style="border-top:1px solid var(--border);padding-top:10px;">
                            <div class="form-label" style="margin-bottom:6px;">Applications (${p.application_results.length})</div>
                            <div style="display:flex;flex-direction:column;gap:6px;">
                                ${p.application_results
                                    .map(
                                        (a) => `
                                    <div class="copilot-app-inspect" data-app-id="${a.id}" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;background:var(--bg-surface-tinted);border:1px solid var(--border);border-radius:6px;">
                                        <div class="entity-cell">
                                            ${companyAvatar(a.company, 30)}
                                            <div>
                                                <strong style="font-size:13px;">${escapeHTML(a.role)}</strong>
                                                <div class="form-hint">${escapeHTML(a.company)} · Approved: ${a.user_approved ? "Yes" : "No"}</div>
                                            </div>
                                        </div>
                                        ${statusBadge(a.status)}
                                    </div>`
                                    )
                                    .join("")}
                            </div>
                          </div>`
                        : ""
                }

                ${
                    p.skill_gap_analysis
                        ? `<div style="border-top:1px solid var(--border);padding-top:10px;">
                            <div class="form-label" style="margin-bottom:6px;">Skill Gap Analysis</div>
                            <div class="skill-gap-output">${escapeHTML(p.skill_gap_analysis)}</div>
                          </div>`
                        : ""
                }

                ${
                    p.tailored_resume
                        ? `<div style="border-top:1px solid var(--border);padding-top:10px;">
                            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">
                                <span class="form-label">Tailored Resume Draft</span>
                                <div style="display:flex;align-items:center;gap:8px;">
                                    ${p.resume_audit?.status ? statusBadge(p.resume_audit.status) : ""}
                                    ${p.resume_evaluation?.overall_score !== undefined ? renderScoreRing(p.resume_evaluation.overall_score, 38, true) : ""}
                                </div>
                            </div>
                            <div class="document-preview" style="max-height:260px;">${escapeHTML(p.tailored_resume.tailored_resume || "")}</div>
                          </div>`
                        : ""
                }

                ${p.next_action ? `<div class="form-hint">Next action: <span class="mono">${escapeHTML(p.next_action)}</span></div>` : ""}
            </div>
        </div>
    `;
}

function buildDemoOrchestratorResponse(query) {
    const q = query.toLowerCase();
    if (q.includes("application") || q.includes("status")) {
        return {
            intent: "APPLICATION_TRACKING",
            messages: [`Found ${state.applications.length} tracked applications in preview workspace.`],
            application_results: state.applications,
            next_action: "DISPLAY_APPLICATIONS"
        };
    }
    if (q.includes("find") || q.includes("job") || q.includes("search")) {
        return {
            intent: "JOB_SEARCH",
            messages: [`Found ${state.jobs.length} stored opportunities matching preview workspace.`],
            job_results: state.jobs,
            next_action: "DISPLAY_JOBS"
        };
    }
    return {
        intent: "CAREER_ASSISTANCE",
        messages: [
            "Preview mode is active because the FastAPI backend is offline. Start uvicorn to run live multi-agent orchestration."
        ],
        next_action: "CLARIFY"
    };
}
