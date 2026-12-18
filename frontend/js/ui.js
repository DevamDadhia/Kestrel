export function escapeHTML(value) {
    if (value === null || value === undefined) return "";
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

export function formatSalary(min, max) {
    if (min == null && max == null) return "Compensation undisclosed";
    const fmt = (n) => {
        if (n >= 1000) return `$${Math.round(n / 1000)}k`;
        return `$${Math.round(n)}`;
    };
    if (min != null && max != null && min !== max) {
        return `${fmt(min)} – ${fmt(max)}`;
    }
    return fmt(min ?? max);
}

const AVATAR_CLASSES = ["av-navy", "av-teal", "av-sage", "av-amber", "av-slate"];

export function companyAvatar(name, size = 34) {
    const clean = (name || "K").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    const initials =
        parts.length >= 2
            ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
            : clean.slice(0, 2).toUpperCase();
    let hash = 0;
    for (let i = 0; i < clean.length; i += 1) {
        hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
    }
    const cls = AVATAR_CLASSES[hash % AVATAR_CLASSES.length];
    return `<span class="company-avatar ${cls}" style="width:${size}px;height:${size}px;" aria-hidden="true">${escapeHTML(initials)}</span>`;
}

export function domainBadge(domain) {
    const d = (domain || "").toLowerCase();
    let cls = "badge-navy";
    if (d.includes("ai") || d.includes("data") || d.includes("ml")) cls = "badge-teal";
    else if (d.includes("security") || d.includes("qa") || d.includes("test")) cls = "badge-warning";
    else if (d.includes("cloud") || d.includes("devops") || d.includes("sre")) cls = "badge-success";
    return `<span class="badge ${cls}">${escapeHTML(domain)}</span>`;
}

export function renderScoreRing(score, size = 46, darkText = true) {
    const pct = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    const stroke = 4;
    const r = (size - stroke * 2) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ - (pct / 100) * circ;
    const color = pct >= 75 ? "#186A4B" : pct >= 50 ? "#1E446E" : "#B86B11";
    const track = darkText ? "#E1E6EE" : "rgba(255,255,255,0.18)";
    const textCls = darkText ? "ring-label ring-label-dark" : "ring-label";

    return `
        <div class="ring-wrap" style="width:${size}px;height:${size}px;">
            <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
                <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}" />
                <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
                    stroke-linecap="round"
                    stroke-dasharray="${circ.toFixed(1)}"
                    stroke-dashoffset="${offset.toFixed(1)}" />
            </svg>
            <span class="${textCls}" style="font-size:${size < 50 ? 11 : 13}px;">${pct}%</span>
        </div>
    `;
}

export function confirmAction({ title = "Confirm Action", message = "Are you sure?", confirmLabel = "Confirm", danger = true }) {
    return new Promise((resolve) => {
        openModal({
            title,
            bodyHTML: `<p style="font-size:13.5px;color:var(--text-secondary);line-height:1.55;">${escapeHTML(message)}</p>`,
            footerHTML: `
                <button type="button" class="btn btn-secondary" id="confirmCancelBtn">Cancel</button>
                <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" id="confirmProceedBtn">${escapeHTML(confirmLabel)}</button>
            `
        });
        document.getElementById("confirmCancelBtn")?.addEventListener("click", () => {
            closeModal();
            resolve(false);
        });
        document.getElementById("confirmProceedBtn")?.addEventListener("click", () => {
            closeModal();
            resolve(true);
        });
    });
}

export function statusBadge(status) {
    const map = {
        SAVED: { cls: "badge-neutral", label: "Saved" },
        PREPARING: { cls: "badge-navy", label: "Preparing" },
        READY_FOR_REVIEW: { cls: "badge-warning", label: "Ready for Review" },
        APPLIED: { cls: "badge-navy", label: "Applied" },
        INTERVIEW: { cls: "badge-success", label: "Interview" },
        OFFER: { cls: "badge-success", label: "Offer" },
        REJECTED: { cls: "badge-error", label: "Rejected" },
        WITHDRAWN: { cls: "badge-neutral", label: "Withdrawn" },
        PASS: { cls: "badge-success", label: "Audit Passed" },
        FAIL: { cls: "badge-error", label: "Audit Failed" },
        READY_FOR_USER_REVIEW: { cls: "badge-navy", label: "Ready for Review" },
        NEEDS_MANUAL_REVIEW: { cls: "badge-warning", label: "Needs Review" },
        fresh: { cls: "badge-success", label: "Fresh" },
        stale: { cls: "badge-warning", label: "Stale" },
        unknown: { cls: "badge-neutral", label: "Unverified" }
    };
    const cfg = map[status] || { cls: "badge-neutral", label: status || "Unknown" };
    return `<span class="badge ${cfg.cls}">${escapeHTML(cfg.label)}</span>`;
}

export function showToast(message, variant = "default") {
    const region = document.getElementById("toastRegion");
    if (!region) return;

    const el = document.createElement("div");
    el.className = `toast ${variant === "success" ? "toast-success" : variant === "error" ? "toast-error" : ""}`;
    el.innerHTML = `
        <span>${escapeHTML(message)}</span>
        <button type="button" class="btn-icon-subtle" style="color:rgba(255,255,255,0.75);width:20px;height:20px;" aria-label="Dismiss">&times;</button>
    `;

    el.querySelector("button").addEventListener("click", () => el.remove());
    region.appendChild(el);

    setTimeout(() => {
        if (el.parentNode) el.remove();
    }, 4500);
}

/* ============================================================
   Drawer Controller
   ============================================================ */

export function openDrawer({ eyebrow = "Details", title = "", bodyHTML = "", footerHTML = "" }) {
    const overlay = document.getElementById("drawerOverlay");
    document.getElementById("drawerEyebrow").textContent = eyebrow;
    document.getElementById("drawerTitle").textContent = title;
    document.getElementById("drawerBody").innerHTML = bodyHTML;

    const footer = document.getElementById("drawerFooter");
    if (footerHTML && footerHTML.trim()) {
        footer.innerHTML = footerHTML;
        footer.classList.remove("hidden");
    } else {
        footer.innerHTML = "";
        footer.classList.add("hidden");
    }

    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");
}

export function closeDrawer() {
    const overlay = document.getElementById("drawerOverlay");
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
}

/* ============================================================
   Modal Controller
   ============================================================ */

export function openModal({ title = "", subtitle = "", bodyHTML = "", footerHTML = "" }) {
    const overlay = document.getElementById("modalOverlay");
    document.getElementById("modalTitle").textContent = title;

    const sub = document.getElementById("modalSubtitle");
    if (subtitle) {
        sub.textContent = subtitle;
        sub.classList.remove("hidden");
    } else {
        sub.textContent = "";
        sub.classList.add("hidden");
    }

    document.getElementById("modalBody").innerHTML = bodyHTML;

    const footer = document.getElementById("modalFooter");
    if (footerHTML && footerHTML.trim()) {
        footer.innerHTML = footerHTML;
        footer.classList.remove("hidden");
    } else {
        footer.innerHTML = "";
        footer.classList.add("hidden");
    }

    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");
}

export function closeModal() {
    const overlay = document.getElementById("modalOverlay");
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
}
