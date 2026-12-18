const STORAGE_KEY_API = "kestrel_api_base";
const DEFAULT_API_BASE = "http://127.0.0.1:8000";

export function getApiBase() {
    const saved = localStorage.getItem(STORAGE_KEY_API);
    if (saved && saved.trim()) {
        return saved.trim().replace(/\/+$/, "");
    }
    return DEFAULT_API_BASE;
}

export function setApiBase(url) {
    const cleaned = (url || DEFAULT_API_BASE).trim().replace(/\/+$/, "");
    localStorage.setItem(STORAGE_KEY_API, cleaned);
    return cleaned;
}

export async function apiRequest(path, options = {}) {
    const base = getApiBase();
    const url = `${base}${path}`;

    const config = {
        ...options,
        headers: {
            ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
            ...(options.headers || {})
        }
    };

    const response = await fetch(url, config);
    let data = null;

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        const text = await response.text();
        data = text ? { detail: text } : null;
    }

    if (!response.ok) {
        const message =
            (data && (data.detail || data.message || data.error)) ||
            `Request failed (${response.status})`;
        const err = new Error(typeof message === "string" ? message : JSON.stringify(message));
        err.status = response.status;
        err.data = data;
        throw err;
    }

    return data;
}

export const KestrelAPI = {
    health: () => apiRequest("/"),

    // Resumes
    listResumes: () => apiRequest("/resumes"),
    getResume: (resumeId) => apiRequest(`/resumes/${encodeURIComponent(resumeId)}`),
    uploadResume: (file, resumeType) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("resume_type", resumeType);
        return apiRequest("/resumes/upload", {
            method: "POST",
            body: formData
        });
    },
    deleteResume: (resumeId) =>
        apiRequest(`/resumes/${encodeURIComponent(resumeId)}`, { method: "DELETE" }),

    // Tailoring & Audit
    tailorResume: (resumeId, jobDescription) =>
        apiRequest("/resumes/tailor", {
            method: "POST",
            body: JSON.stringify({
                resume_id: resumeId,
                job_description: jobDescription
            })
        }),
    listTailoredVersions: (resumeId) =>
        apiRequest(`/resumes/${encodeURIComponent(resumeId)}/tailored`),
    getTailoredResume: (tailoredId) =>
        apiRequest(`/resumes/tailored/${encodeURIComponent(tailoredId)}`),
    approveTailoredResume: (tailoredId, approved) =>
        apiRequest(`/resumes/tailored/${encodeURIComponent(tailoredId)}/approval`, {
            method: "PATCH",
            body: JSON.stringify({ approved: Boolean(approved) })
        }),

    // Jobs
    discoverJobs: (keyword, location = "") => {
        const params = new URLSearchParams({ keyword });
        if (location && location.trim()) {
            params.set("location", location.trim());
        }
        return apiRequest(`/jobs/discover?${params.toString()}`, {
            method: "POST"
        });
    },
    listJobs: (filters = {}) => {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, val]) => {
            if (val !== undefined && val !== null && String(val).trim() !== "") {
                params.set(key, String(val).trim());
            }
        });
        return apiRequest(`/jobs?${params.toString()}`);
    },
    getJob: (jobId) => apiRequest(`/jobs/${encodeURIComponent(jobId)}`),

    // Career Preferences
    listPreferences: () => apiRequest("/preferences"),
    createPreference: (payload) =>
        apiRequest("/preferences", {
            method: "POST",
            body: JSON.stringify(payload)
        }),
    updatePreference: (id, payload) =>
        apiRequest(`/preferences/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(payload)
        }),
    deletePreference: (id) =>
        apiRequest(`/preferences/${encodeURIComponent(id)}`, {
            method: "DELETE"
        }),

    // Applications
    listApplications: (paramsObj = {}) => {
        const params = new URLSearchParams({ limit: "100", offset: "0" });
        Object.entries(paramsObj).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).trim() !== "") {
                params.set(k, String(v));
            }
        });
        return apiRequest(`/applications?${params.toString()}`);
    },
    createApplication: (payload) =>
        apiRequest("/applications", {
            method: "POST",
            body: JSON.stringify(payload)
        }),
    updateApplication: (id, payload) =>
        apiRequest(`/applications/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify(payload)
        }),
    approveApplication: (id, approved) =>
        apiRequest(`/applications/${encodeURIComponent(id)}/approval`, {
            method: "PATCH",
            body: JSON.stringify({ approved: Boolean(approved) })
        }),
    deleteApplication: (id) =>
        apiRequest(`/applications/${encodeURIComponent(id)}`, {
            method: "DELETE"
        }),

    // Application Automation Copilot
    inspectAutomationUrl: (url) =>
        apiRequest("/automation/inspect", {
            method: "POST",
            body: JSON.stringify({ url })
        }),
    prepareAutomation: (payload) =>
        apiRequest("/automation/prepare", {
            method: "POST",
            body: JSON.stringify(payload)
        }),

    // Orchestrator
    runOrchestrator: (payload) =>
        apiRequest("/orchestrator/run", {
            method: "POST",
            body: JSON.stringify(payload)
        })
};
