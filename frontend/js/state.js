import { KestrelAPI } from "./api.js";

export const DOMAIN_OPTIONS = [
    "AI / Machine Learning",
    "Software Development",
    "Data Science",
    "Cybersecurity",
    "Cloud Architecture",
    "DevOps & SRE",
    "QA & Testing",
    "Product & Technical Program"
];

export const APPLICATION_STATUSES = [
    "SAVED",
    "PREPARING",
    "READY_FOR_REVIEW",
    "APPLIED",
    "INTERVIEW",
    "OFFER",
    "REJECTED",
    "WITHDRAWN"
];

export const SAMPLE_WORKSPACE = {
    resumes: [
        {
            resume_id: "sample-res-ai-01",
            filename: "Aarav_Mehta_AI_ML_Engineer.pdf",
            resume_type: "AI / ML Engineering",
            uploaded_at: "2026-12-12T09:15:00Z",
            extracted_text:
                "AARAV MEHTA\nSenior ML & Backend Systems Engineer\n\nEXPERIENCE\n• Built multi-agent RAG evaluation pipelines in Python, FastAPI, LangChain, and ChromaDB.\n• Reduced inference latency by 34% across batch embedding and reranking services.\n• Designed automated CI/CD regression suites with pytest and Docker.\n\nSKILLS\nPython, FastAPI, PyTorch, LangGraph, SQL, PostgreSQL, Docker, AWS, Kubernetes, pytest"
        },
        {
            resume_id: "sample-res-sec-02",
            filename: "Aarav_Mehta_Cloud_Security.pdf",
            resume_type: "Cloud & Cybersecurity",
            uploaded_at: "2026-12-08T14:40:00Z",
            extracted_text:
                "AARAV MEHTA\nCloud Infrastructure & Application Security Engineer\n\nEXPERIENCE\n• Hardened IAM policies, VPC boundaries, and container supply-chain checks across AWS.\n• Implemented automated SAST/DAST gates and OAuth2 token audit logging.\n\nSKILLS\nAWS IAM, Terraform, Kubernetes, Python, OWASP, GitHub Actions, Linux, TLS"
        }
    ],
    preferences: [
        {
            id: 1,
            profile_name: "Senior AI & Platform Engineering",
            domains: ["AI / Machine Learning", "Software Development", "Cloud Architecture"],
            preferred_roles: ["ML Engineer", "AI Systems Engineer", "Backend Engineer"],
            locations: ["San Francisco", "New York", "Remote"],
            work_modes: ["Remote", "Hybrid"],
            employment_types: ["Full-time", "Permanent"],
            experience_level: "Mid-Senior",
            min_salary: 145000,
            max_salary: 210000,
            preferred_companies: ["Stripe", "Linear", "Datadog", "Anthropic"],
            created_at: "2026-12-01T10:00:00Z"
        }
    ],
    jobs: [
        {
            id: 101,
            source: "adzuna",
            external_id: "demo-101",
            title: "Senior AI Systems Engineer",
            company: "Northstar Compute",
            location: "San Francisco, CA (Hybrid)",
            category: "AI / Machine Learning",
            job_type: "Full-time",
            contract_type: "Permanent",
            salary_min: 165000,
            salary_max: 205000,
            posted_at: "2026-12-16T08:00:00Z",
            freshness_status: "fresh",
            url: "https://example.com/jobs/101",
            description:
                "Design production LLM evaluation pipelines, retrieval infrastructure, and deterministic guardrail critics in Python and FastAPI. Collaborate closely with product engineers on latency optimization, structured audit trails, and enterprise deployments.",
            match: {
                match_score: 92,
                matched_factors: ["role", "domain", "location", "employment_type", "salary"],
                unmatched_factors: [],
                factors: {
                    role: { status: "matched", score: 30, max_score: 30, reason: "Role matches your preferences." },
                    domain: { status: "matched", score: 20, max_score: 20, reason: "Domain matches your preferences." },
                    location: { status: "matched", score: 15, max_score: 15, reason: "Location matches your preferences." },
                    salary: { status: "matched", score: 5, max_score: 5, reason: "Job salary overlaps your preferred range." }
                }
            }
        },
        {
            id: 102,
            source: "adzuna",
            external_id: "demo-102",
            title: "Platform Security & DevSecOps Engineer",
            company: "Veridian Cloud",
            location: "Remote (US)",
            category: "Cybersecurity",
            job_type: "Full-time",
            contract_type: "Permanent",
            salary_min: 150000,
            salary_max: 185000,
            posted_at: "2026-12-14T12:00:00Z",
            freshness_status: "fresh",
            url: "https://example.com/jobs/102",
            description:
                "Own cloud security posture, IAM governance, Terraform policy checks, and automated CI/CD verification across multi-region Kubernetes clusters.",
            match: {
                match_score: 76,
                matched_factors: ["location", "employment_type", "salary"],
                unmatched_factors: ["domain"],
                factors: {
                    location: { status: "matched", score: 15, max_score: 15, reason: "Location matches your preferences." },
                    domain: { status: "not_matched", score: 0, max_score: 20, reason: "Domain does not match your preferences." },
                    salary: { status: "matched", score: 5, max_score: 5, reason: "Job salary overlaps your preferred range." }
                }
            }
        },
        {
            id: 103,
            source: "adzuna",
            external_id: "demo-103",
            title: "Backend Infrastructure Engineer — Data Pipelines",
            company: "Clearledger Financial",
            location: "New York, NY",
            category: "Software Development",
            job_type: "Full-time",
            contract_type: "Permanent",
            salary_min: 155000,
            salary_max: 190000,
            posted_at: "2026-12-11T15:30:00Z",
            freshness_status: "fresh",
            url: "https://example.com/jobs/103",
            description:
                "Build high-throughput ingestion APIs, SQLite/PostgreSQL analytical storage layers, and automated testing harnesses in Python.",
            match: {
                match_score: 85,
                matched_factors: ["role", "domain", "location", "salary"],
                unmatched_factors: [],
                factors: {}
            }
        }
    ],
    applications: [
        {
            id: 501,
            job_id: 101,
            resume_id: "sample-res-ai-01",
            tailored_resume_id: 901,
            company: "Northstar Compute",
            role: "Senior AI Systems Engineer",
            job_url: "https://example.com/jobs/101",
            application_method: "KESTREL",
            status: "READY_FOR_REVIEW",
            user_approved: false,
            approved_at: null,
            applied_at: null,
            notes: "Tailored resume passed factual audit (score 91/100). Pending final user sign-off.",
            created_at: "2026-12-16T10:15:00Z",
            updated_at: "2026-12-16T10:25:00Z"
        },
        {
            id: 502,
            job_id: 103,
            resume_id: "sample-res-ai-01",
            tailored_resume_id: null,
            company: "Clearledger Financial",
            role: "Backend Infrastructure Engineer — Data Pipelines",
            job_url: "https://example.com/jobs/103",
            application_method: "MANUAL",
            status: "INTERVIEW",
            user_approved: true,
            approved_at: "2026-12-12T11:00:00Z",
            applied_at: "2026-12-12T11:15:00Z",
            notes: "Technical architecture round scheduled for Dec 22.",
            created_at: "2026-12-11T16:00:00Z",
            updated_at: "2026-12-15T09:00:00Z"
        },
        {
            id: 503,
            job_id: 102,
            resume_id: "sample-res-sec-02",
            tailored_resume_id: null,
            company: "Veridian Cloud",
            role: "Platform Security & DevSecOps Engineer",
            job_url: "https://example.com/jobs/102",
            application_method: "KESTREL",
            status: "APPLIED",
            user_approved: true,
            approved_at: "2026-12-14T14:10:00Z",
            applied_at: "2026-12-14T14:20:00Z",
            notes: "Submitted with Cloud Security variant.",
            created_at: "2026-12-14T13:50:00Z",
            updated_at: "2026-12-14T14:20:00Z"
        }
    ],
    tailoredByResume: {
        "sample-res-ai-01": [
            {
                tailored_resume_id: 901,
                resume_id: "sample-res-ai-01",
                job_description: "Senior AI Systems Engineer at Northstar Compute",
                tailored_resume:
                    "AARAV MEHTA\nSenior AI Systems & Backend Engineer\n\nCORE COMPETENCIES\n• Production LLM Pipelines, Retrieval-Augmented Generation (RAG), FastAPI, LangChain/LangGraph, ChromaDB, pytest\n\nEXPERIENCE\n• Architected multi-agent RAG evaluation pipelines in Python and FastAPI with deterministic validation checks.\n• Reduced inference latency by 34% across batch embedding and reranking services.\n• Built automated CI/CD regression suites with pytest and Docker.",
                audit_report: {
                    status: "PASS",
                    risk_level: "LOW",
                    issues: [],
                    summary: "All tailored claims, metrics (34% latency reduction), and technical stack references are strictly verified against the source resume."
                },
                evaluation_report: {
                    overall_score: 91,
                    dimension_scores: {
                        relevance: 94,
                        keyword_coverage: 88,
                        readability: 92,
                        structure: 90,
                        evidence: 91
                    },
                    strengths: [
                        "Highlights RAG evaluation and latency optimization directly aligned with role.",
                        "Preserves verifiable quantitative evidence without exaggeration."
                    ],
                    improvements: [
                        "Consider emphasizing structured logging experience if applicable."
                    ],
                    summary: "Strong alignment with Senior AI Systems Engineer requirements with high factual fidelity."
                },
                revision_attempts: 0,
                review_status: "READY_FOR_USER_REVIEW",
                user_approved: false,
                created_at: "2026-12-16T10:12:00Z"
            }
        ]
    }
};

export const state = {
    route: "overview",
    apiOnline: false,
    demoMode: false,
    loading: false,

    resumes: [],
    selectedResumeId: null,
    selectedResumeDetail: null,
    tailoredVersions: [],
    selectedTailoredDetail: null,

    preferences: [],
    activePreferenceId: null,

    jobs: [],
    jobsReturned: 0,
    jobFilters: {
        keyword: "",
        location: "",
        freshness: "all",
        preference_id: "",
        page: 1,
        limit: 20
    },
    tailorJobId: null,

    applications: [],
    applicationsTotal: 0,
    applicationViewMode: "board", // 'board' | 'table'
    applicationStatusFilter: "",

    copilotMessages: [],
    copilotContext: {
        resume_id: "",
        job_id: "",
        application_id: ""
    }
};

const listeners = new Set();

export function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function notify() {
    listeners.forEach((fn) => {
        try {
            fn(state);
        } catch (err) {
            console.error("State subscriber error:", err);
        }
    });
}

export async function bootstrapWorkspace() {
    try {
        await KestrelAPI.health();
        state.apiOnline = true;
        state.demoMode = false;
        await refreshAllData();
    } catch {
        state.apiOnline = false;
        state.demoMode = true;
        loadSampleIntoState();
    }
    notify();
}

function loadSampleIntoState() {
    state.resumes = structuredClone(SAMPLE_WORKSPACE.resumes);
    state.preferences = structuredClone(SAMPLE_WORKSPACE.preferences);
    state.jobs = structuredClone(SAMPLE_WORKSPACE.jobs);
    state.applications = structuredClone(SAMPLE_WORKSPACE.applications);
    state.applicationsTotal = state.applications.length;
    state.activePreferenceId = state.preferences[0]?.id ?? null;
    state.jobFilters.preference_id = state.activePreferenceId ? String(state.activePreferenceId) : "";
    if (!state.selectedResumeId && state.resumes.length) {
        state.selectedResumeId = state.resumes[0].resume_id;
        state.selectedResumeDetail = state.resumes[0];
        state.tailoredVersions = structuredClone(
            SAMPLE_WORKSPACE.tailoredByResume[state.selectedResumeId] || []
        );
        state.selectedTailoredDetail = state.tailoredVersions[0] || null;
    }
}

export async function refreshAllData() {
    if (state.demoMode) {
        notify();
        return;
    }

    const [resumes, prefs, appsResp] = await Promise.all([
        KestrelAPI.listResumes().catch(() => []),
        KestrelAPI.listPreferences().catch(() => []),
        KestrelAPI.listApplications({ limit: 100, offset: 0 }).catch(() => ({ total: 0, applications: [] }))
    ]);

    state.resumes = Array.isArray(resumes) ? resumes : [];
    state.preferences = Array.isArray(prefs) ? prefs : [];
    state.applications = Array.isArray(appsResp?.applications) ? appsResp.applications : [];
    state.applicationsTotal = appsResp?.total ?? state.applications.length;

    if (!state.activePreferenceId && state.preferences.length > 0) {
        state.activePreferenceId = state.preferences[0].id;
        state.jobFilters.preference_id = String(state.activePreferenceId);
    } else if (
        state.activePreferenceId &&
        !state.preferences.some((p) => p.id === state.activePreferenceId)
    ) {
        state.activePreferenceId = state.preferences[0]?.id ?? null;
        state.jobFilters.preference_id = state.activePreferenceId ? String(state.activePreferenceId) : "";
    }

    await refreshJobs();

    if (state.resumes.length > 0) {
        const exists = state.resumes.some((r) => r.resume_id === state.selectedResumeId);
        if (!exists) {
            state.selectedResumeId = state.resumes[0].resume_id;
        }
        await loadResumeDetails(state.selectedResumeId);
    } else {
        state.selectedResumeId = null;
        state.selectedResumeDetail = null;
        state.tailoredVersions = [];
        state.selectedTailoredDetail = null;
    }

    notify();
}

export async function refreshJobs() {
    if (state.demoMode) {
        const kw = state.jobFilters.keyword.trim().toLowerCase();
        const loc = state.jobFilters.location.trim().toLowerCase();
        const fresh = state.jobFilters.freshness;
        state.jobs = SAMPLE_WORKSPACE.jobs.filter((job) => {
            if (kw && !(`${job.title} ${job.company} ${job.description}`).toLowerCase().includes(kw)) {
                return false;
            }
            if (loc && !(job.location || "").toLowerCase().includes(loc)) {
                return false;
            }
            if (fresh && fresh !== "all" && job.freshness_status !== fresh) {
                return false;
            }
            return true;
        });
        notify();
        return;
    }

    const query = {
        keyword: state.jobFilters.keyword,
        location: state.jobFilters.location,
        freshness: state.jobFilters.freshness || "all",
        limit: state.jobFilters.limit || 20,
        page: state.jobFilters.page || 1
    };
    if (state.jobFilters.preference_id) {
        query.preference_id = state.jobFilters.preference_id;
    }
    const resp = await KestrelAPI.listJobs(query).catch(() => ({ jobs: [], returned: 0 }));
    state.jobs = Array.isArray(resp?.jobs) ? resp.jobs : [];
    state.jobsReturned = resp?.returned ?? state.jobs.length;
    notify();
}

export async function refreshApplications() {
    if (state.demoMode) {
        notify();
        return;
    }
    const params = { limit: 100, offset: 0 };
    if (state.applicationStatusFilter) {
        params.status = state.applicationStatusFilter;
    }
    const resp = await KestrelAPI.listApplications(params);
    state.applications = resp.applications || [];
    state.applicationsTotal = resp.total ?? state.applications.length;
    notify();
}

export async function loadResumeDetails(resumeId) {
    if (!resumeId) return;
    state.selectedResumeId = resumeId;

    if (state.demoMode) {
        state.selectedResumeDetail = state.resumes.find((r) => r.resume_id === resumeId) || null;
        state.tailoredVersions = SAMPLE_WORKSPACE.tailoredByResume[resumeId] || [];
        state.selectedTailoredDetail = state.tailoredVersions[0] || null;
        notify();
        return;
    }

    const [detail, tailoredResp] = await Promise.all([
        KestrelAPI.getResume(resumeId).catch(() => null),
        KestrelAPI.listTailoredVersions(resumeId).catch(() => ({ versions: [] }))
    ]);

    state.selectedResumeDetail = detail;
    state.tailoredVersions = tailoredResp?.versions || [];

    if (state.tailoredVersions.length > 0) {
        const latestId = state.tailoredVersions[0].tailored_resume_id;
        state.selectedTailoredDetail = await KestrelAPI.getTailoredResume(latestId).catch(() => null);
    } else {
        state.selectedTailoredDetail = null;
    }

    notify();
}
