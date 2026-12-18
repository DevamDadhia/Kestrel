import { state } from "../state.js";
import { companyAvatar, domainBadge, escapeHTML, formatDate, formatSalary, renderScoreRing, statusBadge } from "../ui.js";

export function renderOverviewView(container, actions) {
    const apps = state.applications || [];
    const jobs = state.jobs || [];
    const resumes = state.resumes || [];
    const activePref = state.preferences.find((p) => p.id === state.activePreferenceId) || state.preferences[0];

    const stageCounts = {
        SAVED: 0,
        PREPARING: 0,
        READY_FOR_REVIEW: 0,
        APPLIED: 0,
        INTERVIEW: 0,
        OFFER: 0
    };
    apps.forEach((a) => {
        if (Object.hasOwn(stageCounts, a.status)) {
            stageCounts[a.status] += 1;
        }
    });

    const interviewCount = stageCounts.INTERVIEW + stageCounts.OFFER;
    const reviewPendingCount = stageCounts.READY_FOR_REVIEW;
    const freshJobsCount = jobs.filter((j) => j.freshness_status === "fresh").length;
    const recentApps = apps.slice(0, 5);
    const topJobs = jobs.slice(0, 4);

    let readiness = 20;
    if (resumes.length > 0) readiness += 30;
    if (activePref) readiness += 25;
    if (jobs.length > 0) readiness += 15;
    if (apps.length > 0) readiness += 10;
    readiness = Math.min(100, readiness);

    const circumference = 2 * Math.PI * 24;
    const dashOffset = circumference - (readiness / 100) * circumference;

    const totalFunnel = Math.max(
        1,
        stageCounts.SAVED +
            stageCounts.PREPARING +
            stageCounts.READY_FOR_REVIEW +
            stageCounts.APPLIED +
            stageCounts.INTERVIEW +
            stageCounts.OFFER
    );
    const pct = (val) => ((val / totalFunnel) * 100).toFixed(1);

    container.innerHTML = `
        <section class="briefing-banner">
            <div>
                <div class="briefing-eyebrow">Kestrel Workspace</div>
                <h2 class="briefing-title">Your career. Strategically managed.</h2>
                <div class="briefing-meta-pills">
                    <span class="briefing-pill">${resumes.length} Resume${resumes.length === 1 ? "" : "s"}</span>
                    <span class="briefing-pill">${apps.length} Tracked</span>
                    <span class="briefing-pill">${reviewPendingCount} Pending Review</span>
                </div>
                <div class="briefing-actions">
                    <button type="button" class="btn btn-banner-primary btn-sm" id="heroDiscoverBtn">Discover Jobs</button>
                    <button type="button" class="btn btn-banner-ghost btn-sm" data-nav="resumes">Tailor Resume</button>
                    <button type="button" class="btn btn-banner-ghost btn-sm" data-nav="copilot">AI Copilot</button>
                </div>
            </div>

            <div class="briefing-gauge-card">
                <div class="ring-wrap">
                    <svg width="62" height="62" viewBox="0 0 62 62">
                        <circle cx="31" cy="31" r="24" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="5" />
                        <circle cx="31" cy="31" r="24" fill="none" stroke="#64D2A3" stroke-width="5"
                            stroke-linecap="round"
                            stroke-dasharray="${circumference.toFixed(1)}"
                            stroke-dashoffset="${dashOffset.toFixed(1)}" />
                    </svg>
                    <span class="ring-label">${readiness}%</span>
                </div>
                <div>
                    <div style="font-size:12.5px;font-weight:600;color:#FFFFFF;">Readiness</div>
                    <div style="font-size:11.5px;color:#B7CBE0;margin-top:2px;">
                        ${activePref ? escapeHTML(activePref.profile_name) : "Set target profile"}
                    </div>
                </div>
            </div>
        </section>

        <div class="kpi-grid">
            <div class="kpi-card kpi-navy">
                <div class="kpi-top">
                    <span class="kpi-label">Applications</span>
                    <div class="kpi-icon-box">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10"/><path d="M7 12h6"/></svg>
                    </div>
                </div>
                <div class="kpi-value">${apps.length}</div>
                <div class="kpi-meta">${stageCounts.APPLIED} applied · ${interviewCount} active</div>
            </div>

            <div class="kpi-card kpi-teal">
                <div class="kpi-top">
                    <span class="kpi-label">Opportunities</span>
                    <div class="kpi-icon-box">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
                    </div>
                </div>
                <div class="kpi-value">${jobs.length}</div>
                <div class="kpi-meta">${freshJobsCount} fresh roles</div>
            </div>

            <div class="kpi-card kpi-steel">
                <div class="kpi-top">
                    <span class="kpi-label">Resume Vault</span>
                    <div class="kpi-icon-box">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    </div>
                </div>
                <div class="kpi-value">${resumes.length}</div>
                <div class="kpi-meta">Baseline PDFs</div>
            </div>

            <div class="kpi-card kpi-amber">
                <div class="kpi-top">
                    <span class="kpi-label">Review Gates</span>
                    <div class="kpi-icon-box">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                    </div>
                </div>
                <div class="kpi-value">${reviewPendingCount}</div>
                <div class="kpi-meta">${reviewPendingCount > 0 ? "Awaiting approval" : "All clear"}</div>
            </div>
        </div>

        <div class="grid-2-1" style="margin-bottom: 18px;">
            <div style="display:flex;flex-direction:column;gap:18px;">
                <section class="panel">
                    <div class="panel-header">
                        <div class="panel-title">Recent Applications</div>
                        <button type="button" class="btn btn-ghost btn-xs" data-nav="applications">View pipeline →</button>
                    </div>
                    ${
                        recentApps.length === 0
                            ? `<div class="empty-state">
                                <h3>No applications yet</h3>
                                <p>Track a role from Job Discovery or add one manually.</p>
                                <button type="button" class="btn btn-primary btn-sm" id="ovNewAppBtn">+ New Application</button>
                            </div>`
                            : `<div class="table-wrap">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th>Role</th>
                                            <th>Status</th>
                                            <th>Approval</th>
                                            <th>Updated</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${recentApps
                                            .map(
                                                (app) => `
                                            <tr class="ov-app-row" data-app-id="${app.id}" style="cursor:pointer;">
                                                <td>
                                                    <div class="entity-cell">
                                                        ${companyAvatar(app.company, 32)}
                                                        <div>
                                                            <span class="row-title">${escapeHTML(app.role)}</span>
                                                            <span class="row-sub">${escapeHTML(app.company)} · ${escapeHTML(app.application_method)}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>${statusBadge(app.status)}</td>
                                                <td>
                                                    ${
                                                        app.user_approved
                                                            ? `<span class="badge badge-success">Approved</span>`
                                                            : `<span class="badge badge-neutral">Pending</span>`
                                                    }
                                                </td>
                                                <td class="tabular-nums" style="color:var(--text-secondary);font-size:12px;">${formatDate(app.updated_at || app.created_at)}</td>
                                            </tr>`
                                            )
                                            .join("")}
                                    </tbody>
                                </table>
                            </div>`
                    }
                </section>

                <section class="panel">
                    <div class="panel-header">
                        <div class="panel-title">Priority Job Matches</div>
                        <button type="button" class="btn btn-ghost btn-xs" data-nav="jobs">All jobs →</button>
                    </div>
                    ${
                        topJobs.length === 0
                            ? `<div class="empty-state">
                                <h3>No jobs discovered yet</h3>
                                <p>Fetch live roles across AI/ML, Software, Security, Cloud, or DevOps.</p>
                                <button type="button" class="btn btn-primary btn-sm" data-nav="jobs">Discover Jobs</button>
                            </div>`
                            : `<div class="job-list">
                                ${topJobs
                                    .map((job) => {
                                        const score = job.match?.match_score;
                                        return `
                                        <div class="job-card">
                                            <div class="entity-cell" style="flex:1;min-width:0;">
                                                ${companyAvatar(job.company, 36)}
                                                <div class="job-main">
                                                    <div class="job-title-row">
                                                        <button type="button" class="job-title-btn ov-job-inspect" data-job-id="${job.id}">${escapeHTML(job.title)}</button>
                                                        ${statusBadge(job.freshness_status)}
                                                    </div>
                                                    <div class="job-meta-row">
                                                        <span>${escapeHTML(job.company)}</span>
                                                        <span>·</span>
                                                        <span>${escapeHTML(job.location || "Remote")}</span>
                                                        <span>·</span>
                                                        <span class="tabular-nums">${formatSalary(job.salary_min, job.salary_max)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="job-right" style="flex-direction:row;align-items:center;">
                                                ${score !== undefined ? renderScoreRing(score, 42, true) : ""}
                                                <button type="button" class="btn btn-secondary btn-xs ov-job-inspect" data-job-id="${job.id}">Open</button>
                                            </div>
                                        </div>`;
                                    })
                                    .join("")}
                            </div>`
                    }
                </section>
            </div>

            <div style="display:flex;flex-direction:column;gap:18px;">
                <section class="panel">
                    <div class="panel-header">
                        <div class="panel-title">Quick Launch</div>
                    </div>
                    <div class="panel-body">
                        <div class="action-tile-grid">
                            <button type="button" class="action-tile" id="ovDiscoverJobsBtn">
                                <div class="quick-action-icon qa-teal">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
                                </div>
                                <div>
                                    <div class="action-tile-title">Discover Jobs</div>
                                    <div class="action-tile-sub">Live search</div>
                                </div>
                            </button>

                            <button type="button" class="action-tile" id="ovUploadResumeBtn">
                                <div class="quick-action-icon qa-navy">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                </div>
                                <div>
                                    <div class="action-tile-title">Upload PDF</div>
                                    <div class="action-tile-sub">Resume vault</div>
                                </div>
                            </button>

                            <button type="button" class="action-tile" data-nav="resumes">
                                <div class="quick-action-icon qa-steel">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                                </div>
                                <div>
                                    <div class="action-tile-title">Tailor &amp; Audit</div>
                                    <div class="action-tile-sub">Guardrail studio</div>
                                </div>
                            </button>

                            <button type="button" class="action-tile" data-nav="copilot">
                                <div class="quick-action-icon qa-amber">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                                </div>
                                <div>
                                    <div class="action-tile-title">AI Copilot</div>
                                    <div class="action-tile-sub">Ask &amp; analyze</div>
                                </div>
                            </button>
                        </div>
                    </div>
                </section>

                <section class="panel">
                    <div class="panel-header">
                        <div class="panel-title">Active Target Profile</div>
                        <button type="button" class="btn btn-ghost btn-xs" data-nav="preferences">Edit</button>
                    </div>
                    <div class="panel-body">
                        ${
                            activePref
                                ? `<div style="display:flex;flex-direction:column;gap:11px;">
                                    <div>
                                        <div style="font-weight:600;font-size:14px;">${escapeHTML(activePref.profile_name)}</div>
                                        <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">
                                            ${escapeHTML(activePref.experience_level || "Any level")} · ${formatSalary(activePref.min_salary, activePref.max_salary)}
                                        </div>
                                    </div>
                                    <div class="chip-grid">
                                        ${(activePref.domains || []).slice(0, 4).map((d) => domainBadge(d)).join("")}
                                    </div>
                                    <div class="chip-grid">
                                        ${(activePref.preferred_roles || []).slice(0, 4).map((r) => `<span class="badge badge-neutral">${escapeHTML(r)}</span>`).join("")}
                                    </div>
                                </div>`
                                : `<div class="empty-state" style="padding:18px 10px;">
                                    <p>No career profile set.</p>
                                    <button type="button" class="btn btn-secondary btn-sm" data-nav="preferences">Create Profile</button>
                                </div>`
                        }
                    </div>
                </section>
            </div>
        </div>

        <!-- Lower Section: Application Pipeline Breakdown -->
        <section class="panel">
            <div class="panel-header">
                <div class="panel-title">Pipeline Overview</div>
                <button type="button" class="btn btn-secondary btn-xs" data-nav="applications">Manage Pipeline</button>
            </div>
            <div class="panel-body">
                <div class="funnel-track" aria-hidden="true">
                    <div class="funnel-seg seg-saved" style="width:${pct(stageCounts.SAVED)}%"></div>
                    <div class="funnel-seg seg-preparing" style="width:${pct(stageCounts.PREPARING)}%"></div>
                    <div class="funnel-seg seg-review" style="width:${pct(stageCounts.READY_FOR_REVIEW)}%"></div>
                    <div class="funnel-seg seg-applied" style="width:${pct(stageCounts.APPLIED)}%"></div>
                    <div class="funnel-seg seg-interview" style="width:${pct(stageCounts.INTERVIEW)}%"></div>
                    <div class="funnel-seg seg-offer" style="width:${pct(stageCounts.OFFER)}%"></div>
                </div>
                <div class="pipeline-stages">
                    <div class="stage-stat">
                        <div class="stage-stat-head"><span class="stage-dot seg-saved"></span><span class="stage-stat-label">Saved</span></div>
                        <div class="stage-stat-count">${stageCounts.SAVED}</div>
                    </div>
                    <div class="stage-stat">
                        <div class="stage-stat-head"><span class="stage-dot seg-preparing"></span><span class="stage-stat-label">Preparing</span></div>
                        <div class="stage-stat-count">${stageCounts.PREPARING}</div>
                    </div>
                    <div class="stage-stat">
                        <div class="stage-stat-head"><span class="stage-dot seg-review"></span><span class="stage-stat-label">Review Gate</span></div>
                        <div class="stage-stat-count">${stageCounts.READY_FOR_REVIEW}</div>
                    </div>
                    <div class="stage-stat">
                        <div class="stage-stat-head"><span class="stage-dot seg-applied"></span><span class="stage-stat-label">Applied</span></div>
                        <div class="stage-stat-count">${stageCounts.APPLIED}</div>
                    </div>
                    <div class="stage-stat">
                        <div class="stage-stat-head"><span class="stage-dot seg-interview"></span><span class="stage-stat-label">Interview</span></div>
                        <div class="stage-stat-count">${stageCounts.INTERVIEW}</div>
                    </div>
                    <div class="stage-stat">
                        <div class="stage-stat-head"><span class="stage-dot seg-offer"></span><span class="stage-stat-label">Offer</span></div>
                        <div class="stage-stat-count">${stageCounts.OFFER}</div>
                    </div>
                </div>
            </div>
        </section>
    `;

    container.querySelectorAll("[data-nav]").forEach((el) => {
        el.addEventListener("click", () => actions.navigate(el.dataset.nav));
    });
    container.querySelector("#heroDiscoverBtn")?.addEventListener("click", () => actions.openDiscoverJobsModal());
    container.querySelector("#ovNewAppBtn")?.addEventListener("click", () => actions.openNewApplicationModal());
    container.querySelector("#ovDiscoverJobsBtn")?.addEventListener("click", () => actions.openDiscoverJobsModal());
    container.querySelector("#ovUploadResumeBtn")?.addEventListener("click", () => actions.openUploadResumeModal());

    container.querySelectorAll(".ov-job-inspect").forEach((btn) => {
        btn.addEventListener("click", () => actions.inspectJob(Number(btn.dataset.jobId)));
    });
    container.querySelectorAll(".ov-app-row").forEach((row) => {
        row.addEventListener("click", () => actions.inspectApplication(Number(row.dataset.appId)));
    });
}
