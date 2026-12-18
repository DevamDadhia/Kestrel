import { KestrelAPI } from "../api.js";
import { state, loadResumeDetails, refreshAllData } from "../state.js";
import { confirmAction, domainBadge, escapeHTML, formatDate, renderScoreRing, statusBadge, showToast } from "../ui.js";

export function renderResumesView(container, actions) {
    const resumes = state.resumes || [];
    const detail = state.selectedResumeDetail;
    const versions = state.tailoredVersions || [];
    const tailored = state.selectedTailoredDetail;
    const activeTab = state.resumeStudioTab || "tailoring";

    container.innerHTML = `
        <div class="split-workspace">
            <!-- Left: Resume Vault List -->
            <aside class="panel">
                <div class="panel-header">
                    <div>
                        <div class="panel-title">Resume Vault</div>
                        <div class="panel-subtitle">${resumes.length} PDF${resumes.length === 1 ? "" : "s"}</div>
                    </div>
                    <button type="button" class="btn btn-primary btn-xs" id="vaultUploadBtn">+ Upload</button>
                </div>

                ${
                    resumes.length === 0
                        ? `<div class="empty-state" style="padding:28px 16px;">
                            <h3>Vault is empty</h3>
                            <p>Upload a PDF resume to unlock tailoring, audits, and skill-gap diagnostics.</p>
                            <button type="button" class="btn btn-primary btn-sm" id="vaultEmptyUploadBtn">Upload Resume</button>
                        </div>`
                        : `<div class="vault-list">
                            ${resumes
                                .map((r) => {
                                    const active = r.resume_id === state.selectedResumeId;
                                    return `
                                    <div class="vault-item ${active ? "active" : ""}" data-resume-id="${escapeHTML(r.resume_id)}">
                                        <div class="vault-item-top">
                                            <span class="vault-item-name">${escapeHTML(r.filename)}</span>
                                            ${domainBadge(r.resume_type)}
                                        </div>
                                        <div class="vault-item-meta">
                                            <span class="mono">${escapeHTML(r.resume_id.slice(0, 8))}</span>
                                            <span>${formatDate(r.uploaded_at)}</span>
                                        </div>
                                    </div>`;
                                })
                                .join("")}
                        </div>`
                }
            </aside>

            <!-- Right: Resume Workspace -->
            <section class="panel">
                ${
                    !detail
                        ? `<div class="empty-state">
                            <h3>Select or upload a resume</h3>
                            <p>Choose a baseline PDF from the vault to inspect text, tailor for roles, or run skill-gap audits.</p>
                        </div>`
                        : `
                        <div class="panel-header" style="flex-wrap:wrap;">
                            <div>
                                <div class="panel-title">${escapeHTML(detail.filename)}</div>
                                <div class="panel-subtitle">${escapeHTML(detail.resume_type)} · <span class="mono">${escapeHTML(detail.resume_id.slice(0, 12))}</span></div>
                            </div>
                            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                                <div class="tabs">
                                    <button type="button" class="tab-btn ${activeTab === "tailoring" ? "active" : ""}" data-rtab="tailoring">Tailoring &amp; Audit</button>
                                    <button type="button" class="tab-btn ${activeTab === "skillgap" ? "active" : ""}" data-rtab="skillgap">Skill Gap</button>
                                    <button type="button" class="tab-btn ${activeTab === "baseline" ? "active" : ""}" data-rtab="baseline">Extracted Text</button>
                                </div>
                                <button type="button" class="btn btn-danger btn-xs" id="deleteResumeBtn">Delete</button>
                            </div>
                        </div>
                        <div class="panel-body">
                            ${
                                activeTab === "baseline"
                                    ? renderBaselineTab(detail)
                                    : activeTab === "skillgap"
                                    ? renderSkillGapTab(detail)
                                    : renderTailoringTab(detail, versions, tailored)
                            }
                        </div>
                    `
                }
            </section>
        </div>
    `;

    container.querySelector("#vaultUploadBtn")?.addEventListener("click", () => actions.openUploadResumeModal());
    container.querySelector("#vaultEmptyUploadBtn")?.addEventListener("click", () => actions.openUploadResumeModal());

    container.querySelectorAll("[data-resume-id]").forEach((el) => {
        el.addEventListener("click", async () => {
            await loadResumeDetails(el.dataset.resumeId);
        });
    });

    container.querySelectorAll("[data-rtab]").forEach((btn) => {
        btn.addEventListener("click", () => {
            state.resumeStudioTab = btn.dataset.rtab;
            renderResumesView(container, actions);
        });
    });

    container.querySelector("#deleteResumeBtn")?.addEventListener("click", async () => {
        if (!detail) return;
        if (state.demoMode) {
            showToast("Deleting resumes requires the live backend API.", "error");
            return;
        }
        const ok = await confirmAction({
            title: "Delete Baseline Resume",
            message: `Remove "${detail.filename}" from your Resume Vault? This cannot be undone.`,
            confirmLabel: "Delete PDF"
        });
        if (!ok) return;

        try {
            await KestrelAPI.deleteResume(detail.resume_id);
            showToast("Resume deleted from vault.", "success");
            state.selectedResumeId = null;
            await refreshAllData();
        } catch (err) {
            showToast(err.message || "Failed to delete resume", "error");
        }
    });

    if (activeTab === "baseline" && detail) {
        container.querySelector("#copyBaselineBtn")?.addEventListener("click", async () => {
            await navigator.clipboard?.writeText(detail.extracted_text || "");
            showToast("Extracted resume text copied.", "success");
        });
    }

    if (activeTab === "tailoring" && detail) {
        bindTailoringHandlers(container, detail, actions);
    }

    if (activeTab === "skillgap" && detail) {
        bindSkillGapHandlers(container, detail, actions);
    }
}

function renderBaselineTab(detail) {
    return `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span class="form-hint">Parsed PDF content</span>
            <button type="button" class="btn btn-secondary btn-xs" id="copyBaselineBtn">Copy Text</button>
        </div>
        <div class="document-preview">${escapeHTML(detail.extracted_text || "No extracted text available.")}</div>
    `;
}

function renderSkillGapTab(detail) {
    const jobs = state.jobs || [];
    const lastReport = state.lastSkillGapReport;

    return `
        <div style="display:flex;flex-direction:column;gap:16px;">
            <div class="audit-box">
                <div class="form-label" style="margin-bottom:6px;">Skill Gap Analysis · ${escapeHTML(detail.filename)}</div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                    <select class="select" id="skillGapJobSelect" style="flex:1;min-width:240px;">
                        <option value="">Select a target job...</option>
                        ${jobs
                            .map(
                                (j) => `<option value="${j.id}" ${String(j.id) === String(state.skillGapJobId || "") ? "selected" : ""}>${escapeHTML(j.title)} — ${escapeHTML(j.company)}</option>`
                            )
                            .join("")}
                    </select>
                    <button type="button" class="btn btn-primary" id="runSkillGapBtn">Run Analysis</button>
                </div>
            </div>

            <div id="skillGapResultRegion">
                ${
                    lastReport
                        ? `<div class="panel" style="box-shadow:none;">
                            <div class="panel-header">
                                <div class="panel-title">Skill Gap &amp; Readiness Report</div>
                                <span class="badge badge-teal">RAG Verified</span>
                            </div>
                            <div class="panel-body">
                                <div class="skill-gap-output">${escapeHTML(lastReport)}</div>
                            </div>
                        </div>`
                        : `<div class="empty-state" style="padding:28px 16px;">
                            <p>Select a target job above to identify matching skills, missing qualifications, and upskilling recommendations.</p>
                        </div>`
                }
            </div>
        </div>
    `;
}

function renderTailoringTab(detail, versions, tailored) {
    const jobs = state.jobs || [];
    const audit = tailored?.audit_report;
    const evalRep = tailored?.evaluation_report;

    return `
        <div style="display:flex;flex-direction:column;gap:18px;">
            <form id="tailorForm" class="audit-box" style="display:flex;flex-direction:column;gap:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                    <span class="form-label">Generate Tailored Version</span>
                    <select class="select" id="tailorJobPreset" style="width:280px;">
                        <option value="">Prefill from discovered job...</option>
                        ${jobs
                            .map(
                                (j) => `<option value="${j.id}" ${String(state.tailorJobId || "") === String(j.id) ? "selected" : ""}>${escapeHTML(j.title)} — ${escapeHTML(j.company)}</option>`
                            )
                            .join("")}
                    </select>
                </div>
                <textarea class="textarea" id="tailorJobDesc" rows="4" required minlength="20" placeholder="Paste target job description (minimum 20 characters)...">${escapeHTML(state.tailorDraftJD || "")}</textarea>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                    <span class="form-hint">Verified by independent factual guardrail critic</span>
                    <button type="submit" class="btn btn-primary" id="tailorSubmitBtn">Generate &amp; Audit</button>
                </div>
            </form>

            ${
                versions.length > 0
                    ? `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid var(--border);">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                            <span class="form-label">Version:</span>
                            <select class="select" id="tailoredVersionSelect" style="width:auto;min-width:230px;">
                                ${versions
                                    .map(
                                        (v, idx) => `<option value="${v.tailored_resume_id}" ${tailored && v.tailored_resume_id === tailored.tailored_resume_id ? "selected" : ""}>#${v.tailored_resume_id} (${idx === 0 ? "Latest · " : ""}${formatDate(v.created_at)})</option>`
                                    )
                                    .join("")}
                            </select>
                        </div>
                        ${
                            tailored
                                ? `<div style="display:flex;align-items:center;gap:8px;">
                                    ${statusBadge(tailored.review_status)}
                                    ${
                                        tailored.user_approved
                                            ? `<span class="badge badge-success">Approved</span>`
                                            : `<span class="badge badge-neutral">Pending Sign-off</span>`
                                    }
                                </div>`
                                : ""
                        }
                    </div>`
                    : ""
            }

            ${
                tailored
                    ? renderTailoredDetailSection(tailored, audit, evalRep)
                    : `<div class="empty-state" style="padding:26px 16px;">
                        <p>No tailored versions yet. Paste a job description above to generate one.</p>
                    </div>`
            }
        </div>
    `;
}

function renderTailoredDetailSection(tailored, audit, evalRep) {
    const auditStatus = audit?.status || "UNKNOWN";
    const canApprove = auditStatus === "PASS" && tailored.review_status === "READY_FOR_USER_REVIEW";
    const dims = evalRep?.dimension_scores || {};

    return `
        <div class="grid-1-1">
            <div style="display:flex;flex-direction:column;gap:10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <span class="form-label">Tailored Resume</span>
                    <div style="display:flex;gap:6px;">
                        <button type="button" class="btn btn-secondary btn-xs" id="copyTailoredBtn">Copy</button>
                        <button type="button" class="btn btn-secondary btn-xs" id="downloadTailoredBtn">Download .txt</button>
                    </div>
                </div>
                <div class="document-preview" style="max-height:520px;">${escapeHTML(tailored.tailored_resume)}</div>
            </div>

            <div style="display:flex;flex-direction:column;gap:14px;">
                <div class="audit-box">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <span class="form-label">Factual Guardrail Audit</span>
                        <div style="display:flex;gap:6px;align-items:center;">
                            ${statusBadge(auditStatus)}
                            <span class="badge badge-neutral">Risk: ${escapeHTML(audit?.risk_level || "N/A")}</span>
                        </div>
                    </div>
                    <p style="font-size:12.5px;color:var(--text-secondary);">${escapeHTML(audit?.summary || "No audit summary provided.")}</p>
                    <div style="font-size:11.5px;color:var(--text-tertiary);margin-top:6px;">
                        Auto-revisions: <strong class="mono">${tailored.revision_attempts ?? 0}</strong>
                    </div>
                    ${
                        Array.isArray(audit?.issues) && audit.issues.length > 0
                            ? audit.issues
                                  .map(
                                      (issue) => `
                                <div class="audit-issue">
                                    <div style="display:flex;justify-content:space-between;gap:8px;">
                                        <strong style="font-size:12px;">${escapeHTML(issue.claim)}</strong>
                                        <span class="badge badge-error">${escapeHTML(issue.severity)}</span>
                                    </div>
                                    <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${escapeHTML(issue.reason)}</div>
                                </div>`
                                  )
                                  .join("")
                            : ""
                    }
                </div>

                ${
                    evalRep
                        ? `<div class="audit-box">
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                                <span class="form-label">Quality Evaluation</span>
                                ${renderScoreRing(evalRep.overall_score, 44, true)}
                            </div>
                            <div style="display:flex;flex-direction:column;gap:9px;margin-bottom:12px;">
                                ${[
                                    ["Relevance", dims.relevance],
                                    ["Keyword Coverage", dims.keyword_coverage],
                                    ["Readability", dims.readability],
                                    ["Structure", dims.structure],
                                    ["Evidence Support", dims.evidence]
                                ]
                                    .map(([label, score]) => {
                                        const val = Number(score ?? 0);
                                        const cls = val >= 80 ? "high" : val >= 60 ? "mid" : "low";
                                        return `
                                        <div class="score-bar-row">
                                            <div class="score-bar-label">
                                                <span>${label}</span>
                                                <span class="mono tabular-nums">${val}/100</span>
                                            </div>
                                            <div class="score-track">
                                                <div class="score-fill ${cls}" style="width:${Math.min(100, Math.max(0, val))}%"></div>
                                            </div>
                                        </div>`;
                                    })
                                    .join("")}
                            </div>
                            ${
                                evalRep.strengths?.length
                                    ? `<div style="margin-bottom:8px;">
                                        <div class="form-hint" style="font-weight:600;color:var(--success-text);margin-bottom:3px;">Strengths</div>
                                        <ul style="padding-left:16px;font-size:12px;color:var(--text-secondary);">
                                            ${evalRep.strengths.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}
                                        </ul>
                                    </div>`
                                    : ""
                            }
                            ${
                                evalRep.improvements?.length
                                    ? `<div>
                                        <div class="form-hint" style="font-weight:600;color:var(--warning-text);margin-bottom:3px;">Improvements</div>
                                        <ul style="padding-left:16px;font-size:12px;color:var(--text-secondary);">
                                            ${evalRep.improvements.map((s) => `<li>${escapeHTML(s)}</li>`).join("")}
                                        </ul>
                                    </div>`
                                    : ""
                            }
                        </div>`
                        : ""
                }

                <div class="panel" style="padding:14px;box-shadow:none;background:var(--bg-surface);">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                        <div>
                            <div style="font-size:13px;font-weight:600;">Approval Gate</div>
                            <div style="font-size:12px;color:var(--text-secondary);">
                                ${
                                    tailored.user_approved
                                        ? "Approved for application."
                                        : canApprove
                                        ? "Audit passed. Ready for approval."
                                        : "Requires PASS audit status."
                                }
                            </div>
                        </div>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                            ${
                                tailored.user_approved
                                    ? `<button type="button" class="btn btn-secondary btn-sm" id="revokeTailoredBtn">Revoke</button>
                                       <button type="button" class="btn btn-primary btn-sm" id="createAppFromTailoredBtn">Use in Application</button>`
                                    : `<button type="button" class="btn btn-success btn-sm" id="approveTailoredBtn" ${canApprove ? "" : "disabled"}>Approve Version</button>`
                            }
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function bindTailoringHandlers(container, detail, actions) {
    const preset = container.querySelector("#tailorJobPreset");
    const jdArea = container.querySelector("#tailorJobDesc");

    preset?.addEventListener("change", () => {
        state.tailorJobId = preset.value || null;
        const job = state.jobs.find((j) => String(j.id) === preset.value);
        if (job) {
            const text = `${job.title} at ${job.company}\n\n${job.description || ""}`;
            jdArea.value = text;
            state.tailorDraftJD = text;
        }
    });

    jdArea?.addEventListener("input", () => {
        state.tailorDraftJD = jdArea.value;
    });

    container.querySelector("#tailorForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const jd = jdArea.value.trim();
        if (jd.length < 20) {
            showToast("Please provide at least 20 characters for the job description.", "error");
            return;
        }
        if (state.demoMode) {
            showToast("AI resume tailoring requires the FastAPI backend running.", "error");
            return;
        }

        const btn = container.querySelector("#tailorSubmitBtn");
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span><span>Tailoring...</span>`;
        try {
            const res = await KestrelAPI.tailorResume(detail.resume_id, jd);
            showToast("Tailored resume generated and audited.", "success");
            await loadResumeDetails(detail.resume_id);
            if (res.tailored_resume_id) {
                state.selectedTailoredDetail = await KestrelAPI.getTailoredResume(res.tailored_resume_id);
            }
            renderResumesView(container, actions);
        } catch (err) {
            showToast(err.message || "Resume tailoring failed", "error");
        } finally {
            btn.disabled = false;
            btn.textContent = "Generate & Audit";
        }
    });

    container.querySelector("#tailoredVersionSelect")?.addEventListener("change", async (e) => {
        const id = Number(e.target.value);
        if (state.demoMode) {
            state.selectedTailoredDetail = state.tailoredVersions.find((v) => v.tailored_resume_id === id) || null;
        } else {
            state.selectedTailoredDetail = await KestrelAPI.getTailoredResume(id).catch(() => null);
        }
        renderResumesView(container, actions);
    });

    container.querySelector("#copyTailoredBtn")?.addEventListener("click", async () => {
        await navigator.clipboard?.writeText(state.selectedTailoredDetail?.tailored_resume || "");
        showToast("Tailored resume copied.", "success");
    });

    container.querySelector("#downloadTailoredBtn")?.addEventListener("click", () => {
        const t = state.selectedTailoredDetail;
        if (!t?.tailored_resume) return;
        const blob = new Blob([t.tailored_resume], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `tailored_resume_v${t.tailored_resume_id}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    });

    const toggleApproval = async (approved) => {
        const t = state.selectedTailoredDetail;
        if (!t) return;
        if (state.demoMode) {
            t.user_approved = approved;
            showToast(approved ? "Tailored resume approved (Preview)." : "Approval revoked (Preview).", "success");
            renderResumesView(container, actions);
            return;
        }
        try {
            await KestrelAPI.approveTailoredResume(t.tailored_resume_id, approved);
            state.selectedTailoredDetail = await KestrelAPI.getTailoredResume(t.tailored_resume_id);
            showToast(approved ? "Tailored resume approved." : "Approval revoked.", "success");
            renderResumesView(container, actions);
        } catch (err) {
            showToast(err.message || "Could not update approval", "error");
        }
    };

    container.querySelector("#approveTailoredBtn")?.addEventListener("click", () => toggleApproval(true));
    container.querySelector("#revokeTailoredBtn")?.addEventListener("click", () => toggleApproval(false));
    container.querySelector("#createAppFromTailoredBtn")?.addEventListener("click", () => {
        const t = state.selectedTailoredDetail;
        const job = state.jobs.find((j) => String(j.id) === String(state.tailorJobId || ""));
        actions.openNewApplicationModal({
            resume_id: detail.resume_id,
            tailored_resume_id: t?.tailored_resume_id ?? null,
            job_id: job?.id ?? null,
            role: job?.title || "",
            company: job?.company || "",
            job_url: job?.url || "",
            status: "READY_FOR_REVIEW",
            application_method: "KESTREL"
        });
    });
}

function bindSkillGapHandlers(container, detail, actions) {
    const select = container.querySelector("#skillGapJobSelect");
    const btn = container.querySelector("#runSkillGapBtn");

    select?.addEventListener("change", () => {
        state.skillGapJobId = select.value;
    });

    btn?.addEventListener("click", async () => {
        const jobId = select.value;
        if (!jobId) {
            showToast("Select a target job first.", "error");
            return;
        }
        if (state.demoMode) {
            state.lastSkillGapReport =
                "1. MATCHING SKILLS\n• Python, FastAPI, RAG pipelines, Docker, pytest\n\n2. MISSING SKILLS\n• Distributed Kafka event streaming\n\n3. PARTIALLY DEMONSTRATED SKILLS\n• Multi-region Kubernetes observability\n\n4. RECOMMENDATIONS\n• Highlight FastAPI async throughput metrics and Docker deployment details.\n\n5. OVERALL ASSESSMENT\nStrong core alignment with minor distributed-messaging gaps.";
            renderResumesView(container, actions);
            return;
        }

        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span><span>Analyzing...</span>`;
        try {
            const resp = await KestrelAPI.runOrchestrator({
                user_query: "Analyze my skill gap for this job",
                resume_id: detail.resume_id,
                job_id: Number(jobId)
            });
            state.lastSkillGapReport =
                resp.skill_gap_analysis ||
                resp.error ||
                (resp.messages || []).join("\n") ||
                "No analysis returned.";
            showToast("Skill gap analysis completed.", "success");
            renderResumesView(container, actions);
        } catch (err) {
            showToast(err.message || "Skill gap analysis failed", "error");
        } finally {
            btn.disabled = false;
            btn.textContent = "Run Analysis";
        }
    });
}
