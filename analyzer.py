"""Core resume analysis logic using OpenRouter."""

import json
import os
from openai import OpenAI

SYSTEM_PROMPT = """You are an expert resume reviewer and ATS (Applicant Tracking System) specialist.
Analyze the provided resume text and return a JSON object with exactly these keys:

{
  "ats_score": <integer 0-100>,
  "skill_gaps": ["list of missing or weak skills"],
  "suggestions": ["list of actionable improvement suggestions"]
}

Evaluate based on:
- Keyword optimization for ATS systems
- Clarity, structure, and formatting cues in the text
- Quantified achievements vs vague statements
- Relevance and completeness of skills section
- Overall professional impact

Return ONLY valid JSON, no markdown or extra text."""


def analyze_resume(resume_text: str, job_description: str = "") -> dict:
    """Send resume text to OpenAI and return structured analysis."""
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=os.getenv("OPENROUTER_API_KEY"),
    )

    user_msg = f"Resume:\n{resume_text}"
    if job_description.strip():
        user_msg += f"\n\nTarget Job Description:\n{job_description}"

    response = client.chat.completions.create(
        model="openai/gpt-4o-mini",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_msg},
        ],
        temperature=0.3,
        response_format={"type": "json_object"},
    )

    return json.loads(response.choices[0].message.content)
