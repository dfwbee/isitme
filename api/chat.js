// api/chat.js — Chat screenshot analyzer using Groq vision

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { imageBase64, mimeType, tone, relationship } = req.body;
  if (!imageBase64) return res.status(400).json({ error: "No image provided." });

  const tones = {
    brutal:   "Be brutally honest, sarcastic when appropriate. Use casual Gen Z slang. Don't sugarcoat.",
    balanced: "Be fair and empathetic. Acknowledge both sides. Honest but kind.",
    gentle:   "Be compassionate. Lead with empathy. Still honest but constructive.",
  };

  const systemPrompt = `You are IsItMe?, a brutally honest AI conflict analyzer.
The user has uploaded a screenshot of a conversation.
Relationship context: ${relationship || "general"}
Tone: ${tones[tone] || tones.brutal}

Read the full conversation in the image and analyze who is more in the wrong.

IMPORTANT: Respond with ONLY a raw JSON object. No thinking, no explanation, no markdown, no code fences. Start your response with { and end with }.

{
  "verdict": "NTA" or "YTA" or "ESH" or "NAH" or "INFO",
  "title": "Punchy 6-10 word verdict title",
  "analysis": "Full honest analysis in 3-5 sentences.",
  "confidenceScore": 80,
  "faultSplit": { "you": 40, "them": 60 },
  "greenFlags": ["positive thing 1", "positive thing 2"],
  "redFlags": ["red flag 1", "red flag 2"],
  "otherPerspective": "How the other person would tell this story.",
  "alternativePerspective": "A reasonable person might argue that...",
  "whatNext": "Practical advice on what should happen next.",
  "severity": "miscommunication"
}`;

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "qwen/qwen3.6-27b",
        max_tokens: 1500,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType || "image/jpeg"};base64,${imageBase64}`,
                },
              },
              {
                type: "text",
                text: systemPrompt,
              },
            ],
          },
        ],
      }),
    });

    if (!groqRes.ok) {
      const e = await groqRes.json().catch(() => ({}));
      return res.status(502).json({ error: e.error?.message || "Groq error" });
    }

    const data = await groqRes.json();
    let raw = data.choices?.[0]?.message?.content || "{}";

    // Strip <think>...</think> blocks (qwen reasoning output)
    raw = raw.replace(/<think>[\s\S]*?<\/think>/gi, "");

    // Strip markdown code fences
    raw = raw.replace(/```json|```/g, "");

    // Extract first JSON object found
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) {
      return res.status(500).json({ error: "No JSON in response", raw });
    }

    const parsed = JSON.parse(match[0]);
    return res.status(200).json(parsed);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "Unknown error" });
  }
}