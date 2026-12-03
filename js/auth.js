// UI Elements
const tabLogin = document.getElementById("tabLogin");
const tabSignup = document.getElementById("tabSignup");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginError = document.getElementById("loginError");
const signupError = document.getElementById("signupError");

// Tab Switching
if (tabLogin && tabSignup) {
  tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("active");
    tabSignup.classList.remove("active");
    loginForm.hidden = false;
    signupForm.hidden = true;
    loginError.hidden = true;
    signupError.hidden = true;
  });

  tabSignup.addEventListener("click", () => {
    tabSignup.classList.add("active");
    tabLogin.classList.remove("active");
    signupForm.hidden = false;
    loginForm.hidden = true;
    loginError.hidden = true;
    signupError.hidden = true;
  });
}

// Handle Signup
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim().toLowerCase();
  const password = document.getElementById("signupPassword").value;

  signupError.hidden = true; // Hide previous errors
  const submitBtn = signupForm.querySelector("button[type='submit']");
  submitBtn.textContent = "Creating account...";
  submitBtn.disabled = true;

  try {
    // 1. Create User in Supabase Auth
    const { data: authData, error: authError } = await window.db.auth.signUp({
      email: email,
      password: password
    });

    if (authError) throw authError;

    // 2. Save Name to Profiles Table
    if (authData.user) {
      const { error: profileError } = await window.db.from('profiles').insert([
        { id: authData.user.id, name: name }
      ]);
      
      if (profileError) throw profileError;
      
      alert("Account created successfully! Please log in.");
      tabLogin.click();
      signupForm.reset();
    }
  } catch (error) {
    // Show error message (e.g., User already exists)
    signupError.textContent = error.message;
    signupError.hidden = false;
  } finally {
    submitBtn.textContent = "Sign Up";
    submitBtn.disabled = false;
  }
});

// Handle Login
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  loginError.hidden = true; // Hide previous errors
  const submitBtn = loginForm.querySelector("button[type='submit']");
  submitBtn.textContent = "Logging in...";
  submitBtn.disabled = true;

  try {
    const { data, error } = await window.db.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (error) throw error;

    // Fetch their profile data
    const { data: profileData, error: profileError } = await window.db
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    // Save to localStorage to keep the UI working
        // Save to localStorage to keep the UI working
    const session = {
      user: data.user,
      name: profileData ? profileData.name : "Student", 
      email: data.user.email,
      profile: {
        level: profileData?.level || "",
        category: profileData?.category || "",
        income: profileData?.income || ""
      },
      applied: profileData?.applied_docs ? JSON.parse(profileData.applied_docs) : {}, // <-- ADD THIS
      vault: {}
    };
    
    localStorage.setItem("sr_session", JSON.stringify(session));
    window.location.href = "dashboard.html";
    
  } catch (error) {
    // Show error message (e.g., Invalid login credentials)
    loginError.textContent = error.message;
    loginError.hidden = false;
  } finally {
    submitBtn.textContent = "Log In";
    submitBtn.disabled = false;
  }
});