
from backend.agents.skill_gap_analyzer import analyze_skill_gap

result = analyze_skill_gap(
    resume_id="753d28ea-f397-4629-b00b-989cd1fe9490",
    job_id="ai_engineer_intern_001"
)

print("\n========== KESTREL SKILL GAP ANALYSIS ==========\n")
print(result)
