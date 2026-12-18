
from langgraph.graph import StateGraph, START, END

from backend.graph.state import KestrelState

from backend.graph.nodes import (
    classify_request,
    route_request,
    job_search_node,
    skill_gap_node,
    resume_tailoring_node,
    application_tracking_node,
    career_assistance_node
)


builder = StateGraph(KestrelState)

# Register nodes
builder.add_node("classify_request", classify_request)
builder.add_node("job_search", job_search_node)
builder.add_node("skill_gap_analysis", skill_gap_node)
builder.add_node("resume_tailoring", resume_tailoring_node)
builder.add_node("application_tracking", application_tracking_node)
builder.add_node("handle_unknown", career_assistance_node)

# Entry point
builder.add_edge(START, "classify_request")

# Conditional routing
builder.add_conditional_edges(
    "classify_request",
    route_request,
    {
        "job_search": "job_search",
        "skill_gap_analysis": "skill_gap_analysis",
        "resume_tailoring": "resume_tailoring",
        "application_tracking": "application_tracking",
        "handle_unknown": "handle_unknown"
    }
)

# Endpoints
for node in [
    "job_search",
    "skill_gap_analysis",
    "resume_tailoring",
    "application_tracking",
    "handle_unknown"
]:
    builder.add_edge(node, END)


kestrel_graph = builder.compile()
