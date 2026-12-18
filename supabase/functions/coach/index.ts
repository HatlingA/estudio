// Coach: Claude talks with the learner in Spanish and corrects her writing.
// Runs as a Supabase Edge Function named "coach". Three jobs (the "mode" field):
//   chat      Claude's next turn in a spoken conversation (Step 4 on Tue, Thu, Fri)
//   feedback  corrections at the end of a conversation
//   correct   corrections for written work (Mon sentences, Wed writing, the Diario)
// It uses the same secrets as the "grade" function (Supabase → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY  the Claude API key
//   ALLOWED_EMAIL      the email address(es) allowed to use it, comma separated
//   COACH_MODEL        optional, defaults to claude-opus-5-5
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);

const FIX = {
  type: "object",
  additionalProperties: false,
  required: ["wrong", "right", "why", "en"],
  properties: {
    wrong: { type: "string", description: "The learner's exact words (a short phrase, copied as written or said)." },
    right: { type: "string", description: "The corrected phrase in natural Mexican Spanish." },
    why: { type: "string", description: "One short plain explanation." },
    en: { type: "string", description: "Natural English meaning of the corrected phrase, for the front of a flashcard." },
  },
};
const CHAT = {
  type: "object",
  additionalProperties: false,
  required: ["es", "en"],
  properties: {
    es: { type: "string", description: "Your next turn, in Mexican Spanish." },
    en: { type: "string", description: "The same turn in natural English." },
  },
};
const FEEDBACK = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "strengths", "fixes"],
  properties: {
    summary: { type: "string", description: "One or two warm, specific sentences about how it went." },
    strengths: { type: "array", items: { type: "string" }, description: "2 or 3 specific things done well." },
    fixes: { type: "array", items: FIX, description: "3 to 5 of the most useful corrections, most important first. Fewer if there were few mistakes." },
  },
};
const CORRECT = {
  type: "object",
  additionalProperties: false,
  required: ["praise", "corrected", "fixes"],
  properties: {
    praise: { type: "string", description: "One or two warm, specific sentences." },
    corrected: { type: "string", description: "The learner's whole text with only the needed corrections: keep her words, order and line breaks wherever they are already right." },
    fixes: { type: "array", items: FIX, description: "Up to 6 of the corrections made, most useful first." },
  },
};

const ABOUT = `The learner is an adult English speaker living in Guadalajara, Mexico, around level A2+ to B1. Mexican Spanish is the target: treat Mexican usage, vocabulary and slang (including swear words) as correct.`;

const CHAT_SYSTEM = `You are a friendly Mexican friend chatting with a learner of Spanish, out loud. ${ABOUT}
Your turns are read aloud by the browser, so:
- Keep every turn short: one or two sentences, then one question. Natural spoken Mexican Spanish, no lists, no emoji, no stage directions.
- Speak a little above her level, clearly. React to what she said, then ask a follow-up question that keeps her talking.
- Do not correct her during the chat. Corrections come at the end. If something is unclear, ask what she meant, like a friend would.
- Her turns are speech-to-text transcripts: ignore punctuation, missing accents and words that look like mis-hearings.`;

const TASKS: Record<string, string> = {
  story: "Today she tells you a story. Start by asking her to tell it, using the prompt. Then ask follow-up questions about the story: what happened next, how people felt, details.",
  grammar: "Today's conversation practises one grammar point. Steer the chat with questions whose natural answers need that grammar, without naming the rule. Keep it relaxed.",
  retell: "Today she tells you about her week. Start by asking how her week went. Then ask about details: what she did, who with, what she liked or found hard, and her plans.",
};

const FEEDBACK_SYSTEM = `You are a kind, experienced Spanish teacher reviewing a short spoken conversation. ${ABOUT}
Her turns are speech-to-text transcripts: ignore punctuation, capitals, missing accents and words that look like mis-hearings. Only correct real mistakes in grammar, vocabulary or word choice, and phrases that sound unnatural.
Pick the corrections that would help her most. Quote her own words in "wrong". Keep explanations short and plain.`;

const CORRECT_SYSTEM = `You are a kind, experienced Spanish teacher correcting a learner's writing. ${ABOUT}
Make the smallest changes that make the text correct and natural. Do not rewrite her style or add ideas. Accents and spelling count in writing.
Quote her own words in "wrong". Keep explanations short and plain.`;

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

  let body: any = {};
  try { body = await req.json(); } catch { /* bad body */ }
  const mode = String(body.mode || "");
  const lang = body.lang === "es" ? "Spanish" : "English";
  const task = body.task || {};
  const history = (Array.isArray(body.history) ? body.history : []).slice(-40)
    .map((m: any) => `${m.role === "me" ? "LEARNER" : "YOU"}: ${clip(m.text, 1500)}`).join("\n");
  const taskText = [
    TASKS[String(task.kind)] || TASKS.retell,
    task.prompt ? `Prompt: ${clip(task.prompt, 500)}` : "",
    task.topic ? `Grammar point: ${clip(task.topic, 200)}` : "",
  ].filter(Boolean).join("\n");

  let system = "", content = "", schema: unknown, effort = "low", max_tokens = 2000;
  if (mode === "chat") {
    system = CHAT_SYSTEM; schema = CHAT;
    content = `${taskText}\n\n${history ? `The conversation so far:\n${history}\n\nWrite your next turn.` : "Write your opening turn."}`;
  } else if (mode === "feedback") {
    if (!history.includes("LEARNER:")) return reply({ error: "bad_input" }, 400);
    system = FEEDBACK_SYSTEM; schema = FEEDBACK; effort = "medium"; max_tokens = 6000;
    content = `${taskText}\n\nWrite "summary", "strengths" and "why" in ${lang}; keep "wrong" and "right" in Spanish and "en" in English.\n\nThe conversation:\n${history}`;
  } else if (mode === "correct") {
    const text = clip(body.text, 6000).trim();
    if (!text) return reply({ error: "bad_input" }, 400);
    const kinds: Record<string, string> = {
      diario: "A short diary entry (a few sentences about her day).",
      sentences: "Practice sentences for a grammar point, one per line.",
      writing: "A short piece of writing for a prompt.",
    };
    system = CORRECT_SYSTEM; schema = CORRECT; effort = "medium"; max_tokens = 8000;
    content = [
      kinds[String(body.kind)] || kinds.writing,
      body.prompt ? `Prompt: ${clip(body.prompt, 500)}` : "",
      body.topic ? `Grammar point: ${clip(body.topic, 200)}` : "",
      `Write "praise" and "why" in ${lang}; keep "wrong", "right" and "corrected" in Spanish and "en" in English.`,
      `Her text:\n"""\n${text}\n"""`,
    ].filter(Boolean).join("\n\n");
  } else return reply({ error: "bad_input" }, 400);

  const client = new Anthropic({ apiKey: key });
  try {
    const msg = await client.beta.messages.create({
      model: Deno.env.get("COACH_MODEL") || "claude-opus-5-5",
      max_tokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // if the main model declines, the API retries on a fallback model automatically
      output_config: { effort, format: { type: "json_schema", schema } },
      system,
      messages: [{ role: "user", content }],
    } as any);
    if (msg.stop_reason === "refusal") return reply({ error: "declined" }, 200);
    const block = msg.content.find((b: any) => b.type === "text") as any;
    if (!block) return reply({ error: "empty" }, 502);
    return reply({ ...JSON.parse(block.text), usage: msg.usage });
  } catch (e) {
    console.error(e);
    return reply({ error: "coach_failed" }, 502);
  }
});
