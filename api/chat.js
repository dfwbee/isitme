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

First, read and understand the full conversation in the image.
Then analyze who is more in the wrong based on what was said.

Respond ONLY with valid JSON, no markdown, no backticks:
{
  "verdict": "NTA" | "YTA" | "ESH" | "NAH" | "INFO",
  "title": "Punchy 6-10 word verdict title about the chat",
  "analysis": "Full honest analysis of the conversation in 3-5 sentences.",
  "confidenceScore": <0-100 integer>,
  "faultSplit": { "you": <0-100 integer>, "them": <0-100 integer — must add to 100> },
  "greenFlags": ["up to 3 positive things observed in the conversation"],
  "redFlags": ["up to 3 red flags spotted in the conversation"],
  "otherPerspective": "How the other person would describe this conversation — 2-3 sentences in their voice.",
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
        model: "qwen/qwen3.6-27b",
        max_tokens: 1024,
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
        // response_format not supported by qwen vision model
      }),
    });

    if (!groqRes.ok) {
      const e = await groqRes.json().catch(() => ({}));
      return res.status(502).json({ error: e.error?.message || "Groq vision error" });
    }

    const data = await groqRes.json();
    let raw = data.choices?.[0]?.message?.content || "{}";
    // Strip <think>...</think> blocks that qwen adds
    raw = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    // Strip markdown code fences
    raw = raw.replace(/```json|```/g, "").trim();
    // Extract JSON object if there is surrounding text
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in response");
    const parsed = JSON.parse(jsonMatch[0]);
    return res.status(200).json(parsed);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "Unknown error", stack: err.stack });
  }
}