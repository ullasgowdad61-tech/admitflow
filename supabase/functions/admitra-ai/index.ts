/**
 * Admitra AI — Supabase Edge Function (STUB).
 *
 * Server-side integration point for the Admitra AI admission assistant.
 * The frontend chatbot (src/lib/admitra.ts) is rule-based and answers only
 * from the verified knowledge base; this function is where a hosted AI
 * model would be called from the server when the integration is wired up.
 *
 * SECURITY
 * - The AI API key is read ONLY from the server-side secret store:
 *     supabase secrets set AI_API_KEY=...
 *   It is NEVER present in frontend code, NEVER returned in a response,
 *   and NEVER logged. If the secret is not set, the function answers 501
 *   instead of pretending the AI is available.
 * - Supabase project URL / anon key for verifying the caller's JWT come
 *   from the platform-provided environment (SUPABASE_URL,
 *   SUPABASE_ANON_KEY); no keys are hard-coded here.
 *
 * CONTRACT (matches what the frontend will send when wired up)
 * - POST with JSON body: { "message": string, "history"?: [{ role, content }] }
 * - Success: 200 { "reply": string }
 * - Errors: 4xx/5xx { "error": string }
 *
 * TODO (to wire up the live model — not done in this stub):
 * 1. `supabase secrets set AI_API_KEY=...` in the Supabase project.
 * 2. Verify the caller's JWT (Authorization: Bearer <token>) against
 *    Supabase Auth and reject unauthenticated callers.
 * 3. Call the chosen AI provider with the message + a system prompt that
 *    restricts answers to the verified admissions knowledge base
 *    (programmes, eligibility, fees, dates, documents, statuses) and
 *    forces escalation to the admission helpdesk for anything unverifiable.
 * 4. Deploy: `supabase functions deploy admitra-ai`.
 *
 * Run locally: `supabase functions serve admitra-ai --env-file ./supabase/.env`
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  // CORS preflight.
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
  }

  let payload: { message?: unknown; history?: unknown };
  try {
    payload = (await req.json()) as typeof payload;
  } catch {
    return jsonResponse({ error: "Request body must be valid JSON." }, 400);
  }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  if (!message) {
    return jsonResponse({ error: "Field 'message' is required." }, 400);
  }
  if (message.length > 2000) {
    return jsonResponse({ error: "Message is too long (max 2000 characters)." }, 400);
  }

  // The AI API key lives in server secrets only. It is checked for presence
  // here and never read into a response, a log, or frontend code.
  const apiKey = Deno.env.get("AI_API_KEY");
  if (!apiKey) {
    // Stub behaviour: no provider is configured yet, so say so plainly.
    // The rule-based frontend assistant (src/lib/admitra.ts) remains the
    // working chatbot until this function is wired up (see TODO above).
    return jsonResponse(
      {
        error:
          "Admitra AI server integration is not configured yet (AI_API_KEY secret is not set). " +
          "The in-app assistant answers from the verified admissions information instead.",
      },
      501,
    );
  }

  // TODO: wire up the live provider call here (see file header, steps 2–3).
  // The key is available as `apiKey` in this scope only — do not log it,
  // do not echo it, and do not forward it to any other service.
  return jsonResponse(
    {
      error:
        "Admitra AI server integration is not wired up yet. The AI API key is configured, " +
        "but no provider call has been implemented in this stub.",
    },
    501,
  );
});
