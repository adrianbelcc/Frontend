window.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("search");
    const searchBtn = document.getElementById("searchBtn");
    const suggestionsDiv = document.getElementById("suggestions");
  
    const outBox = document.querySelector(".auth-wrap .auth-box"); // the "out box" wrapping account info
    const searchHistoryBox = document.getElementById("searchHistoryBox");
  
    // --- SEARCH BUTTON ---
    if (searchBtn) {
      searchBtn.addEventListener("click", () => {
        const q = searchInput.value.trim();
        if (!q) return;
        window.location.href = `index.html?query=${encodeURIComponent(q)}`;
      });
    }
    if (searchInput) {
      searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          console.log("ENTER pressed");
    
          const q = searchInput.value.trim();
          if (!q) return;
          window.location.href = `index.html?query=${encodeURIComponent(q)}`;
        }
      });
    }
    
    document.getElementById("delete-account-btn")?.addEventListener("click", async () => {
      if (!confirm("Are you sure you want to delete your account? This action cannot be undone.")) {
        return;
      }
    
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          alert("Could not get user info. Please log in again.");
          return;
        }
    
        const userId = user.id;
    
        // ✅ CALL THE BACKEND SERVER DIRECTLY
        

const response = await fetch(`${API_BASE_URL}/api/delete-user`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ userId }),
});

        const result = await response.json();
    
        if (response.ok && result.success) {
          alert("Your account has been deleted.");
          await supabase.auth.signOut();
          window.location.href = "/main.html";
        } else {
          alert("Error deleting account: " + (result.error || "Unknown error"));
          console.error(result);
        }
      } catch (err) {
        console.error("❌ Frontend error:", err);
        alert("Something went wrong while deleting your account.");
      }
    });
    
    
    // --- SUGGESTIONS CLICK ---
    if (suggestionsDiv) {
      suggestionsDiv.addEventListener("click", (e) => {
        if (e.target.classList.contains("suggestion-item")) {
          const query = e.target.dataset.query || e.target.textContent;
          console.log("🧠 Suggestion clicked:", query);
          if (searchInput) searchInput.value = query;
          window.location.href = `index.html?query=${encodeURIComponent(query)}`;
        }
      });
    }
  
    // --- SEARCH HISTORY ANIMATION & HEIGHT MATCH ---
    if (searchHistoryBox && outBox) {
      searchHistoryBox.style.opacity = 0;
      searchHistoryBox.style.transform = "translateY(20px)";
      searchHistoryBox.style.display = "none";
  
      function updateSearchHistoryHeight() {
        const outHeight = outBox.offsetHeight;
        console.log("📏 Out box height:", outHeight, "px");
        searchHistoryBox.style.height = outHeight + "px";
      }
  
      function showSearchHistory() {
        updateSearchHistoryHeight();
        searchHistoryBox.style.display = "block";
        searchHistoryBox.style.transition = "opacity 0.5s ease, transform 0.5s ease, height 0.3s ease";
        requestAnimationFrame(() => {
          searchHistoryBox.style.opacity = 1;
          searchHistoryBox.style.transform = "translateY(0)";
        });
      }
  
      function hideSearchHistory() {
        searchHistoryBox.style.transition = "opacity 0.5s ease, transform 0.5s ease";
        searchHistoryBox.style.opacity = 0;
        searchHistoryBox.style.transform = "translateY(20px)";
        setTimeout(() => {
          searchHistoryBox.style.display = "none";
        }, 500);
      }
  
      // Observe account info visibility changes
      const accountInfo = document.getElementById("account-info");
      const observer = new MutationObserver(() => {
        if (accountInfo.classList.contains("hidden")) {
          hideSearchHistory();
        } else {
          showSearchHistory();
        }
      });
      observer.observe(accountInfo, { attributes: true, attributeFilter: ["class"] });
  
      // Initial load
      if (!accountInfo.classList.contains("hidden")) {
        showSearchHistory();
      }
  
      // Optional: continuously update height in case outBox changes dynamically
      setInterval(updateSearchHistoryHeight, 500);
    }
  });
 // Password toggle — logs click and shows/hides password
const toggleLogin = document.getElementById("toggle-login-password");
const loginInput = document.getElementById("login-password");

if (toggleLogin && loginInput) {
  toggleLogin.addEventListener("click", () => {
    console.log("CLICKED! Current password:", loginInput.value);
    loginInput.type = loginInput.type === "password" ? "text" : "password";
  });
}
document.getElementById("forgot-password")?.addEventListener("click", async (e) => {
  e.preventDefault();

  const emailInput = document.querySelector("#login-form input[name='email']");
  const email = emailInput?.value.trim();

  if (!email) {
    alert("Please enter your email to reset your password.");
    return;
  }

  try {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/reset.html" // or your reset page
    });

    if (error) throw error;

    alert(
      "Password reset email sent.\n\n" +
      "If you don’t see it right away, please wait a few minutes and check your spam folder."
    );
    
    console.log("Reset request sent:", data);
  } catch (err) {
    console.error("Forgot password error:", err);
    alert("Error sending password reset email: " + err.message);
  }
});
