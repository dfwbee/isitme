// api/chat.js — Chat screenshot analyzer
// Step 1: Extract conversation text from image using vision model
// Step 2: Analyze the text using reliable text model

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { imageBase64, mimeType, tone, relationship } = req.body;
  if (!imageBase64) return res.status(400).json({ error: "No image provided." });

  const tones = {
    brutal:   "Be brutally honest, sarcastic when appropriate. Use casual Gen Z slang. Don't sugarcoat.",
    balanced: "Be fair and empathetic. Acknowledge both sides. Honest but kind.",
    gentle:   "Be compassionate. Lead with empathy. Still honest but constructive.",
  };

  try {
    // ── STEP 1: Extract text from image ──────────────────────────
    const extractRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "qwen/qwen3.6-27b",
        max_tokens: 1000,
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
                text: "Transcribe every message in this chat screenshot exactly as written. Format as: [Name]: [message]. Only output the messages, nothing else.",
              },
            ],
          },
        ],
      }),
    });

    if (!extractRes.ok) {
      const e = await extractRes.json().catch(() => ({}));
      return res.status(502).json({ error: e.error?.message || "Vision extraction failed" });
    }

    const extractData = await extractRes.json();
    let transcript = extractData.choices?.[0]?.message?.content || "";

    // Strip think tags from vision model output
    transcript = transcript.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

    if (!transcript || transcript.length < 10) {
      return res.status(400).json({ error: "Could not read text from the image. Try a clearer screenshot." });
    }

    // ── STEP 2: Analyze the transcript ───────────────────────────
    const systemPrompt = `You are IsItMe?, a brutally honest AI conflict analyzer.
Relationship context: ${relationship || "general"}
Tone: ${tones[tone] || tones.brutal}

Analyze this conversation and determine who is more in the wrong.
Respond ONLY with valid JSON, no markdown, no backticks:
{
  "verdict": "NTA" or "YTA" or "ESH" or "NAH" or "INFO",
  "title": "Punchy 6-10 word verdict title",
  "analysis": "Full honest analysis in 3-5 sentences.",
  "confidenceScore": 80,
  "faultSplit": { "you": 40, "them": 60 },
  "greenFlags": ["positive thing 1", "positive thing 2"],
  "redFlags": ["red flag 1", "red flag 2"],
  "otherPerspective": "How the other person would tell this story in 2-3 sentences.",
  "alternativePerspective": "A reasonable person might argue that... in 2 sentences.",
  "whatNext": "Practical advice on what should happen next in 2-3 sentences.",
  "severity": "miscommunication" or "immaturity" or "toxicity" or "abuse"
}`;

    const analyzeRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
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
          { role: "user", content: `Here is the conversation:\n\n${transcript}` },
        ],
      }),
    });

    if (!analyzeRes.ok) {
      const e = await analyzeRes.json().catch(() => ({}));
      return res.status(502).json({ error: e.error?.message || "Analysis failed" });
    }

    const analyzeData = await analyzeRes.json();
    let raw = analyzeData.choices?.[0]?.message?.content || "{}";
    raw = raw.replace(/<think>[\s\S]*?<\/think>/gi, "");
    raw = raw.replace(/```json|```/g, "").trim();
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return res.status(500).json({ error: "No JSON in analysis", raw: raw.slice(0,300) });
    const parsed = JSON.parse(match[0]);
    return res.status(200).json(parsed);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "Unknown error" });
  }
}