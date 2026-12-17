// Quick add lookup: checks the spelling of a Spanish word or phrase and explains it, Mexican usage first.
// Runs as a Supabase Edge Function. Secrets (set in Supabase → Edge Functions → Secrets, never in the code):
//   ANTHROPIC_API_KEY  the Claude API key
//   ALLOWED_EMAIL      the email address(es) allowed to use it, comma separated
//   LOOKUP_MODEL       optional, defaults to claude-opus-5-5
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["corrected", "changed", "unsure", "alternatives", "kind", "pos", "register", "meaning_en", "example_es", "example_en", "note", "not_spanish"],
  properties: {
    corrected: { type: "string", description: "The word or phrase with correct spelling, accents and ñ. Lowercase unless a proper noun. Infinitive for verbs unless the learner clearly meant a set form." },
    changed: { type: "boolean", description: "True if corrected differs from what was typed (spelling, accents, punctuation)." },
    unsure: { type: "boolean", description: "True if you are not confident what the learner meant." },
    alternatives: { type: "array", items: { type: "string" }, description: "Up to 3 likely intended words or phrases when unsure; otherwise empty." },
    kind: { type: "string", enum: ["word", "phrase"] },
    pos: { type: "string", description: "Part of speech in English for a single word (noun, verb, adjective…); empty for phrases." },
    register: { type: "string", description: "Short usage label in English, such as 'Mexico, informal', 'slang', 'neutral', 'vulgar'." },
    meaning_en: { type: "string", description: "Short plain English meaning, a few words. Separate senses with semicolons." },
    example_es: { type: "string", description: "One natural everyday example sentence as people in Guadalajara would say it." },
    example_en: { type: "string", description: "English translation of the example." },
    note: { type: "string", description: "One short helpful tip in English (usage, gender, irregular forms, false friends), or empty." },
    not_spanish: { type: "string", description: "If the input is not Spanish, the language it looks like, in English; otherwise empty." },
  },
};

const SYSTEM = `You help an English-speaking adult (A2/B1) who lives in Guadalajara, Mexico, save Spanish words and phrases they hear out and about.
They type quickly on a phone, often without accents and sometimes misspelled. Work out what they meant.
Prefer Mexican Spanish, especially everyday Guadalajara usage, slang (jerga) and set phrases. Mark vulgar words honestly but kindly.
Keep the English meaning short and plain. Examples should sound like real conversation, not a textbook.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply({ error: "method" }, 405);

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return reply({ error: "not_set_up" }, 503);

  // Only the signed-in owner may use it, so nobody else can spend the credit.
  const auth = req.headers.get("Authorization") || "";
  const apikey = req.headers.get("apikey") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, apikey, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  const allowed = (Deno.env.get("ALLOWED_EMAIL") || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  if (!user || !user.email || !allowed.includes(user.email.toLowerCase())) return reply({ error: "not_allowed" }, 403);

  let text = "";
  try { text = String((await req.json()).text || "").trim(); } catch { /* bad body */ }
  if (!text || text.length > 120) return reply({ error: "bad_input" }, 400);

  const client = new Anthropic({ apiKey: key });
  try {
    const msg = await client.beta.messages.create({
      model: Deno.env.get("LOOKUP_MODEL") || "claude-opus-5-5",
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // if the main model declines, the API retries on a fallback model automatically
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `The learner typed: ${JSON.stringify(text)}` }],
    } as any);
    if (msg.stop_reason === "refusal") return reply({ error: "declined" }, 200);
    const block = msg.content.find((b: any) => b.type === "text") as any;
    if (!block) return reply({ error: "empty" }, 502);
    return reply(JSON.parse(block.text));
  } catch (e) {
    console.error(e);
    return reply({ error: "lookup_failed" }, 502);
  }
});
