// Supabase Edge Function: identify-card
// Proxies Gemini Vision so the API key stays server-side (set as the
// GEMINI_API_KEY function secret) instead of being bundled into the app.
//
// Deploy:  supabase functions deploy identify-card
// Secret:  supabase secrets set GEMINI_API_KEY=<your key>
//
// Request  (POST JSON): { "image": "<base64 jpeg>" }
// Response (JSON):      { "card": "Charizard ex" }  |  { "card": null }

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const PROMPT = `You are a Pokemon card identifier. Look at this photo of a Pokemon card and identify:
1. The Pokemon name (e.g. "Charizard", "Pikachu VMAX")
2. If visible, the set name

Reply with ONLY the Pokemon card name, nothing else. For example: "Charizard ex" or "Pikachu VMAX".
If you cannot identify a Pokemon card in the image, reply with "UNKNOWN".`;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS });
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return json({ error: "GEMINI_API_KEY not configured" }, 503);
  }

  let image: unknown;
  try {
    ({ image } = await req.json());
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }
  if (typeof image !== "string" || image.length === 0) {
    return json({ error: "image (base64) is required" }, 400);
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inline_data: { mime_type: "image/jpeg", data: image } },
              { text: PROMPT },
            ],
          },
        ],
        generationConfig: { temperature: 0.1 },
      }),
    }
  );

  if (!res.ok) {
    const detail = await res.text();
    return json({ error: `Vision API error (${res.status})`, detail }, 502);
  }

  const data = await res.json();
  const text: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
  const card = text === "UNKNOWN" || text.length === 0 ? null : text;
  return json({ card });
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "content-type": "application/json" },
  });
}
