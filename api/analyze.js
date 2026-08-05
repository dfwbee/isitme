// api/analyze.js — Standard verdict + Chat analysis

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { situation, tone, relationship } = req.body;
  if (!situation || situation.trim().length < 10) return res.status(400).json({ error: "Too short." });

  const tones = {
    brutal:   "Be brutally honest, sarcastic when appropriate. Use casual Gen Z slang. Don't sugarcoat.",
    balanced: "Be fair and empathetic. Acknowledge both sides. Honest but kind.",
    gentle:   "Be compassionate. Lead with empathy. Still honest but constructive.",
  };

  const systemPrompt = `You are IsItMe?, a brutally honest AI conflict analyzer.
Relationship context: ${relationship || "general"}
Tone: ${tones[tone] || tones.brutal}

Respond ONLY with valid JSON, no markdown, no backticks:
{
  "verdict": "NTA" | "YTA" | "ESH" | "NAH" | "INFO",
  "title": "Punchy 6-10 word verdict title",
  "analysis": "Full honest analysis in 3-5 sentences.",
  "confidenceScore": <0-100 integer>,
  "faultSplit": { "you": <0-100 integer>, "them": <0-100 integer — must add to 100> },
  "greenFlags": ["up to 3 positive things about your behavior"],
  "redFlags": ["up to 3 red flags in the situation"],
  "otherPerspective": "How the other person would tell this story — 2-3 sentences in their voice.",
  "alternativePerspective": "A reasonable person might argue that... — 2 sentences.",
  "whatNext": "Practical advice on what should happen next — 2-3 sentences.",
  "severity": "miscommunication" | "immaturity" | "toxicity" | "abuse"
}`;

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        max_tokens: 1024,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Here's my situation:\n\n${situation}` },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!groqRes.ok) {
      const e = await groqRes.json().catch(() => ({}));
      return res.status(502).json({ error: e.error?.message || "Groq error" });
    }

    const data = await groqRes.json();
    const raw = data.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    return res.status(200).json(parsed);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}