// UI Elements
const tabLogin = document.getElementById("tabLogin");
const tabSignup = document.getElementById("tabSignup");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginError = document.getElementById("loginError");
const signupError = document.getElementById("signupError");

// Tab Switching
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

// Handle Signup
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim().toLowerCase();
  const password = document.getElementById("signupPassword").value;

  // 1. Create User in Supabase Auth
  const { data: authData, error: authError } = await window.db.auth.signUp({
    email: email,
    password: password
  });

  if (authError) {
    signupError.textContent = authError.message;
    signupError.hidden = false;
    return;
  }

  // 2. Save Name to Profiles Table
  if (authData.user) {
    await window.db.from('profiles').insert([
      { id: authData.user.id, name: name }
    ]);
    
    alert("Account created! Please log in.");
    tabLogin.click();
  }
});

// Handle Login
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  const { data, error } = await window.db.auth.signInWithPassword({
    email: email,
    password: password
  });

  if (error) {
    loginError.textContent = error.message;
    loginError.hidden = false;
    return;
  }

  // Fetch their profile data
  const { data: profileData } = await window.db
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  // Save to localStorage to keep the rest of your UI working
  const session = {
    user: data.user,
    name: profileData ? profileData.name : "Student", 
    email: data.user.email,
    profile: {
      level: profileData?.level || "",
      category: profileData?.category || "",
      income: profileData?.income || ""
    },
    vault: {}
  };
  
  localStorage.setItem("sr_session", JSON.stringify(session));
  window.location.href = "profile.html";
});