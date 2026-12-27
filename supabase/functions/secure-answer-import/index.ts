import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Sign-in required." }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return json({ error: "Server secrets are not configured." }, 500);

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: "Invalid or expired session." }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: manager, error: managerError } = await admin
    .from("content_managers").select("user_id").eq("user_id", user.id).maybeSingle();
  if (managerError || !manager) return json({ error: "Content manager access required." }, 403);

  let payload: { records?: unknown[] };
  try { payload = await req.json(); } catch { return json({ error: "Invalid JSON body." }, 400); }
  const records = payload.records;
  if (!Array.isArray(records) || records.length < 1 || records.length > 100) {
    return json({ error: "Send between 1 and 100 records per request." }, 400);
  }

  const answerRows: Record<string, unknown>[] = [];
  const solutionRows: Record<string, unknown>[] = [];
  const ids = new Set<string>();
  for (let i = 0; i < records.length; i++) {
    const row = records[i] as Record<string, unknown>;
    if (!row || typeof row.question_id !== "string" || !row.question_id.trim()) {
      return json({ error: `Row ${i + 1}: question_id is required.` }, 400);
    }
    if (ids.has(row.question_id)) return json({ error: `Duplicate question_id in this batch: ${row.question_id}` }, 400);
    ids.add(row.question_id);
    let answer: unknown;
    try { answer = typeof row.correct_answer_json === "string" ? JSON.parse(row.correct_answer_json) : row.correct_answer_json; }
    catch { return json({ error: `Row ${i + 1}: correct_answer_json is invalid JSON.` }, 400); }
    if (answer === null || answer === undefined) return json({ error: `Row ${i + 1}: correct answer is required.` }, 400);
    answerRows.push({ question_id: row.question_id, correct_answer: answer, explanation: typeof row.explanation === "string" ? row.explanation : null, verified_by: user.email ?? user.id, updated_at: new Date().toISOString() });
    if (typeof row.solution_text === "string" && row.solution_text.trim()) {
      solutionRows.push({ question_id: row.question_id, solution_text: row.solution_text.trim(), is_published: false });
    }
  }

  const { data: questions, error: questionError } = await admin.from("questions")
    .select("id,verification_status,is_published").in("id", [...ids]);
  if (questionError) return json({ error: questionError.message }, 500);
  if ((questions ?? []).length !== ids.size) return json({ error: "One or more question IDs do not exist." }, 400);
  const unverified = (questions ?? []).filter(q => q.verification_status !== "verified" || !q.is_published);
  if (unverified.length) return json({ error: "Answer keys can only be added after questions are verified and published. Pending IDs: " + unverified.map(q => q.id).join(", ") }, 409);

  const { error: answerError } = await admin.from("question_answer_keys").upsert(answerRows, { onConflict: "question_id" });
  if (answerError) return json({ error: "Answer-key import failed: " + answerError.message }, 500);
  if (solutionRows.length) {
    const { error: solutionError } = await admin.from("question_solutions").upsert(solutionRows, { onConflict: "question_id" });
    if (solutionError) return json({ error: "Answer keys saved, but solution import failed: " + solutionError.message }, 500);
  }
  return json({ imported: answerRows.length, solutions: solutionRows.length, note: "Answer keys stored server-side; solutions remain unpublished." });
});