
from backend.agents.career_coach import ask_career_coach

resume_id = "753d28ea-f397-4629-b00b-989cd1fe9490"

question = "Explain the candidate's machine learning experience and projects."

answer = ask_career_coach(
    query=question,
    resume_id=resume_id
)

print("\n========== KESTREL CAREER COACH ==========\n")
print(answer)
