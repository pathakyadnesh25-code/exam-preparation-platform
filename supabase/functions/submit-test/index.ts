import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) throw new Error("Authentication required.");
    const authClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: userData, error: userError } = await authClient.auth.getUser();
    if (userError || !userData.user) throw new Error("Invalid session.");
    const admin = createClient(url, service);
    const body = await req.json();
    const attemptId = String(body.attempt_id || "");
    const answers = Array.isArray(body.answers) ? body.answers : [];
    if (!attemptId || answers.length > 300) throw new Error("Invalid submission payload.");
    const { data: attempt, error: attemptError } = await admin.from("test_attempts").select("id,student_id,mock_test_id,status").eq("id", attemptId).single();
    if (attemptError || !attempt || attempt.student_id !== userData.user.id) throw new Error("Attempt not found.");
    if (attempt.status !== "in_progress") throw new Error("This attempt has already been submitted.");
    const { data: links, error: linksError } = await admin.from("mock_test_questions").select("question_id,questions(id,marks,negative_marks)").eq("mock_test_id", attempt.mock_test_id);
    if (linksError) throw linksError;
    const allowed = new Map((links || []).map((x: any) => [x.question_id, x.questions]));
    const ids = [...allowed.keys()];
    const { data: keys, error: keysError } = await admin.from("question_answer_keys").select("question_id,correct_answer").in("question_id", ids);
    if (keysError) throw keysError;
    const keyMap = new Map((keys || []).map((x: any) => [x.question_id, x.correct_answer]));
    let score = 0, correct = 0, incorrect = 0, unanswered = 0;
    const rows = [];
    for (const qid of ids) {
      const q: any = allowed.get(qid);
      const submitted = answers.find((a: any) => a.question_id === qid);
      const answer = submitted?.answer ?? null;
      let awarded = 0, isCorrect: boolean | null = null;
      if (answer === null || answer === "") unanswered++;
      else {
        const expected = keyMap.get(qid);
        isCorrect = expected !== undefined && sameAnswer(answer, expected);
        if (isCorrect) { awarded = Number(q.marks || 0); correct++; }
        else { awarded = -Number(q.negative_marks || 0); incorrect++; }
      }
      score += awarded;
      rows.push({ attempt_id: attemptId, question_id: qid, answer, is_correct: isCorrect, marks_awarded: awarded, time_spent_seconds: 0 });
    }
    const { error: responseError } = await admin.from("student_responses").upsert(rows, { onConflict: "attempt_id,question_id" });
    if (responseError) throw responseError;
    const { error: updateError } = await admin.from("test_attempts").update({
      status: "submitted", score, total_marks: (links || []).reduce((s: number, x: any) => s + Number(x.questions?.marks || 0), 0),
      correct_count: correct, incorrect_count: incorrect, unanswered_count: unanswered, submitted_at: new Date().toISOString()
    }).eq("id", attemptId);
    if (updateError) throw updateError;
    return new Response(JSON.stringify({ success: true, score, correct, incorrect, unanswered, total_marks: (links || []).reduce((s: number, x: any) => s + Number(x.questions?.marks || 0), 0) }), { headers: { ...cors, "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Submission failed." }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
function sameAnswer(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    const left = a.map(String).sort().join("|");
    const right = b.map(String).sort().join("|");
    return left === right;
  }
  if (typeof a === "number" || typeof b === "number") {
    const na = Number(a), nb = Number(b);
    return Number.isFinite(na) && Number.isFinite(nb) && Math.abs(na - nb) <= 0.0001;
  }
  return String(a) === String(b);
}
