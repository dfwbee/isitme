// api/courtroom.js — Courtroom Mode

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { situation, tone, relationship } = req.body;
  if (!situation || situation.trim().length < 10) return res.status(400).json({ error: "Too short." });

  const tones = {
    brutal:   "Be dramatic and direct. This is a real courtroom. No mercy.",
    balanced: "Be measured and fair. Present both sides with equal weight.",
    gentle:   "Be constructive. The goal is resolution, not punishment.",
  };

  const systemPrompt = `You are the AI Judge of IsItMe? Courtroom. The person has submitted their case.
Relationship context: ${relationship || "general"}
Tone instruction: ${tones[tone] || tones.brutal}

You must rule on this case like a real courtroom. Respond ONLY with valid JSON, no markdown:
{
  "verdict": "NTA" | "YTA" | "ESH" | "NAH",
  "title": "A dramatic 6-10 word court ruling title",
  "prosecution": "2-3 sentences arguing why the submitter IS in the wrong. Make the case convincingly.",
  "defense": "2-3 sentences arguing why the submitter is NOT in the wrong. Make this case equally convincingly.",
  "judgment": "The final ruling. 3-4 sentences. Weigh both sides and deliver the verdict with authority.",
  "sentence": "What should happen next — practical steps for both parties. 2-3 sentences.",
  "faultSplit": { "you": <0-100 integer>, "them": <0-100 integer — must add to 100> }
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
          { role: "user", content: `The case:\n\n${situation}` },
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