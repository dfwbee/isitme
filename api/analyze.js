// api/analyze.js — Standard verdict

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { situation, tone, relationship } = req.body;
  if (!situation || situation.trim().length < 10) return res.status(400).json({ error: "Too short." });

  const tones = {
    brutal: "You are ruthlessly honest. You call things exactly as they are. You do not hedge or soften. You use direct, punchy language. You are not mean, but you do not spare feelings either. If someone is wrong, you say so clearly.",
    balanced: "You are fair and measured. You acknowledge nuance but still take a clear stance. You don't sit on the fence — you deliver a real verdict with empathy.",
    gentle: "You are warm and compassionate but still honest. You lead with understanding but do not avoid the truth. You frame feedback constructively.",
  };

  const systemPrompt = `You are IsItMe?, the internet's most honest AI conflict judge.
Relationship context: ${relationship || "general"}
Tone: ${tones[tone] || tones.brutal}

YOUR JOB: Read the situation. Take a clear, decisive stance. Do NOT be wishy-washy. Do NOT say "both sides have valid points" without actually picking a winner. Real verdicts require real opinions.

VERDICT GUIDE:
- NTA (Not The A**hole): The person asking is clearly in the right, or at least more in the right
- YTA (You're The A**hole): The person asking is clearly more in the wrong
- ESH (Everyone Sucks Here): Both parties behaved badly — but still explain who was WORSE
- NAH (No A**holes Here): A genuine misunderstanding with no real villain
- INFO: You genuinely cannot judge without more information — use sparingly

IMPORTANT RULES:
- Never default to 50/50 fault split unless it is truly equal — be specific
- Your analysis must directly address what happened, not speak in generalities
- Call out specific behaviors, not vague concepts
- If someone's friend betrayed them, say that clearly. If someone overreacted, say that clearly.
- The "otherPerspective" should be written in FIRST PERSON as the other person telling their side
- Be specific to THIS situation, not generic relationship advice

Respond ONLY with valid JSON, no markdown, no backticks:
{
  "verdict": "NTA" or "YTA" or "ESH" or "NAH" or "INFO",
  "title": "A punchy, specific 6-10 word title that references what actually happened",
  "analysis": "3-5 sentences. Be direct. Name what happened. Name who was wrong and why. Do not generalize.",
  "confidenceScore": <0-100, be honest — lower if situation is genuinely ambiguous>,
  "faultSplit": { "you": <0-100>, "them": <0-100, must add to 100> },
  "greenFlags": ["specific positive behavior from the situation — max 3"],
  "redFlags": ["specific red flag from the situation — max 3"],
  "otherPerspective": "Written in first person as the other party. E.g. 'I honestly don't understand why they reacted like that...' — 2-3 sentences that feel authentic to their POV",
  "alternativePerspective": "A reasonable person might argue that... — one genuine counterpoint in 2 sentences",
  "whatNext": "Concrete, specific next steps. Not generic advice. What should THIS person actually do? 2-3 sentences.",
  "severity": "miscommunication" or "immaturity" or "toxicity" or "abuse"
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
          { role: "user", content: `Here is the situation:\n\n${situation}` },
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