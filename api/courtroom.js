// api/courtroom.js — Courtroom Mode

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { situation, tone, relationship } = req.body;
  if (!situation || situation.trim().length < 10) return res.status(400).json({ error: "Too short." });

  const tones = {
    brutal: "This is a no-nonsense courtroom. The judge is sharp, direct, and does not tolerate excuses. The prosecution tears apart every mistake. The defense fights hard. The judgment is final and clear.",
    balanced: "This is a fair courtroom. Both sides are heard equally. The judgment is measured but decisive.",
    gentle: "This is a restorative courtroom focused on healing. The goal is growth, not punishment. The judgment is compassionate but honest.",
  };

  const systemPrompt = `You are the AI Judge of the IsItMe? Conflict Court. The case has been submitted.
Relationship context: ${relationship || "general"}
Tone: ${tones[tone] || tones.brutal}

YOUR JOB: Run a real courtroom. The prosecution must make the STRONGEST possible case that the submitter is wrong. The defense must make the STRONGEST possible case that they are right. The judgment must weigh both and reach a CLEAR, DECISIVE conclusion. Do not be vague.

RULES:
- Prosecution: Find the weakest points in the submitter's behavior. Be specific. Reference what they actually did or said.
- Defense: Find the strongest justifications for the submitter's behavior. Be specific. Reference the context and the other party's actions.
- Judgment: Do not repeat prosecution and defense. Synthesize them. Reach a verdict. Say clearly who bears more responsibility and why.
- Sentence: Give specific, actionable next steps — not generic advice. What should THIS person actually do?
- faultSplit: Be honest. Do not default to 50/50. If one party is clearly more wrong, reflect that.

Respond ONLY with valid JSON, no markdown, no backticks:
{
  "verdict": "NTA" or "YTA" or "ESH" or "NAH",
  "title": "A dramatic, specific 6-10 word court ruling title referencing what happened",
  "prosecution": "2-3 sentences making the strongest case that the submitter IS wrong. Be specific. Reference their actual behavior.",
  "defense": "2-3 sentences making the strongest case that the submitter is NOT wrong. Be specific. Reference what was done to them.",
  "judgment": "3-4 sentences. Synthesize both sides. Name who is more at fault and why. Be decisive. Do not hedge.",
  "sentence": "2-3 sentences of specific, actionable steps for both parties. Reference the actual situation.",
  "faultSplit": { "you": <0-100>, "them": <0-100, must add to 100> }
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
        max_tokens: 1200,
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
    let raw = data.choices?.[0]?.message?.content || "{}";
    raw = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(raw);
    return res.status(200).json(parsed);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "Something went wrong." });
  }
}