(() => {
  const errorEl = document.getElementById("auth-error");
  const form = document.getElementById("email-auth-form");
  const submit = document.getElementById("email-auth-submit");
  const toggle = document.getElementById("auth-mode-toggle");
  const description = document.getElementById("auth-description");
  const googleButton = document.getElementById("google-auth-button");
  const logoutButton = document.getElementById("logout-button");
  let isSignUp = false, currentUserId = null, saveTimer = null, client = null;

  function message(text) { errorEl.textContent = text || ""; }
  function getClient() {
    if (client) return client;
    const url = window.GRADE_TRACKER_SUPABASE_URL, key = window.GRADE_TRACKER_SUPABASE_ANON_KEY;
    if (!url || !key || url.includes("YOUR_") || key.includes("YOUR_"))
      throw new Error("Add your Supabase Project URL and publishable/anon key in supabase.js.");
    if (!window.supabase?.createClient) throw new Error("Supabase failed to load. Refresh and try again.");
    client = window.supabase.createClient(url, key);
    return client;
  }
  function setMode(signUp) {
    isSignUp = signUp;
    submit.textContent = signUp ? "Create account" : "Sign in with email";
    description.textContent = signUp ? "Create an account to save grades across devices." : "Sign in to access your grades from any device.";
    document.getElementById("auth-password").autocomplete = signUp ? "new-password" : "current-password";
    toggle.textContent = signUp ? "Already have an account? Sign in" : "Need an account? Sign up";
    message("");
  }
  toggle.addEventListener("click", () => setMode(!isSignUp));
  form.addEventListener("submit", async e => {
    e.preventDefault(); message(""); submit.disabled = true;
    try {
      const sb = getClient(), email = document.getElementById("auth-email").value.trim();
      const password = document.getElementById("auth-password").value;
      const {data,error} = isSignUp ? await sb.auth.signUp({email,password}) : await sb.auth.signInWithPassword({email,password});
      if (error) throw error;
      if (isSignUp && !data.session) message("Account created. Check your email to confirm it, then sign in.");
    } catch (err) { message(err.message || "Authentication failed."); }
    finally { submit.disabled = false; }
  });
  googleButton.addEventListener("click", async () => {
    message(""); googleButton.disabled = true;
    try {
      const redirectTo = window.location.origin + window.location.pathname;
      const {error} = await getClient().auth.signInWithOAuth({provider:"google",options:{redirectTo}});
      if (error) throw error;
    } catch (err) { message(err.message || "Google sign-in could not start."); googleButton.disabled = false; }
  });
  logoutButton.addEventListener("click", async () => {
    try { const {error} = await getClient().auth.signOut(); if (error) throw error; }
    catch (err) { message(err.message); }
  });
  async function loadUserData(userId) {
    const {data,error} = await getClient().from("grade_tracker_data").select("data").eq("user_id",userId).maybeSingle();
    if (error) throw error;
    window.setGradeTrackerData(data?.data || {subjects:[],tests:[],topicMeta:{}});
    currentUserId = userId;
    document.body.classList.add("authenticated");
  }
  window.syncGradeTrackerData = function() {
    if (!currentUserId) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const {error} = await getClient().from("grade_tracker_data").upsert({
          user_id:currentUserId, data:window.getGradeTrackerData(), updated_at:new Date().toISOString()
        },{onConflict:"user_id"});
        if (error) console.error("Grade sync failed:",error.message);
      } catch (err) { console.error("Grade sync failed:",err.message); }
    },500);
  };
  async function start() {
    try {
      const sb = getClient(), {data,error} = await sb.auth.getSession();
      if (error) throw error;
      if (data.session) await loadUserData(data.session.user.id);
      sb.auth.onAuthStateChange((event,session) => {
        if (event === "SIGNED_OUT" || !session) {
          currentUserId = null; document.body.classList.remove("authenticated"); return;
        }
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION")
          setTimeout(() => loadUserData(session.user.id).catch(err => message("Could not load saved grades: "+err.message)),0);
      });
    } catch (err) { message(err.message || "Could not initialise sign-in."); }
  }
  setMode(false); start();
})();