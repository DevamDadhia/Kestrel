import { KestrelAPI } from "../api.js";
import { DOMAIN_OPTIONS, state, refreshAllData, refreshJobs } from "../state.js";
import { escapeHTML, formatSalary, showToast } from "../ui.js";

export function renderPreferencesView(container) {
    const prefs = state.preferences || [];
    const editingId = state.editingPreferenceId || (prefs[0]?.id ?? null);
    const activeEdit = prefs.find((p) => p.id === editingId) || null;

    const selectedDomains = new Set(activeEdit?.domains || []);
    const customDomains = (activeEdit?.domains || []).filter((d) => !DOMAIN_OPTIONS.includes(d));

    container.innerHTML = `
        <div class="split-workspace">
            <aside class="panel">
                <div class="panel-header">
                    <div>
                        <div class="panel-title">Career Profiles</div>
                        <div class="panel-subtitle">Switch or create target tracks</div>
                    </div>
                    <button type="button" class="btn btn-primary btn-xs" id="newPrefProfileBtn">+ New</button>
                </div>
                ${
                    prefs.length === 0
                        ? `<div class="empty-state" style="padding:26px 14px;">
                            <p>No profiles saved yet. Fill out the form to create your first target profile.</p>
                        </div>`
                        : `<div class="vault-list">
                            ${prefs
                                .map((p) => {
                                    const isSelected = p.id === editingId;
                                    const isActiveRank = p.id === state.activePreferenceId;
                                    return `
                                    <div class="vault-item ${isSelected ? "active" : ""}" data-pref-id="${p.id}">
                                        <div class="vault-item-top">
                                            <span class="vault-item-name">${escapeHTML(p.profile_name)}</span>
                                            ${isActiveRank ? `<span class="badge badge-navy">Active</span>` : ""}
                                        </div>
                                        <div class="vault-item-meta">
                                            <span>${(p.domains || []).length} domains · ${(p.preferred_roles || []).length} roles</span>
                                            <span>${escapeHTML(p.experience_level || "Any")}</span>
                                        </div>
                                    </div>`;
                                })
                                .join("")}
                        </div>`
                }
            </aside>

            <section class="panel">
                <div class="panel-header">
                    <div>
                        <div class="panel-title">${activeEdit ? `Edit Profile: ${escapeHTML(activeEdit.profile_name)}` : "Create Career Preference Profile"}</div>
                        <div class="panel-subtitle">Used by Kestrel's job matching engine to score and rank opportunities</div>
                    </div>
                    ${
                        activeEdit
                            ? `<div style="display:flex;gap:8px;">
                                <button type="button" class="btn btn-secondary btn-sm" id="setActivePrefBtn">${
                                    activeEdit.id === state.activePreferenceId ? "Active for Matching" : "Use for Matching"
                                }</button>
                                <button type="button" class="btn btn-danger btn-sm" id="deletePrefBtn">Delete</button>
                            </div>`
                            : ""
                    }
                </div>
                <form id="preferenceForm" class="panel-body" style="display:flex;flex-direction:column;gap:18px;">
                    <div class="form-grid-2">
                        <div class="form-field">
                            <label class="form-label" for="prefName">Profile Name</label>
                            <input type="text" class="input" id="prefName" required value="${escapeHTML(activeEdit?.profile_name || "My Career Profile")}" placeholder="e.g. Senior AI & Platform Engineering">
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="prefExp">Experience Level</label>
                            <select class="select" id="prefExp">
                                <option value="">Any level</option>
                                ${["Entry / Junior", "Mid-level", "Mid-Senior", "Senior", "Staff / Principal", "Lead / Manager"]
                                    .map(
                                        (lvl) => `<option value="${lvl}" ${activeEdit?.experience_level === lvl ? "selected" : ""}>${lvl}</option>`
                                    )
                                    .join("")}
                            </select>
                        </div>
                    </div>

                    <div class="form-field">
                        <label class="form-label">Target Career Domains</label>
                        <div class="chip-grid" id="domainChips">
                            ${DOMAIN_OPTIONS.map(
                                (domain) => `
                                <button type="button" class="domain-chip ${selectedDomains.has(domain) ? "selected" : ""}" data-domain="${escapeHTML(domain)}">
                                    ${escapeHTML(domain)}
                                </button>`
                            ).join("")}
                        </div>
                        <input type="text" class="input" id="customDomainsInput" style="margin-top:8px;" value="${escapeHTML(customDomains.join(", "))}" placeholder="Additional domains (comma-separated, e.g. FinTech, Embedded Systems)">
                    </div>

                    <div class="form-grid-2">
                        <div class="form-field">
                            <label class="form-label" for="prefRoles">Preferred Roles (comma-separated)</label>
                            <input type="text" class="input" id="prefRoles" value="${escapeHTML((activeEdit?.preferred_roles || []).join(", "))}" placeholder="ML Engineer, Backend Engineer, Security Analyst">
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="prefLocations">Preferred Locations (comma-separated)</label>
                            <input type="text" class="input" id="prefLocations" value="${escapeHTML((activeEdit?.locations || []).join(", "))}" placeholder="San Francisco, New York, Remote">
                        </div>
                    </div>

                    <div class="form-grid-2">
                        <div class="form-field">
                            <label class="form-label" for="prefWorkModes">Work Modes (comma-separated)</label>
                            <input type="text" class="input" id="prefWorkModes" value="${escapeHTML((activeEdit?.work_modes || []).join(", "))}" placeholder="Remote, Hybrid, On-site">
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="prefEmployment">Employment Types (comma-separated)</label>
                            <input type="text" class="input" id="prefEmployment" value="${escapeHTML((activeEdit?.employment_types || []).join(", "))}" placeholder="Full-time, Permanent, Contract">
                        </div>
                    </div>

                    <div class="form-grid-3">
                        <div class="form-field">
                            <label class="form-label" for="prefMinSalary">Minimum Salary (USD)</label>
                            <input type="number" class="input" id="prefMinSalary" min="0" step="1000" value="${activeEdit?.min_salary ?? ""}" placeholder="e.g. 120000">
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="prefMaxSalary">Maximum Salary (USD)</label>
                            <input type="number" class="input" id="prefMaxSalary" min="0" step="1000" value="${activeEdit?.max_salary ?? ""}" placeholder="e.g. 190000">
                        </div>
                        <div class="form-field">
                            <label class="form-label" for="prefCompanies">Target Companies (optional)</label>
                            <input type="text" class="input" id="prefCompanies" value="${escapeHTML((activeEdit?.preferred_companies || []).join(", "))}" placeholder="Stripe, Linear, Anthropic">
                        </div>
                    </div>

                    <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:8px;border-top:1px solid var(--border);">
                        <button type="submit" class="btn btn-primary" id="savePrefBtn">${activeEdit ? "Save Profile Changes" : "Create Career Profile"}</button>
                    </div>
                </form>
            </section>
        </div>
    `;

    // Domain chip toggles
    container.querySelectorAll(".domain-chip").forEach((chip) => {
        chip.addEventListener("click", () => chip.classList.toggle("selected"));
    });

    container.querySelectorAll("[data-pref-id]").forEach((el) => {
        el.addEventListener("click", () => {
            state.editingPreferenceId = Number(el.dataset.prefId);
            renderPreferencesView(container);
        });
    });

    container.querySelector("#newPrefProfileBtn").addEventListener("click", () => {
        state.editingPreferenceId = -1;
        renderPreferencesView(container);
    });

    container.querySelector("#setActivePrefBtn")?.addEventListener("click", async () => {
        if (!activeEdit) return;
        state.activePreferenceId = activeEdit.id;
        state.jobFilters.preference_id = String(activeEdit.id);
        showToast(`"${activeEdit.profile_name}" set as active matching profile.`, "success");
        await refreshJobs();
    });

    container.querySelector("#deletePrefBtn")?.addEventListener("click", async () => {
        if (!activeEdit) return;
        if (state.demoMode) {
            showToast("Profile deletion requires live backend connection.", "error");
            return;
        }
        try {
            await KestrelAPI.deletePreference(activeEdit.id);
            state.editingPreferenceId = null;
            showToast("Career preference profile deleted.", "success");
            await refreshAllData();
        } catch (err) {
            showToast(err.message || "Failed to delete profile", "error");
        }
    });

    container.querySelector("#preferenceForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (state.demoMode) {
            showToast("Saving preference profiles requires the live backend API.", "error");
            return;
        }

        const splitList = (val) =>
            val
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);

        const chipDomains = Array.from(container.querySelectorAll(".domain-chip.selected")).map(
            (el) => el.dataset.domain
        );
        const extraDomains = splitList(container.querySelector("#customDomainsInput").value);
        const domains = Array.from(new Set([...chipDomains, ...extraDomains]));

        const minSalVal = container.querySelector("#prefMinSalary").value;
        const maxSalVal = container.querySelector("#prefMaxSalary").value;

        const payload = {
            profile_name: container.querySelector("#prefName").value.trim() || "My Career Profile",
            domains,
            preferred_roles: splitList(container.querySelector("#prefRoles").value),
            locations: splitList(container.querySelector("#prefLocations").value),
            work_modes: splitList(container.querySelector("#prefWorkModes").value),
            employment_types: splitList(container.querySelector("#prefEmployment").value),
            experience_level: container.querySelector("#prefExp").value || null,
            min_salary: minSalVal !== "" ? Number(minSalVal) : null,
            max_salary: maxSalVal !== "" ? Number(maxSalVal) : null,
            preferred_companies: splitList(container.querySelector("#prefCompanies").value)
        };

        const btn = container.querySelector("#savePrefBtn");
        btn.disabled = true;
        try {
            let saved;
            if (activeEdit) {
                saved = await KestrelAPI.updatePreference(activeEdit.id, payload);
                showToast("Career preference profile updated.", "success");
            } else {
                saved = await KestrelAPI.createPreference(payload);
                state.activePreferenceId = saved.id;
                state.jobFilters.preference_id = String(saved.id);
                showToast("Career preference profile created.", "success");
            }
            state.editingPreferenceId = saved.id;
            await refreshAllData();
        } catch (err) {
            showToast(err.message || "Could not save profile", "error");
        } finally {
            btn.disabled = false;
        }
    });
}
