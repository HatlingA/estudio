// Level test grading: Claude rates the writing and speaking parts on the CEFR scale (A1–C2)
// and gives short, kind feedback. Runs as a Supabase Edge Function named "grade".
// It uses the same secrets as the "lookup" function (Supabase → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY  the Claude API key
//   ALLOWED_EMAIL      the email address(es) allowed to use it, comma separated
//   GRADE_MODEL        optional, defaults to claude-opus-5-5
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const LEVELS = ["Pre-A1", "A1", "A1+", "A2", "A2+", "B1", "B1+", "B2", "B2+", "C1", "C1+", "C2"];
const POINTS = (what: string) => ({ type: "integer", description: `0 to 25 points for ${what}.` });
const SKILL = {
  type: "object",
  additionalProperties: false,
  required: ["level", "scores", "summary", "strengths", "fixes", "practice"],
  properties: {
    level: { type: "string", enum: LEVELS, description: "CEFR level this sample shows." },
    scores: {
      type: "object",
      additionalProperties: false,
      required: ["range", "accuracy", "flow", "task"],
      properties: {
        range: POINTS("range: variety and level of vocabulary and structures"),
        accuracy: POINTS("accuracy: how correct the grammar and word choice are"),
        flow: POINTS("flow: how well ideas are organised and linked (for speaking, also pace and length)"),
        task: POINTS("task: how fully the prompt is answered, with enough detail"),
      },
    },
    summary: { type: "string", description: "Two sentences: what the level means for this learner, in plain words." },
    strengths: { type: "array", items: { type: "string" }, description: "2 or 3 specific things done well." },
    fixes: {
      type: "array",
      description: "Up to 6 of the most useful corrections, most important first.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["wrong", "right", "why"],
        properties: {
          wrong: { type: "string", description: "The learner's exact words (a short phrase)." },
          right: { type: "string", description: "A natural Mexican Spanish version." },
          why: { type: "string", description: "One short plain explanation." },
        },
      },
    },
    practice: { type: "array", items: { type: "string" }, description: "2 or 3 concrete things to practice next." },
  },
};
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["writing", "speaking", "summary"],
  properties: {
    writing: SKILL,
    speaking: SKILL,
    summary: { type: "string", description: "One encouraging sentence about the learner overall." },
  },
};

const SYSTEM = `You are an experienced DELE examiner placing an adult learner of Spanish on the CEFR scale.
The learner is an English speaker living in Guadalajara, Mexico. Mexican Spanish is the target: treat Mexican usage, vocabulary and slang as correct.

Rate each skill on the level the sample actually demonstrates, using the CEFR descriptors:
- Range: vocabulary and structures (tenses, subjunctive, connectors) used, not just accuracy.
- Accuracy: errors, and whether they block understanding.
- Coherence: how ideas are organised and linked.
- Task: whether all parts of the prompt are covered, with enough length to show the level.
Be calibrated and honest: a short or very simple answer cannot show a high level, even if error-free. Do not inflate.
Use "+" levels when the sample is clearly above a level but not yet at the next one.

Also give each skill four scores of 0 to 25 (range, accuracy, flow, task). They add up to a score out of 100 that the learner uses to see small improvements between tests, so be consistent and use the whole scale, not round numbers. The scale is fixed and runs from beginner to C2; it is not a mark for effort or for how good the sample is for the level. The four scores must add up to a total inside the band of the level you give:
Pre-A1 0-19, A1 20-29, A1+ 30-39, A2 40-49, A2+ 50-59, B1 60-69, B1+ 70-79, B2 80-86, B2+ 87-92, C1 93-95, C1+ 96-97, C2 98-100.
Place the total low in the band when the sample only just reaches the level, and high when it is close to the next one. Let the four scores differ when the sample is uneven.

Speaking answers are transcripts from the browser's speech-to-text. Ignore punctuation, capitals, missing accents and words that look like mis-hearings. For speaking, also weigh fluency: length, words per minute (from the seconds given) and how well ideas connect. If an answer was typed instead of spoken, grade it as speaking but do not reward written polish.

Feedback: kind, specific and short. Quote the learner's own words in "wrong". Pick the fixes that would help most, not every small slip.`;

const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);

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
  const w = body.writing || {}, sp = Array.isArray(body.speaking) ? body.speaking.slice(0, 5) : [];
  if (!String(w.text || "").trim() && !sp.some((s: any) => String(s.transcript || "").trim())) return reply({ error: "bad_input" }, 400);
  const lang = body.lang === "es" ? "Spanish" : "English";

  // Scores for a test that was graded before scores existed: the level it got then stays as it is.
  const keep = body.keep || {};
  const kept = [["writing", keep.writing], ["speaking", keep.speaking]].filter(([, l]) => LEVELS.includes(l as string));
  const keepNote = kept.length ? `\n\nThis test was graded before. Keep these levels exactly and score inside their bands: ${kept.map(([s, l]) => `${s} ${l}`).join(", ")}.` : "";

  const sample = [
    "WRITING",
    `Prompt: ${clip(w.prompt, 600)}`,
    `Time spent: about ${Number(w.minutes) || 0} minutes`,
    `Learner's text:\n"""\n${clip(w.text, 6000)}\n"""`,
    "",
    "SPEAKING",
    ...sp.map((s: any, i: number) => {
      const words = String(s.transcript || "").trim().split(/\s+/).filter(Boolean).length, secs = Number(s.seconds) || 0;
      return `Question ${i + 1}: ${clip(s.prompt, 400)}\n${s.typed ? "(typed, not spoken)" : `(spoken for ${secs} seconds, ${words} words${secs ? `, about ${Math.round(words / secs * 60)} words per minute` : ""})`}\nTranscript:\n"""\n${clip(s.transcript, 4000)}\n"""`;
    }),
  ].join("\n");

  const client = new Anthropic({ apiKey: key });
  try {
    const msg = await client.beta.messages.create({
      model: Deno.env.get("GRADE_MODEL") || "claude-opus-5-5",
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // if the main model declines, the API retries on a fallback model automatically
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `Grade this level test. Write all feedback text (summary, strengths, why, practice) in ${lang}; keep "wrong" and "right" in Spanish.${keepNote}\n\n${sample}` }],
    } as any);
    if (msg.stop_reason === "refusal") return reply({ error: "declined" }, 200);
    const block = msg.content.find((b: any) => b.type === "text") as any;
    if (!block) return reply({ error: "empty" }, 502);
    return reply(JSON.parse(block.text));
  } catch (e) {
    console.error(e);
    return reply({ error: "grade_failed" }, 502);
  }
});
