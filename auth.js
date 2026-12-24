(() => {
  const errorEl = document.getElementById("auth-error");
  const form = document.getElementById("email-auth-form");
  const submit = document.getElementById("email-auth-submit");
  const toggle = document.getElementById("auth-mode-toggle");
  const description = document.getElementById("auth-description");
  const googleButton = document.getElementById("google-auth-button");
  const forgotButton = document.getElementById("forgot-password-button");
  const logoutButton = document.getElementById("logout-button");
  const homeLoginButton = document.getElementById("home-login-button");
  const homeStartButton = document.getElementById("home-start-button");
  const homeLoginSecondary = document.getElementById("home-login-secondary");
  const authBackButton = document.getElementById("auth-back-button");
  const emailInput = document.getElementById("auth-email");
  const passwordInput = document.getElementById("auth-password");
  let isSignUp = false, resetMode = false, currentUserId = null, saveTimer = null, client = null;

  function emitSync(status, detail) { window.dispatchEvent(new CustomEvent("gt-sync-status",{detail:{status,detail:detail||""}})); }
  function message(text) { errorEl.textContent = text || ""; }
  function showAuth() {
    document.body.classList.add("auth-open");
    message("");
    emailInput.focus();
  }
  function showHome() {
    document.body.classList.remove("auth-open");
    message("");
  }
  [homeLoginButton, homeStartButton, homeLoginSecondary].forEach(button => {
    if (button) button.addEventListener("click", showAuth);
  });
  if (authBackButton) authBackButton.addEventListener("click", showHome);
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
    resetMode = false;
    isSignUp = signUp;
    submit.textContent = signUp ? "Create account" : "Sign in with email";
    description.textContent = signUp ? "Create an account to save grades across devices." : "Sign in to access your grades from any device.";
    passwordInput.autocomplete = signUp ? "new-password" : "current-password";
    passwordInput.placeholder = signUp ? "Password (at least 6 characters)" : "Password";
    passwordInput.required = true;
    passwordInput.minLength = 6;
    toggle.hidden = false;
    forgotButton.hidden = signUp;
    googleButton.hidden = false;
    document.querySelector(".auth-divider").hidden = false;
    message("");
  }
  function setResetMode() {
    resetMode = true;
    isSignUp = false;
    description.textContent = "Choose a new password for your account.";
    passwordInput.value = "";
    passwordInput.placeholder = "New password (at least 6 characters)";
    passwordInput.autocomplete = "new-password";
    passwordInput.required = true;
    passwordInput.minLength = 6;
    submit.textContent = "Update password";
    toggle.hidden = true;
    forgotButton.hidden = true;
    googleButton.hidden = true;
    document.querySelector(".auth-divider").hidden = true;
    message("");
  }

  toggle.addEventListener("click", () => setMode(!isSignUp));

  forgotButton.addEventListener("click", async () => {
    message("");
    const email = emailInput.value.trim();
    if (!email) {
      message("Enter your email address first, then select Forgot password.");
      emailInput.focus();
      return;
    }
    forgotButton.disabled = true;
    try {
      const redirectTo = window.location.origin + window.location.pathname + "?reset-password=1";
      const {error} = await getClient().auth.resetPasswordForEmail(email, {redirectTo});
      if (error) throw error;
      message("If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.");
    } catch (err) {
      message(err.message || "Could not send the reset email. Please try again.");
    } finally {
      forgotButton.disabled = false;
    }
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    message("");
    submit.disabled = true;
    try {
      const sb = getClient();
      const email = emailInput.value.trim();
      const password = passwordInput.value;

      if (resetMode) {
        const {error} = await sb.auth.updateUser({password});
        if (error) throw error;
        window.history.replaceState({}, document.title, window.location.pathname);
        const {data,error:userError} = await sb.auth.getUser();
        if (userError) throw userError;
        if (data.user) await loadUserData(data.user.id);
        message("Your password has been updated.");
        return;
      }

      const {data,error} = isSignUp
        ? await sb.auth.signUp({email,password})
        : await sb.auth.signInWithPassword({email,password});
      if (error) throw error;
      if (isSignUp && !data.session)
        message("Account created. Check your email to confirm it, then sign in.");
    } catch (err) {
      message(err.message || "Authentication failed.");
    } finally {
      submit.disabled = false;
    }
  });

  googleButton.addEventListener("click", async () => {
    message("");
    googleButton.disabled = true;
    try {
      const redirectTo = window.location.origin + window.location.pathname;
      const {error} = await getClient().auth.signInWithOAuth({provider:"google",options:{redirectTo}});
      if (error) throw error;
    } catch (err) {
      message(err.message || "Google sign-in could not start.");
      googleButton.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      const {error} = await getClient().auth.signOut();
      if (error) throw error;
    } catch (err) {
      message(err.message);
    }
  });

  async function loadUserData(userId,userEmail) {
    const {data,error} = await getClient().from("grade_tracker_data").select("data").eq("user_id",userId).maybeSingle();
    if (error) throw error;
    currentUserId = userId;
    window.setGradeTrackerData(data?.data || {subjects:[],tests:[],topicMeta:{}});
    const accountLabel = document.getElementById("account-label");
    if (accountLabel) accountLabel.textContent = userEmail || "Signed in";
    if (window.syncAccountSidebar) window.syncAccountSidebar();
    const lastSaved=localStorage.getItem("gt_last_cloud_save");
    emitSync("saved",lastSaved?"Last saved "+new Date(lastSaved).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"Account data loaded");
    document.body.classList.remove("auth-open");
    document.body.classList.add("authenticated");
  }

  window.syncGradeTrackerData = function() {
    if (!currentUserId) { emitSync("local","Sign in to sync across devices"); return; }
    if (!navigator.onLine) { emitSync("local","Offline · changes remain on this device"); return; }
    clearTimeout(saveTimer);
    emitSync("queued","Saving your latest changes");
    saveTimer = setTimeout(async () => {
      emitSync("saving","Uploading your latest records");
      try {
        const {error} = await getClient().from("grade_tracker_data").upsert({
          user_id:currentUserId,
          data:window.getGradeTrackerData(),
          updated_at:new Date().toISOString()
        },{onConflict:"user_id"});
        if (error) throw error;
        const stamp=new Date().toISOString();
        localStorage.setItem("gt_last_cloud_save",stamp);
        emitSync("saved","Last saved "+new Date(stamp).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}));
      } catch (err) {
        console.error("Grade sync failed:",err.message);
        emitSync("error","Cloud save failed · local data remains on this device");
      }
    },500);
  };

  async function start() {
    try {
      const sb = getClient();
      const resetRequested = new URLSearchParams(window.location.search).has("reset-password");
      const {data,error} = await sb.auth.getSession();
      if (error) throw error;

      if (resetRequested) {
        document.body.classList.add("auth-open");
        setResetMode();
      } else if (data.session) {
        await loadUserData(data.session.user.id,data.session.user.email);
      }

      sb.auth.onAuthStateChange((event,session) => {
        if (event === "PASSWORD_RECOVERY") {
          document.body.classList.add("auth-open");
          setResetMode();
          return;
        }
        if (event === "SIGNED_OUT" || !session) {
          currentUserId = null;
          const accountLabel = document.getElementById("account-label");
          if (accountLabel) accountLabel.textContent = "";
          document.body.classList.remove("authenticated", "auth-open");
          return;
        }
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
          if (new URLSearchParams(window.location.search).has("reset-password")) return;
          setTimeout(() => loadUserData(session.user.id,session.user.email).catch(err =>
            message("Could not load saved grades: " + err.message)),0);
        }
      });
    } catch (err) {
      message(err.message || "Could not initialise sign-in.");
    }
  }

  setMode(false);
  if (new URLSearchParams(window.location.search).has("reset-password")) setResetMode();
  start();
})();