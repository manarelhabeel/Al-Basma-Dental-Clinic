'use strict';

/**
 * Authentication Pages JavaScript
 * Handles signup, login, and password reset forms
 */

/**
 * Toast Notification Function
 */
function showToast(message, type = 'info') {
  // Create toast container if it doesn't exist
  let toastContainer = document.querySelector('.toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }

  // Create toast element
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  // Icon mapping
  const icons = {
    success: 'checkmark-circle',
    error: 'close-circle',
    warning: 'warning',
    info: 'information-circle'
  };

  const iconName = icons[type] || icons.info;

  // Toast content
  const toastContent = document.createElement('div');
  toastContent.className = 'toast-content';
  toastContent.textContent = message;

  const iconElement = document.createElement('ion-icon');
  iconElement.setAttribute('name', `${iconName}-outline`);
  iconElement.className = 'toast-icon';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'toast-close';
  closeBtn.setAttribute('aria-label', 'Close');
  
  const closeIcon = document.createElement('ion-icon');
  closeIcon.setAttribute('name', 'close');
  closeBtn.appendChild(closeIcon);

  toast.appendChild(iconElement);
  toast.appendChild(toastContent);
  toast.appendChild(closeBtn);

  // Add to container
  toastContainer.appendChild(toast);

  // Close button handler
  closeBtn.addEventListener('click', () => {
    removeToast(toast);
  });

  // Auto remove after 5 seconds
  setTimeout(() => {
    removeToast(toast);
  }, 5000);
}

function removeToast(toast) {
  toast.classList.add('hide');
  setTimeout(() => {
    toast.remove();
    const container = document.querySelector('.toast-container');
    if (container && container.children.length === 0) {
      container.remove();
    }
  }, 300);
}

/**
 * Password Toggle Functionality
 */
const passwordToggles = document.querySelectorAll('.password-toggle');

passwordToggles.forEach(toggle => {
  toggle.addEventListener('click', function() {
    const input = this.closest('.input-wrapper').querySelector('input[type="password"]');
    if (input) {
      if (input.type === 'password') {
        input.type = 'text';
        this.classList.add('active');
      } else {
        input.type = 'password';
        this.classList.remove('active');
      }
    }
  });
});

/**
 * Signup Form Handler
 */
const signupForm = document.querySelector('#signup-form');

if (signupForm) {
  signupForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const formData = new FormData(signupForm);
    const name = formData.get('name');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const password = formData.get('password');

    // Prepare data for API
    const userData = {
      name: name,
      email: email,
      phone: phone,
      password: password
    };

    // Disable submit button to prevent multiple submissions
    const submitButton = signupForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Creating Account...';

    // Send data to API
    fetch('http://127.0.0.1:8000/api/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(userData)
    })
    .then(async response => {
      // Get content type
      const contentType = response.headers.get('content-type');
      
      // Check if response is JSON
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error('Server returned invalid response. Please check if the API server is running.');
      }
      
      // Check if response is ok (including 500 errors)
      if (!response.ok) {
        try {
          const data = await response.json();
          const errorMessage = data.message || data.error || 'Registration failed';
          throw new Error(errorMessage);
        } catch (parseError) {
          // If response is not valid JSON, throw generic error
          throw new Error('Registration failed');
        }
      }
      
      return response.json();
    })
    .then(data => {
      // Save token to localStorage
      if (data.token) {
        localStorage.setItem('auth_token', data.token);
      }
      
      // Save user data if available
      if (data.user) {
        localStorage.setItem('user_data', JSON.stringify(data.user));
      }

      // Show success toast
      showToast('Account created successfully! Please log in', 'success');
      
      // Redirect to login page after a short delay
      setTimeout(() => {
        const returnUrl = new URLSearchParams(window.location.search).get('return') || 'index.html#appointments';
        window.location.href = `login.html?return=${encodeURIComponent(returnUrl)}`;
      }, 1500);
    })
    .catch(error => {
      // Error handling
      console.error('Registration error:', error);
      showToast(error.message || 'Registration failed', 'error');
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    });
  });
}

/**
 * Login Form Handler
 */
const loginForm = document.querySelector('#login-form');

if (loginForm) {
  loginForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const formData = new FormData(loginForm);
    const phone = formData.get('phone');
    const password = formData.get('password');
    const remember = formData.get('remember');

    // Prepare data for API
    const loginData = {
      phone: phone,
      password: password
    };

    // Disable submit button to prevent multiple submissions
    const submitButton = loginForm.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Logging in...';

    // Send data to API
    fetch('http://127.0.0.1:8000/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(loginData)
    })
    .then(async response => {
      // Get content type
      const contentType = response.headers.get('content-type');
      
      // Check if response is JSON
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error('Server returned invalid response. Please check if the API server is running.');
      }
      
      // Check if response is ok
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || data.error || 'Login failed');
      }
      
      return response.json();
    })
    .then(data => {
      // Save token to localStorage
      if (data.token) {
        localStorage.setItem('auth_token', data.token);
      }
      
      // Save user data if available
      if (data.user) {
        localStorage.setItem('user_data', JSON.stringify(data.user));
      }

      // Save session data
      const sessionData = {
        loggedIn: true,
        loginTime: new Date().toISOString()
      };

      if (remember) {
        localStorage.setItem('albasma-session', JSON.stringify(sessionData));
      } else {
        sessionStorage.setItem('albasma-session', JSON.stringify(sessionData));
      }

      // Show success toast
      showToast('Login successful!', 'success');

      // Redirect to return URL or appointments section
      setTimeout(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const returnUrl = urlParams.get('return') || 'index.html#appointments';
        window.location.href = returnUrl;
      }, 1000);
    })
    .catch(error => {
      // Error handling
      console.error('Login error:', error);
      showToast(error.message || 'Login failed. Please check your credentials and try again', 'error');
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    });
  });
}

/**
 * Reset Password Form Handler
 */
const resetPasswordForm = document.querySelector('#reset-password-form');

if (resetPasswordForm) {
  resetPasswordForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const formData = new FormData(resetPasswordForm);
    const phoneOrEmail = formData.get('phone-or-email');

    // Validation
    if (!phoneOrEmail) {
      alert('Please enter your phone number or email address');
      return;
    }

    // Get users from localStorage
    const existingUsers = JSON.parse(localStorage.getItem('albasma-users') || '[]');
    const user = existingUsers.find(u => u.phone === phoneOrEmail || u.email === phoneOrEmail);

    if (!user) {
      alert('No account found with this phone number or email address');
      return;
    }

    // In a real application, you would send an email/SMS with reset link
    // For demo purposes, we'll just show a success message
    alert(`Password reset link has been sent to ${user.email}\n\nNote: This is a demo application. In a real application, a reset link would be sent via email.`);
    
    // Optionally redirect to login
    // window.location.href = 'login.html';
  });
}

/**
 * Check if user is already logged in
 */
function checkAuthStatus() {
  const session = JSON.parse(localStorage.getItem('albasma-session') || sessionStorage.getItem('albasma-session') || 'null');
  
  if (session && session.loggedIn) {
    // User is logged in
    // You can add logic here to show user info or redirect
    return true;
  }
  
  return false;
}

// Check auth status on page load
if (window.location.pathname.includes('login.html') || window.location.pathname.includes('signup.html')) {
  if (checkAuthStatus()) {
    // User is already logged in, redirect to home
    // window.location.href = 'index.html';
  }
}

