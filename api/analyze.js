// api/analyze.js
// Vercel Serverless Function — proxies requests to Groq
// Your GROQ_API_KEY lives in Vercel environment variables, never exposed to users

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { situation, tone } = req.body;

  if (!situation || situation.trim().length < 10) {
    return res.status(400).json({ error: "Situation text is too short." });
  }

  const tones = {
    brutal: "Be brutally honest, sarcastic when appropriate, and don't sugarcoat anything. Use casual Gen Z/internet slang naturally. Call out bad behavior directly.",
    balanced: "Be fair, measured, and empathetic. Acknowledge both sides without taking cheap shots. Be honest but kind.",
    gentle: "Be supportive and compassionate. Lead with empathy. Still be honest, but frame everything gently and constructively.",
  };

  const toneInstruction = tones[tone] || tones.brutal;

  const systemPrompt = `You are IsItMe?, a brutally honest AI conflict analyzer. Your job is to determine if the person who told you about a situation is actually the problem, or not.

Tone instruction: ${toneInstruction}

Respond ONLY with a valid JSON object — no markdown, no backticks, no preamble. Use this exact structure:
{
  "verdict": "NTA" or "YTA" or "ESH" or "NAH" or "INFO",
  "title": "A punchy 6-10 word verdict title",
  "analysis": "Your full honest analysis in 3-5 sentences.",
  "dramaScore": 50,
  "breakdown": {
    "whoStartedIt": "One punchy sentence",
    "redFlag": "The biggest red flag in the situation",
    "advice": "One direct piece of actionable advice"
  }
}`;

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 1024,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Here's my situation:\n\n${situation}` },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!groqRes.ok) {
      const errData = await groqRes.json().catch(() => ({}));
      return res.status(502).json({ error: errData.error?.message || "Groq API error" });
    }

    const data = await groqRes.json();
    const raw = data.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());

    return res.status(200).json(parsed);

  } catch (err) {
    console.error("analyze error:", err);
    return res.status(500).json({ error: "Something went wrong. Try again." });
  }
}