import { supabase } from "./supabaseclient.js";

console.log("🟣 [ACCOUNT AUTH] module loaded");

window.addEventListener("DOMContentLoaded", () => {
  // --- ELEMENTS ---
  const loginForm = document.getElementById("login-form");
  const signupForm = document.getElementById("signup-form");
  const accountInfo = document.getElementById("account-info");
  const logoutBtn = document.getElementById("logout-btn");
  const showSignupLink = document.getElementById("switch-to-signup");
  const showLoginLink = document.getElementById("switch-to-login");

  const loginErrorBox = document.getElementById("login-error");
  const signupErrorBox = document.getElementById("signup-error");

  const show = el => el?.classList.remove("hidden");
  const hide = el => el?.classList.add("hidden");

  const showError = (el, msg, color = "red") => {
    if (!el) return;
    el.textContent = msg;
    el.style.color = color;
    el.classList.remove("hidden");
  };

  const clearError = el => {
    if (!el) return;
    el.textContent = "";
    el.classList.add("hidden");
  };

  // --- TOGGLE FORMS ---
  showSignupLink?.addEventListener("click", e => {
    e.preventDefault();
    hide(loginForm);
    show(signupForm);
  });

  showLoginLink?.addEventListener("click", e => {
    e.preventDefault();
    hide(signupForm);
    show(loginForm);
  });

  // --- CHECK CURRENT USER ---
  const checkUser = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user ?? null;
  
    if (user) {
      // Animate login → account
      fadeOut(loginForm, () => fadeIn(accountInfo));
  
      document.getElementById("user-username").textContent =
        user.user_metadata?.username || "(no username)";
      document.getElementById("user-email").textContent = user.email;
      document.getElementById("user-name").textContent =
        user.user_metadata?.name || "(no name)";
      document.getElementById("user-dob").textContent =
        user.user_metadata?.dob || "(no DOB)";
    } else {
      // Animate account → login
      fadeOut(accountInfo, () => fadeIn(loginForm));
    }
  };
  
  
  

  // --- LOGOUT ---
  logoutBtn?.addEventListener("click", async () => {
    await supabase.auth.signOut();
    await checkUser();
  });

  // --- LOGIN ---
  loginForm?.addEventListener("submit", async e => {
    e.preventDefault();
    clearError(loginErrorBox);

    const email = e.target.email.value.trim();
    const password = e.target.password.value;

    if (!email.includes("@")) return showError(loginErrorBox, "Please enter a valid email.");
    if (!password) return showError(loginErrorBox, "Please enter your password.");

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) return showError(loginErrorBox, "Login failed: " + error.message);

    await checkUser();
  });

  // --- SIGNUP ---
  signupForm?.addEventListener("submit", async e => {
    e.preventDefault();
    clearError(signupErrorBox);

    const email = e.target.email.value.trim();
    const password = e.target.password.value;
    const username = e.target.username.value.trim();
    const name = e.target.name.value.trim();
    const dob = e.target.dob.value;

    console.log("📝 Signup attempt");
    console.log("Email:", email);
    console.log("Password length:", password.length);
    console.log("Username:", username);
    console.log("Full Name:", name);
    console.log("DOB:", dob);

    // --- VALIDATION ---
    if (!email.includes("@")) return showError(signupErrorBox, "Please enter a valid email address.");
    if (!password || password.length < 6) return showError(signupErrorBox, "Password must be at least 6 characters.");
    if (!username) return showError(signupErrorBox, "Please enter a username.");
    if (!name) return showError(signupErrorBox, "Please enter your full name.");
    if (!dob) return showError(signupErrorBox, "Please enter your date of birth.");

    // Age check
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;

    if (age < 13) return showError(signupErrorBox, "You must be at least 13 years old.");

    // --- SUPABASE SIGNUP ---
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username, name, dob } }
      });

      if (error) return showError(signupErrorBox, "Signup failed: " + error.message);

      // Success
      // --- After successful signup ---
clearError(signupErrorBox);   // remove old message / empty box

// Smooth fade-out / fade-in
// --- After successful signup ---
fadeOut(signupForm, () => {
    fadeIn(loginForm);
  
    // Show success message in login form
    const loginErrorBox = document.getElementById("login-error");
    loginErrorBox.textContent = "✅ Account created — please confirm your email before logging in.";
    loginErrorBox.style.color = "green";
    loginErrorBox.classList.remove("hidden");
  
    // Optional: fade out the message after 5 seconds
    setTimeout(() => clearError(loginErrorBox), 5000);
  });
  

    } catch (err) {
      showError(signupErrorBox, "Unexpected error: " + err.message);
      console.error(err);
    }
  });

  // --- DOB validity ---
  const dobInput = document.getElementById("signup-dob");
  dobInput?.addEventListener("input", () => {
    const birthDate = new Date(dobInput.value);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;

    if (isNaN(birthDate.getTime())) dobInput.setCustomValidity("");
    else if (age < 13) dobInput.setCustomValidity("You must be at least 13 years old to use Belcc.");
    else dobInput.setCustomValidity("");
  });

  // --- INIT ---
  checkUser();
});
