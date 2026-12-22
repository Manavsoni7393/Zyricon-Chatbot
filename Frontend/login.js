/**
 * Zyricon Chatbot Web Application - Login Module controller
 * Mocks successful credential submission, remembers user session in Local Storage,
 * and routes back to the main chatbot page.
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const txtEmail = document.getElementById('txtEmail');
    const txtPassword = document.getElementById('txtPassword');
    const chkRemember = document.getElementById('chkRemember');
    
    const btnGoogleLogin = document.getElementById('btnGoogleLogin');
    const linkSignUp = document.getElementById('linkSignUp');

    // Retrieve previous remembered email
    const rememberedEmail = localStorage.getItem('zyricon_remembered_email');
    if (rememberedEmail) {
        txtEmail.value = rememberedEmail;
        chkRemember.checked = true;
    }

    // Submit handler
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const emailVal = txtEmail.value.trim();
        const passVal = txtPassword.value.trim();

        if (emailVal && passVal) {
            // Save email session state
            localStorage.setItem('zyricon_user_email', emailVal);
            
            // Remember me handler
            if (chkRemember.checked) {
                localStorage.setItem('zyricon_remembered_email', emailVal);
            } else {
                localStorage.removeItem('zyricon_remembered_email');
            }

            // Redirect back to main chat
            alert(`Welcome back! Logged in as ${emailVal}`);
            window.location.href = 'index.html';
        }
    });

    // Google Auth Mock Button
    btnGoogleLogin.addEventListener('click', () => {
        const mockGoogleEmail = "google_user@gmail.com";
        localStorage.setItem('zyricon_user_email', mockGoogleEmail);
        alert(`Welcome back! Successfully logged in with Google as ${mockGoogleEmail}`);
        window.location.href = 'index.html';
    });

    // Sign Up Link Mock
    linkSignUp.addEventListener('click', (e) => {
        e.preventDefault();
        const emailSignUp = prompt("Enter your E-Mail to sign up:");
        if (emailSignUp) {
            localStorage.setItem('zyricon_user_email', emailSignUp);
            alert(`Account created successfully for ${emailSignUp}!`);
            window.location.href = 'index.html';
        }
    });
});

// Top Navigation links
function goToMain() {
    window.location.href = 'index.html';
}
