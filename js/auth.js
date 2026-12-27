(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const db = () => window.db;
  async function getSession() {
    if (!db()) return null;
    const { data, error } = await db().auth.getSession();
    if (error) throw error;
    return data.session;
  }
  async function signIn(email, password) {
    const { data, error } = await db().auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }
  async function signUp(name, email, password) {
    const { data, error } = await db().auth.signUp({
      email, password, options: { data: { full_name: name } }
    });
    if (error) throw error;
    return data;
  }
  async function signOut() {
    const { error } = await db().auth.signOut();
    if (error) throw error;
    location.href = "index.html";
  }
  window.ExamAuth = { getSession, signIn, signUp, signOut };
  const form = $("#authForm");
  if (form) {
    const status = $("#authStatus");
    const mode = $("#authMode");
    const nameField = $("#nameField");
    $("#switchAuth")?.addEventListener("click", () => {
      const signup = mode.value !== "signup";
      mode.value = signup ? "signup" : "login";
      nameField.hidden = !signup;
      $("#authSubmit").textContent = signup ? "Create account" : "Log in";
      $("#switchAuth").textContent = signup ? "Already registered? Log in" : "New here? Create an account";
      status.textContent = "";
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = $("#authSubmit");
      button.disabled = true;
      status.textContent = "Connecting securely…";
      try {
        if (!db()) throw new Error("Backend client is not ready. Refresh and try again.");
        const email = $("#email").value.trim();
        const password = $("#password").value;
        if (mode.value === "signup") {
          await signUp($("#fullName").value.trim(), email, password);
          status.textContent = "Account created. Check your email if confirmation is enabled.";
        } else {
          await signIn(email, password);
          location.href = "dashboard.html";
        }
      } catch (error) {
        status.textContent = error.message || "Authentication failed.";
      } finally { button.disabled = false; }
    });
  }
})();