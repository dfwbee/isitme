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
    const toneInstructions = {
    brutal: "You are ruthlessly honest. Call things exactly as they are. Be direct and punchy. If someone is wrong in this chat, say so clearly.",
    balanced: "You are fair and measured. Acknowledge nuance but take a clear stance. Deliver a real verdict with empathy.",
    gentle: "You are warm but honest. Lead with understanding but do not avoid the truth.",
  };

  const systemPrompt = `You are IsItMe?, the internet's most honest AI conflict judge.
Relationship context: ${relationship || "general"}
Tone: ${toneInstructions[tone] || toneInstructions.brutal}

YOUR JOB: Read the conversation transcript. Take a clear, decisive stance on who is more in the wrong. Do NOT be vague or sit on the fence. Reference specific messages and behaviors from the actual conversation.

VERDICT GUIDE:
- NTA: The person who submitted is clearly more in the right
- YTA: The person who submitted is clearly more in the wrong
- ESH: Both behaved badly — still say who was worse
- NAH: Genuine misunderstanding with no real villain
- INFO: Genuinely cannot judge — use sparingly

RULES:
- Never default to 50/50 fault split unless truly equal
- Reference specific things said in the conversation
- The otherPerspective must be written in FIRST PERSON as the other party
- Be specific to THIS conversation, not generic relationship advice

Respond ONLY with valid JSON, no markdown, no backticks:
{
  "verdict": "NTA" or "YTA" or "ESH" or "NAH" or "INFO",
  "title": "A punchy specific 6-10 word title referencing what actually happened in the chat",
  "analysis": "3-5 sentences. Be direct. Reference specific messages. Name who was wrong and why.",
  "confidenceScore": <0-100, lower if genuinely ambiguous>,
  "faultSplit": { "you": <0-100>, "them": <0-100, must add to 100> },
  "greenFlags": ["specific positive behavior seen in the chat — max 3"],
  "redFlags": ["specific red flag seen in the chat — max 3"],
  "otherPerspective": "Written in first person as the other party. E.g. I honestly don't understand why... — 2-3 sentences authentic to their POV",
  "alternativePerspective": "A reasonable person might argue that... — one genuine counterpoint in 2 sentences",
  "whatNext": "Concrete specific next steps for this person based on what was said. 2-3 sentences.",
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