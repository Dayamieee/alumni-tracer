// Purpose: control login/register UI and route users by role.
document.addEventListener("DOMContentLoaded", () => {
  // Wait for APIs to be loaded
  if (typeof AuthAPI === 'undefined' || typeof StorageAPI === 'undefined') {
    console.warn("APIs not ready, waiting...");
    const checkAPIs = setInterval(() => {
      if (typeof AuthAPI !== 'undefined' && typeof StorageAPI !== 'undefined') {
        clearInterval(checkAPIs);
        initLogin();
      }
    }, 100);
    return;
  }

  initLogin();

  function initLogin() {
    const container = document.getElementById("container");
    const registerBtn = document.getElementById("register");
    const loginBtn = document.getElementById("login");

  if (!container || !registerBtn || !loginBtn) {
    console.error("Login UI elements not found");
    return;
  }

  // Toggle UI
  registerBtn.addEventListener("click", () => container.classList.add("active"));
  loginBtn.addEventListener("click", () => container.classList.remove("active"));

  // SIGN UP
  const signupForm = document.querySelector(".sign-up form");
  if (signupForm) {
    signupForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      
      const firstName = document.getElementById("firstName")?.value;
      const lastName = document.getElementById("lastName")?.value;
      const email = document.getElementById("email")?.value;
      const password = document.getElementById("password")?.value;
      const confirmPassword = document.getElementById("confirmPassword")?.value;
      const course = document.getElementById("course")?.value;
      const studentId = document.getElementById("studentId")?.value;

      if (password !== confirmPassword) {
        alert("Passwords do not match");
        return;
      }

      if (!email || !password || !firstName || !lastName || !course || !studentId) {
        alert("Please fill in all fields");
        return;
      }

      try {
        if (typeof AuthAPI === 'undefined') throw new Error("Authentication service is unavailable");
        
        const name = `${firstName} ${lastName}`;
        const result = await AuthAPI.signup(name, email, password, 'Alumni');
        
        if (result && result.user && typeof AlumniProfileAPI !== 'undefined') {
          await AlumniProfileAPI.updateById(result.user.id, {
            program: course,
            student_id: studentId
          });
        }

        alert("Account created! Please login.");
        this.reset();
        container.classList.remove("active");
      } catch (error) {
        console.error("Signup error:", error);
        alert(`Signup failed: ${error.message}`);
      }
    });
  }

    // SIGN IN
    const signinForm = document.querySelector(".sign-in form");
    if (signinForm) {
      signinForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        
        const email = document.getElementById("loginEmail")?.value;
        const password = document.getElementById("loginPassword")?.value;

        if (!email || !password) {
          alert("Please enter both email and password");
          return;
        }

        try {
          if (typeof AuthAPI === 'undefined') throw new Error("Authentication service is unavailable");

          const response = await AuthAPI.login(email, password);

          if (response && response.token && response.user) {
            StorageAPI.setCurrentUser(response.user);
            StorageAPI.setToken(response.token);

            alert(`Welcome ${response.user.role_name}!`);
            
            const allowedPages = accessRules[response.user.role_name];
            window.location.href = (allowedPages && allowedPages.length > 0) ? allowedPages[0] : 'userHome.html';
          }
        } catch (error) {
          console.error("Login error:", error);
          alert(`Login failed: ${error.message}`);
        }
      });
    }
  }
});

