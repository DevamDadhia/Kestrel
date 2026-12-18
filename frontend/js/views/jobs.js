import { KestrelAPI } from "../api.js";
import { state, refreshJobs } from "../state.js";
import {
    companyAvatar,
    domainBadge,
    escapeHTML,
    formatDate,
    formatSalary,
    renderScoreRing,
    statusBadge,
    showToast,
    openDrawer,
    closeDrawer
} from "../ui.js";

export function renderJobsView(container, actions) {
    const prefs = state.preferences || [];
    const jobs = state.jobs || [];
    const currentPage = state.jobFilters.page || 1;
    const limit = state.jobFilters.limit || 20;

    container.innerHTML = `
        <div class="panel" style="margin-bottom: 18px;">
            <div class="panel-header">
                <div class="panel-title">Live Market Discovery</div>
                <span class="badge badge-teal">Adzuna Live Search</span>
            </div>
            <form id="discoverJobsForm" class="filter-bar" style="border-bottom:none;">
                <input type="text" class="input input-grow" id="discoverKeyword" placeholder="Role or domain (e.g. AI Engineer, Cybersecurity, DevOps, Backend)" required minlength="2">
                <input type="text" class="input input-med" id="discoverLocation" placeholder="Location (optional)">
                <button type="submit" class="btn btn-primary" id="discoverSubmitBtn">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
                    <span>Fetch Opportunities</span>
                </button>
            </form>
        </div>

        <div class="panel">
            <div class="panel-header">
                <div class="panel-title">Opportunity Catalog <span class="mono" style="font-weight:500;color:var(--text-secondary);">(${jobs.length})</span></div>
                ${
                    state.jobFilters.preference_id
                        ? `<span class="badge badge-navy">Preference Matching Active</span>`
                        : `<span class="badge badge-neutral">Recent First</span>`
                }
            </div>

            <form id="filterJobsForm" class="filter-bar">
                <input type="text" class="input input-grow" id="filterKeyword" value="${escapeHTML(state.jobFilters.keyword)}" placeholder="Filter by title, company, or keyword...">
                <input type="text" class="input input-med" id="filterLocation" value="${escapeHTML(state.jobFilters.location)}" placeholder="Location">
                <select class="select" id="filterFreshness" style="width:140px;">
                    <option value="all" ${state.jobFilters.freshness === "all" ? "selected" : ""}>All Freshness</option>
                    <option value="fresh" ${state.jobFilters.freshness === "fresh" ? "selected" : ""}>Fresh Only</option>
                    <option value="unknown" ${state.jobFilters.freshness === "unknown" ? "selected" : ""}>Unverified</option>
                    <option value="stale" ${state.jobFilters.freshness === "stale" ? "selected" : ""}>Stale</option>
                </select>
                <select class="select" id="filterPreference" style="width:220px;">
                    <option value="">No Preference Ranking</option>
                    ${prefs
                        .map(
                            (p) => `<option value="${p.id}" ${String(p.id) === String(state.jobFilters.preference_id) ? "selected" : ""}>Rank: ${escapeHTML(p.profile_name)}</option>`
                        )
                        .join("")}
                </select>
                <button type="submit" class="btn btn-secondary">Apply</button>
                <button type="button" class="btn btn-ghost" id="resetJobFiltersBtn">Reset</button>
            </form>

            ${
                jobs.length === 0
                    ? `<div class="empty-state">
                        <div class="empty-state-icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>
                        </div>
                        <h3>No opportunities found</h3>
                        <p>Fetch live roles above or adjust your active filters.</p>
                    </div>`
                    : `<div class="job-list">
                        ${jobs.map((job) => renderJobRow(job)).join("")}
                    </div>
                    <div style="padding:12px 18px;border-top:1px solid var(--border);background:var(--bg-surface-tinted);display:flex;align-items:center;justify-content:space-between;">
                        <span class="form-hint mono">Page ${currentPage} · Showing ${jobs.length} role${jobs.length === 1 ? "" : "s"}</span>
                        <div style="display:flex;gap:8px;">
                            <button type="button" class="btn btn-secondary btn-xs" id="jobsPrevPageBtn" ${currentPage <= 1 ? "disabled" : ""}>← Previous</button>
                            <button type="button" class="btn btn-secondary btn-xs" id="jobsNextPageBtn" ${jobs.length < limit ? "disabled" : ""}>Next →</button>
                        </div>
                    </div>`
            }
        </div>
    `;

    container.querySelector("#discoverJobsForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const kw = container.querySelector("#discoverKeyword").value.trim();
        const loc = container.querySelector("#discoverLocation").value.trim();
        const btn = container.querySelector("#discoverSubmitBtn");

        if (state.demoMode) {
            showToast("Live Adzuna discovery requires the FastAPI backend running.", "error");
            return;
        }

        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span><span>Searching...</span>`;
        try {
            const res = await KestrelAPI.discoverJobs(kw, loc);
            showToast(
                `Discovered ${res.fetched ?? 0} openings (${res.fresh ?? 0} fresh).`,
                "success"
            );
            state.jobFilters.keyword = "";
            state.jobFilters.page = 1;
            await refreshJobs();
        } catch (err) {
            showToast(err.message || "Job discovery failed", "error");
        } finally {
            btn.disabled = false;
            btn.innerHTML = `<span>Fetch Opportunities</span>`;
        }
    });

    container.querySelector("#filterJobsForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        state.jobFilters.keyword = container.querySelector("#filterKeyword").value.trim();
        state.jobFilters.location = container.querySelector("#filterLocation").value.trim();
        state.jobFilters.freshness = container.querySelector("#filterFreshness").value;
        state.jobFilters.preference_id = container.querySelector("#filterPreference").value;
        state.jobFilters.page = 1;
        await refreshJobs();
    });

    container.querySelector("#filterPreference").addEventListener("change", async (e) => {
        state.jobFilters.preference_id = e.target.value;
        state.jobFilters.page = 1;
        await refreshJobs();
    });

    container.querySelector("#resetJobFiltersBtn").addEventListener("click", async () => {
        state.jobFilters = {
            keyword: "",
            location: "",
            freshness: "all",
            preference_id: state.activePreferenceId ? String(state.activePreferenceId) : "",
            page: 1,
            limit: 20
        };
        await refreshJobs();
    });

    container.querySelector("#jobsPrevPageBtn")?.addEventListener("click", async () => {
        if (currentPage > 1) {
            state.jobFilters.page = currentPage - 1;
            await refreshJobs();
        }
    });
    container.querySelector("#jobsNextPageBtn")?.addEventListener("click", async () => {
        state.jobFilters.page = currentPage + 1;
        await refreshJobs();
    });

    container.querySelectorAll(".job-inspect-trigger").forEach((el) => {
        el.addEventListener("click", () => inspectJobDrawer(Number(el.dataset.jobId), actions));
    });
    container.querySelectorAll(".job-skill-gap-btn").forEach((el) => {
        el.addEventListener("click", () => actions.openSkillGapModal(Number(el.dataset.jobId)));
    });
    container.querySelectorAll(".job-tailor-btn").forEach((el) => {
        el.addEventListener("click", () => actions.openTailorModalForJob(Number(el.dataset.jobId)));
    });
    container.querySelectorAll(".job-track-btn").forEach((el) => {
        el.addEventListener("click", () => actions.quickTrackJob(Number(el.dataset.jobId)));
    });
}

function renderJobRow(job) {
    const score = job.match?.match_score;
    const matchedFactors = job.match?.matched_factors || [];

    return `
        <article class="job-card">
            <div class="entity-cell" style="flex:1;min-width:0;align-items:flex-start;">
                ${companyAvatar(job.company, 40)}
                <div class="job-main">
                    <div class="job-title-row">
                        <button type="button" class="job-title-btn job-inspect-trigger" data-job-id="${job.id}">${escapeHTML(job.title)}</button>
                        ${statusBadge(job.freshness_status)}
                        ${job.category ? domainBadge(job.category) : ""}
                    </div>
                    <div class="job-meta-row">
                        <strong style="color:var(--text-primary);font-weight:500;">${escapeHTML(job.company)}</strong>
                        <span>·</span>
                        <span>${escapeHTML(job.location || "Location unspecified")}</span>
                        <span>·</span>
                        <span class="tabular-nums">${formatSalary(job.salary_min, job.salary_max)}</span>
                        ${job.job_type ? `<span>·</span><span>${escapeHTML(job.job_type)}</span>` : ""}
                        ${job.posted_at ? `<span>·</span><span>${formatDate(job.posted_at)}</span>` : ""}
                    </div>
                    ${job.description ? `<p class="job-snippet">${escapeHTML(job.description)}</p>` : ""}
                    ${
                        matchedFactors.length
                            ? `<div class="job-tags-row">
                                ${matchedFactors.map((f) => `<span class="badge badge-navy">✓ ${escapeHTML(f.replace("_", " "))}</span>`).join("")}
                            </div>`
                            : ""
                    }
                </div>
            </div>
            <div class="job-right">
                ${score !== undefined ? renderScoreRing(score, 46, true) : ""}
                <div class="job-actions">
                    <button type="button" class="btn btn-secondary btn-xs job-inspect-trigger" data-job-id="${job.id}">Details</button>
                    <button type="button" class="btn btn-secondary btn-xs job-skill-gap-btn" data-job-id="${job.id}">Skill Gap</button>
                    <button type="button" class="btn btn-secondary btn-xs job-tailor-btn" data-job-id="${job.id}">Tailor</button>
                    <button type="button" class="btn btn-primary btn-xs job-track-btn" data-job-id="${job.id}">+ Track</button>
                </div>
            </div>
        </article>
    `;
}

export async function inspectJobDrawer(jobId, actions) {
    let job = state.jobs.find((j) => j.id === jobId);
    if (!job && !state.demoMode) {
        try {
            job = await KestrelAPI.getJob(jobId);
        } catch (err) {
            showToast(err.message || "Could not load job", "error");
            return;
        }
    }
    if (!job) return;

    const factors = job.match?.factors ? Object.entries(job.match.factors) : [];

    openDrawer({
        eyebrow: `${job.company} · ${job.source || "Job Catalog"}`,
        title: job.title,
        bodyHTML: `
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
                <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                    ${statusBadge(job.freshness_status)}
                    ${job.category ? domainBadge(job.category) : ""}
                    ${job.job_type ? `<span class="badge badge-neutral">${escapeHTML(job.job_type)}</span>` : ""}
                    ${job.contract_type ? `<span class="badge badge-neutral">${escapeHTML(job.contract_type)}</span>` : ""}
                </div>
                ${job.match ? renderScoreRing(job.match.match_score, 48, true) : ""}
            </div>

            <div class="audit-box" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div>
                    <div class="form-hint">Location</div>
                    <div style="font-weight:500;">${escapeHTML(job.location || "Unspecified")}</div>
                </div>
                <div>
                    <div class="form-hint">Compensation</div>
                    <div style="font-weight:500;" class="tabular-nums">${formatSalary(job.salary_min, job.salary_max)}</div>
                </div>
                <div>
                    <div class="form-hint">Posted Date</div>
                    <div style="font-weight:500;">${formatDate(job.posted_at)}</div>
                </div>
                <div>
                    <div class="form-hint">External Link</div>
                    <div>${job.url ? `<a href="${escapeHTML(job.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-primary);font-weight:500;">Open Listing ↗</a>` : "—"}</div>
                </div>
            </div>

            ${
                factors.length
                    ? `<div>
                        <div class="form-label" style="margin-bottom:8px;">Match Breakdown</div>
                        <div style="display:flex;flex-direction:column;gap:6px;">
                            ${factors
                                .map(([name, info]) => {
                                    const badgeCls =
                                        info.status === "matched"
                                            ? "badge-success"
                                            : info.status === "not_matched"
                                            ? "badge-error"
                                            : "badge-neutral";
                                    return `
                                    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border:1px solid var(--border);border-radius:6px;background:var(--bg-surface);">
                                        <div>
                                            <div style="font-size:12.5px;font-weight:600;text-transform:capitalize;">${escapeHTML(name.replace("_", " "))}</div>
                                            <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHTML(info.reason)}</div>
                                        </div>
                                        <span class="badge ${badgeCls}">${info.score}/${info.max_score}</span>
                                    </div>`;
                                })
                                .join("")}
                        </div>
                    </div>`
                    : ""
            }

            <div>
                <div class="form-label" style="margin-bottom:6px;">Job Description</div>
                <div class="document-preview">${escapeHTML(job.description || "No detailed description provided.")}</div>
            </div>
        `,
        footerHTML: `
            <button type="button" class="btn btn-secondary" id="drawerSkillGapBtn">Skill Gap</button>
            <button type="button" class="btn btn-secondary" id="drawerTailorBtn">Tailor Resume</button>
            <button type="button" class="btn btn-primary" id="drawerTrackBtn">+ Track Application</button>
        `
    });

    document.getElementById("drawerSkillGapBtn")?.addEventListener("click", () => {
        closeDrawer();
        actions.openSkillGapModal(job.id);
    });
    document.getElementById("drawerTailorBtn")?.addEventListener("click", () => {
        closeDrawer();
        actions.openTailorModalForJob(job.id);
    });
    document.getElementById("drawerTrackBtn")?.addEventListener("click", async () => {
        await actions.quickTrackJob(job.id);
        closeDrawer();
    });
}
