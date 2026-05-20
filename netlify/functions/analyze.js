const SYSTEM_PROMPT = `You are an expert resume reviewer and ATS (Applicant Tracking System) specialist.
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

Return ONLY valid JSON, no markdown or extra text.`;

exports.handler = async function handler(event) {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Method not allowed." });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return jsonResponse(500, { error: "OPENROUTER_API_KEY is not configured." });
  }

  try {
    const { resumeText = "", jobDescription = "" } = JSON.parse(event.body || "{}");

    if (!resumeText.trim()) {
      return jsonResponse(400, { error: "Resume text is required." });
    }

    let userMessage = `Resume:\n${resumeText}`;
    if (jobDescription.trim()) {
      userMessage += `\n\nTarget Job Description:\n${jobDescription}`;
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMessage },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return jsonResponse(502, {
        error: "OpenRouter request failed.",
        details: errorText,
      });
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;

    if (!content) {
      return jsonResponse(502, { error: "OpenRouter returned an empty response." });
    }

    return jsonResponse(200, JSON.parse(content));
  } catch (error) {
    return jsonResponse(500, {
      error: "Failed to analyze the resume.",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  };
}
