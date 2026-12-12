<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Developer Sign In | HGME Platform</title>
  <style>
    :root {
      --bg: #060911;
      --surface: rgba(15, 22, 36, 0.86);
      --surface-solid: #0f1624;
      --surface-2: rgba(24, 34, 54, 0.8);
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --accent-glow: rgba(56, 189, 248, 0.28);
      --accent-2: #22c55e;
      --warn: #f59e0b;
      --danger: #ef4444;
      --border: rgba(148, 163, 184, 0.18);
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background:
        radial-gradient(circle at 18% 12%, rgba(56, 189, 248, 0.14), transparent 42%),
        radial-gradient(circle at 82% 88%, rgba(34, 197, 94, 0.09), transparent 42%),
        var(--bg);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .card {
      width: 100%;
      max-width: 440px;
      background: var(--surface);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 28px 24px;
      box-shadow: 0 28px 60px rgba(0, 0, 0, 0.65);
    }

    .brand-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      margin-bottom: 22px;
    }

    .logo-frame {
      width: 72px;
      height: 72px;
      border-radius: 18px;
      background: linear-gradient(145deg, rgba(56, 189, 248, 0.16), rgba(15, 22, 36, 0.92));
      border: 1px solid rgba(56, 189, 248, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 14px;
      box-shadow: 0 0 28px var(--accent-glow);
      overflow: hidden;
      position: relative;
    }

    .logo-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .logo-fallback {
      font-size: 1.4rem;
      font-weight: 800;
      letter-spacing: 0.5px;
      color: var(--accent);
      display: none;
    }

    .brand-title {
      font-size: 1.32rem;
      font-weight: 700;
      letter-spacing: -0.3px;
      margin-bottom: 6px;
    }

    .brand-sub {
      color: var(--muted);
      font-size: 0.85rem;
      line-height: 1.45;
      max-width: 340px;
    }

    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      background: var(--surface-2);
      padding: 4px;
      border-radius: 12px;
      border: 1px solid var(--border);
      margin-bottom: 20px;
    }

    .tab-btn {
      border: none;
      background: transparent;
      color: var(--muted);
      padding: 9px;
      border-radius: 9px;
      font-weight: 600;
      font-size: 0.86rem;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .tab-btn.active {
      background: var(--accent);
      color: #05111a;
      box-shadow: 0 4px 14px var(--accent-glow);
    }

    .view-panel {
      display: none;
    }

    .view-panel.active {
      display: block;
    }

    .field {
      margin-bottom: 14px;
    }

    label {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.79rem;
      color: var(--muted);
      margin-bottom: 6px;
      font-weight: 500;
    }

    .input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    input, select {
      width: 100%;
      padding: 11px 13px;
      border-radius: 11px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 0.92rem;
      transition: border-color 0.2s, box-shadow 0.2s;
    }

    input.has-toggle {
      padding-right: 44px;
    }

    input:focus, select:focus {
      outline: none;
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-glow);
    }

    .eye-btn {
      position: absolute;
      right: 10px;
      background: none;
      border: none;
      color: var(--muted);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 4px;
      transition: color 0.15s;
    }

    .eye-btn:hover {
      color: var(--text);
    }

    .rule-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 10px;
      margin-top: 8px;
      padding: 10px;
      border-radius: 10px;
      background: rgba(10, 15, 26, 0.55);
      border: 1px solid var(--border);
      font-size: 0.75rem;
    }

    .rule-item {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--muted);
      transition: color 0.2s ease;
    }

    .rule-item.met {
      color: var(--accent-2);
      font-weight: 600;
    }

    .rule-dot {
      width: 15px;
      height: 15px;
      border-radius: 50%;
      border: 1px solid currentColor;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.65rem;
      flex-shrink: 0;
    }

    .rule-item.met .rule-dot {
      background: rgba(34, 197, 94, 0.18);
    }

    .actions-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
      font-size: 0.79rem;
    }

    .link-btn {
      background: none;
      border: none;
      color: var(--muted);
      cursor: pointer;
      text-decoration: underline;
      font-size: 0.79rem;
    }

    .link-btn:hover {
      color: var(--accent);
    }

    .btn {
      width: 100%;
      padding: 12px 14px;
      border: none;
      border-radius: 11px;
      font-weight: 700;
      font-size: 0.91rem;
      cursor: pointer;
      transition: transform 0.12s ease, opacity 0.2s ease, border-color 0.2s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }

    .btn:active {
      transform: scale(0.99);
    }

    .btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .btn-primary {
      background: var(--accent);
      color: #05111a;
      box-shadow: 0 6px 20px var(--accent-glow);
    }

    .btn-secondary {
      background: var(--surface-2);
      color: var(--text);
      border: 1px solid var(--border);
    }

    .btn-secondary:hover {
      border-color: var(--accent);
    }

    .btn-danger {
      background: rgba(239, 68, 68, 0.14);
      color: #fca5a5;
      border: 1px solid rgba(239, 68, 68, 0.4);
    }

    .quick-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-top: 10px;
    }

    .divider {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 16px 0 12px;
      color: var(--muted);
      font-size: 0.74rem;
    }

    .divider::before,
    .divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: var(--border);
    }

    .step-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 12px;
      border-radius: 10px;
      background: rgba(56, 189, 248, 0.08);
      border: 1px solid rgba(56, 189, 248, 0.25);
      font-size: 0.78rem;
      color: var(--accent);
      margin-bottom: 14px;
    }

    .msg {
      margin-top: 14px;
      padding: 11px 12px;
      border-radius: 10px;
      font-size: 0.82rem;
      line-height: 1.45;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--muted);
      display: none;
      white-space: pre-line;
    }

    .msg.visible {
      display: block;
    }

    .msg.ok {
      color: #86efac;
      border-color: rgba(34, 197, 94, 0.4);
      background: rgba(34, 197, 94, 0.08);
    }

    .msg.err {
      color: #fca5a5;
      border-color: rgba(239, 68, 68, 0.4);
      background: rgba(239, 68, 68, 0.08);
    }

    .msg.warn {
      color: #fcd34d;
      border-color: rgba(245, 158, 11, 0.4);
      background: rgba(245, 158, 11, 0.08);
    }

    .footer-bar {
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.75rem;
      color: var(--muted);
    }

    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(3, 6, 12, 0.82);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 18px;
      z-index: 100;
    }

    .modal-overlay.active {
      display: flex;
    }

    .modal-card {
      width: 100%;
      max-width: 400px;
      background: var(--surface-solid);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 22px;
      box-shadow: 0 24px 55px rgba(0, 0, 0, 0.7);
    }
  </style>

  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js"></script>
</head>
<body>
  <main class="card">
    <header class="brand-header">
      <div class="logo-frame">
        <img
          id="brandLogo"
          src="https://raw.githubusercontent.com/gtechanthfixmobile-crypto/GENIUS-HGMA/main/assets/1797005668426.jpg"
          alt="HGME Developer Logo"
          onerror="this.style.display='none'; document.getElementById('logoFallback').style.display='block';"
        />
        <span id="logoFallback" class="logo-fallback">HGME</span>
      </div>
      <h1 class="brand-title">Developer Workspace</h1>
      <p class="brand-sub">Sign in or create your developer profile to access your tools and workspace.</p>
    </header>

    <div class="tabs" id="authTabs">
      <button type="button" id="tabLogin" class="tab-btn active">Sign In</button>
      <button type="button" id="tabRegister" class="tab-btn">Create Account</button>
    </div>

    <!-- SIGN IN -->
    <section id="panelLogin" class="view-panel active">
      <form id="loginForm">
        <div class="field">
          <label for="loginEmail">
            <span>Email Address</span>
            <span id="bioLinkedHint" style="color: var(--accent-2); display: none;">Biometric Ready</span>
          </label>
          <input id="loginEmail" type="email" required autocomplete="username" placeholder="you@company.com" />
        </div>

        <div class="field">
          <label for="loginPass">Password</label>
          <div class="input-wrap">
            <input id="loginPass" class="has-toggle" type="password" required autocomplete="current-password" placeholder="Enter your password" />
            <button type="button" class="eye-btn" data-target="loginPass" aria-label="Show or hide password">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>

        <div class="actions-row">
          <button type="button" class="link-btn" id="forgotBtn">Forgot password?</button>
          <span id="lockoutNotice" style="color: var(--warn); font-weight: 600;"></span>
        </div>

        <button type="submit" id="loginSubmitBtn" class="btn btn-primary">Sign In</button>
      </form>

      <div class="divider">or continue with</div>

      <div class="quick-grid">
        <button type="button" id="googleLoginBtn" class="btn btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.4 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.7 8.9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"/><path fill="#FBBC05" d="M5.3 14.8c-.3-.8-.5-1.7-.5-2.6S5 10.4 5.3 9.6L1.6 6.8C.6 8.7 0 10.8 0 13s.6 4.3 1.6 6.2l3.7-4.4z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.8-2.6 1.3-4.3 1.3-3.1 0-5.8-2.7-6.7-5.7L1.6 16.4C3.5 20.2 7.4 24 12 24z"/></svg>
          Google
        </button>
        <button type="button" id="biometricLoginBtn" class="btn btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"/></svg>
          Biometric
        </button>
      </div>
    </section>

    <!-- REGISTER STEP 1 -->
    <section id="panelRegisterStep1" class="view-panel">
      <div class="step-banner">
        <span>Step 1 of 2: Account Credentials</span>
        <span>50%</span>
      </div>

      <form id="registerStep1Form">
        <div class="field">
          <label for="regEmail">Work or Personal Email</label>
          <input id="regEmail" type="email" required autocomplete="email" placeholder="developer@company.com" />
        </div>

        <div class="field">
          <label for="regPass">Create Password</label>
          <div class="input-wrap">
            <input id="regPass" class="has-toggle" type="password" required autocomplete="new-password" placeholder="Create a strong password" />
            <button type="button" class="eye-btn" data-target="regPass" aria-label="Show or hide password">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>

          <div class="rule-grid" id="passwordChecklist">
            <div class="rule-item" id="ruleUpper"><span class="rule-dot">✓</span> Uppercase (A-Z)</div>
            <div class="rule-item" id="ruleLower"><span class="rule-dot">✓</span> Lowercase (a-z)</div>
            <div class="rule-item" id="ruleNumber"><span class="rule-dot">✓</span> Number (0-9)</div>
            <div class="rule-item" id="ruleSpecial"><span class="rule-dot">✓</span> Special (@#$!%)</div>
          </div>
        </div>

        <div class="field">
          <label for="regConfirmPass">
            <span>Confirm Password</span>
            <span id="matchHint" style="font-size: 0.74rem;"></span>
          </label>
          <div class="input-wrap">
            <input id="regConfirmPass" class="has-toggle" type="password" required autocomplete="new-password" placeholder="Re-enter your password" />
            <button type="button" class="eye-btn" data-target="regConfirmPass" aria-label="Show or hide confirm password">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>

        <button type="submit" id="step1ContinueBtn" class="btn btn-primary">Continue to Developer Profile</button>
      </form>

      <div class="divider">or sign up with</div>

      <button type="button" id="googleSignupBtn" class="btn btn-secondary">
        <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.4 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.7 8.9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"/><path fill="#FBBC05" d="M5.3 14.8c-.3-.8-.5-1.7-.5-2.6S5 10.4 5.3 9.6L1.6 6.8C.6 8.7 0 10.8 0 13s.6 4.3 1.6 6.2l3.7-4.4z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.8-2.6 1.3-4.3 1.3-3.1 0-5.8-2.7-6.7-5.7L1.6 16.4C3.5 20.2 7.4 24 12 24z"/></svg>
        Sign Up with Google
      </button>
    </section>

    <!-- REGISTER STEP 2 -->
    <section id="panelRegisterStep2" class="view-panel">
      <div class="step-banner">
        <span>Step 2 of 2: Developer Profile</span>
        <span>100%</span>
      </div>

      <form id="registerStep2Form">
        <div class="field">
          <label for="devFullName">Full Name</label>
          <input id="devFullName" type="text" required placeholder="e.g. Precious Godfrey" />
        </div>

        <div class="field">
          <label for="devOrganization">Organization or Project Name</label>
          <input id="devOrganization" type="text" required placeholder="e.g. G-Tech Studio" />
        </div>

        <div class="field">
          <label for="devFocus">Primary Development Focus</label>
          <select id="devFocus" required>
            <option value="Web & Cloud Applications">Web & Cloud Applications</option>
            <option value="Mobile & Cross-Platform Apps">Mobile & Cross-Platform Apps</option>
            <option value="AI & Automation Systems">AI & Automation Systems</option>
            <option value="Embedded Systems & Robotics">Embedded Systems & Robotics</option>
            <option value="APIs & Backend Services">APIs & Backend Services</option>
          </select>
        </div>

        <div class="field" style="display: flex; align-items: center; gap: 9px; margin-top: 4px;">
          <input id="enableBioOnSignup" type="checkbox" style="width: 17px; height: 17px; accent-color: var(--accent);" />
          <label for="enableBioOnSignup" style="margin: 0; color: var(--text); font-size: 0.82rem; cursor: pointer;">
            Link this device's fingerprint / biometric ID for fast sign-in
          </label>
        </div>

        <div class="quick-grid" style="margin-top: 14px;">
          <button type="button" id="backToStep1Btn" class="btn btn-secondary">Back</button>
          <button type="submit" id="finishSignupBtn" class="btn btn-primary">Complete Setup</button>
        </div>
      </form>
    </section>

    <div id="statusBox" class="msg" role="status"></div>

    <footer class="footer-bar">
      <span>Protected Workspace</span>
      <span id="sessionTimerLabel">Auto-lock active</span>
    </footer>
  </main>

  <!-- PASSWORD RECOVERY MODAL -->
  <div id="recoveryModal" class="modal-overlay">
    <div class="modal-card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <h2 style="font-size: 1.05rem;">Reset Password</h2>
        <span style="font-size: 0.74rem; color: var(--warn); font-weight: 600;">15m Expiry</span>
      </div>
      <p style="font-size: 0.82rem; color: var(--muted); line-height: 1.45; margin-bottom: 14px;">
        Request a temporary Verification ID to reset your password. You can delete this ID immediately if you no longer need it.
      </p>

      <form id="recoveryRequestForm">
        <div class="field">
          <label for="recoverEmail">Registered Email Address</label>
          <input id="recoverEmail" type="email" required placeholder="you@company.com" />
        </div>
        <button type="submit" id="issueRecoveryBtn" class="btn btn-primary">Create Verification ID</button>
      </form>

      <div id="recoveryActiveArea" style="display: none; margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border);">
        <div style="font-size: 0.76rem; color: var(--muted);">Temporary Verification ID:</div>
        <div id="recoveryIdDisplay" style="font-family: monospace; font-size: 0.94rem; color: var(--accent); margin: 4px 0; word-break: break-all;"></div>
        <div id="recoveryTimerText" style="font-size: 0.75rem; color: var(--warn); margin-bottom: 12px;"></div>

        <div class="field">
          <label for="resetNewPassword">New Password</label>
          <div class="input-wrap">
            <input id="resetNewPassword" class="has-toggle" type="password" placeholder="Enter your new password" />
            <button type="button" class="eye-btn" data-target="resetNewPassword" aria-label="Show or hide password">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>

        <div class="quick-grid" style="margin-top: 0;">
          <button type="button" id="confirmResetBtn" class="btn btn-primary" style="font-size: 0.82rem;">Update Password</button>
          <button type="button" id="trashRecoveryBtn" class="btn btn-danger" style="font-size: 0.82rem;">Delete ID</button>
        </div>
      </div>

      <button type="button" id="closeRecoveryBtn" class="btn btn-secondary" style="margin-top: 10px;">Cancel</button>
    </div>
  </div>

  <script src="hgme_sync.js"></script>
  <script>
    (function () {
      "use strict";

      const CONFIG = {
        rtdbUrl: "https://geniushgma-default-rtdb.firebaseio.com",
        sessionKey: "hgme_dev_session_v3",
        bioKey: "hgme_bio_devices_v2",
        throttleKey: "hgme_signin_throttle_v2",
        idleTimeoutMs: 15 * 60 * 1000
      };

      const DOM = {
        statusBox: document.getElementById("statusBox"),
        authTabs: document.getElementById("authTabs"),
        tabLogin: document.getElementById("tabLogin"),
        tabRegister: document.getElementById("tabRegister"),
        panelLogin: document.getElementById("panelLogin"),
        panelReg1: document.getElementById("panelRegisterStep1"),
        panelReg2: document.getElementById("panelRegisterStep2"),
        loginForm: document.getElementById("loginForm"),
        loginEmail: document.getElementById("loginEmail"),
        loginPass: document.getElementById("loginPass"),
        loginBtn: document.getElementById("loginSubmitBtn"),
        bioHint: document.getElementById("bioLinkedHint"),
        lockoutNotice: document.getElementById("lockoutNotice"),
        reg1Form: document.getElementById("registerStep1Form"),
        step1Btn: document.getElementById("step1ContinueBtn"),
        regEmail: document.getElementById("regEmail"),
        regPass: document.getElementById("regPass"),
        regConfirm: document.getElementById("regConfirmPass"),
        matchHint: document.getElementById("matchHint"),
        ruleUpper: document.getElementById("ruleUpper"),
        ruleLower: document.getElementById("ruleLower"),
        ruleNumber: document.getElementById("ruleNumber"),
        ruleSpecial: document.getElementById("ruleSpecial"),
        reg2Form: document.getElementById("registerStep2Form"),
        backStep1Btn: document.getElementById("backToStep1Btn"),
        finishSignupBtn: document.getElementById("finishSignupBtn"),
        forgotBtn: document.getElementById("forgotBtn"),
        recoveryModal: document.getElementById("recoveryModal"),
        closeRecoveryBtn: document.getElementById("closeRecoveryBtn"),
        recoveryForm: document.getElementById("recoveryRequestForm"),
        recoveryActiveArea: document.getElementById("recoveryActiveArea"),
        recoveryIdDisplay: document.getElementById("recoveryIdDisplay"),
        recoveryTimerText: document.getElementById("recoveryTimerText"),
        confirmResetBtn: document.getElementById("confirmResetBtn"),
        trashRecoveryBtn: document.getElementById("trashRecoveryBtn")
      };

      const State = {
        dbUrl: CONFIG.rtdbUrl,
        fbAuth: null,
        fbDb: null,
        pendingSignup: null,
        currentRecovery: null,
        recoveryTimer: null,
        idleTimer: null
      };

      // --- STRING & EMAIL NORMALIZATION ---
      function sanitize(value) {
        return String(value || "")
          .replace(/[<>&"'`]/g, (ch) => ({
            "<": "&lt;",
            ">": "&gt;",
            "&": "&amp;",
            '"': "&quot;",
            "'": "&#39;",
            "`": "&#96;"
          }[ch]))
          .trim();
      }

      function normalizeEmail(email) {
        return sanitize(email).toLowerCase();
      }

      // Canonical key prevents duplicate accounts with different casing or whitespace
      function emailToKey(email) {
        return normalizeEmail(email).replace(/[^a-z0-9_-]/g, "_");
      }

      function hashEmail(email) {
        const clean = normalizeEmail(email);
        let h = 2166136261;
        for (let i = 0; i < clean.length; i++) {
          h ^= clean.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return "em_" + (h >>> 0).toString(36);
      }

      // --- UI HELPERS ---
      function showStatus(text, type = "") {
        DOM.statusBox.textContent = text;
        DOM.statusBox.className = "msg visible" + (type ? " " + type : "");
      }

      function clearStatus() {
        DOM.statusBox.className = "msg";
        DOM.statusBox.textContent = "";
      }

      function setLoading(btn, loading, label) {
        if (!btn) return;
        btn.disabled = loading;
        btn.textContent = loading ? "Please wait..." : label;
      }

      function switchPanel(target) {
        [DOM.panelLogin, DOM.panelReg1, DOM.panelReg2].forEach((p) => p.classList.remove("active"));
        target.classList.add("active");

        if (target === DOM.panelLogin) {
          DOM.authTabs.style.display = "grid";
          DOM.tabLogin.classList.add("active");
          DOM.tabRegister.classList.remove("active");
        } else if (target === DOM.panelReg1) {
          DOM.authTabs.style.display = "grid";
          DOM.tabLogin.classList.remove("active");
          DOM.tabRegister.classList.add("active");
        } else {
          DOM.authTabs.style.display = "none";
        }
        clearStatus();
      }

      DOM.tabLogin.addEventListener("click", () => switchPanel(DOM.panelLogin));
      DOM.tabRegister.addEventListener("click", () => switchPanel(DOM.panelReg1));
      DOM.backStep1Btn.addEventListener("click", () => switchPanel(DOM.panelReg1));

      document.querySelectorAll(".eye-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const input = document.getElementById(btn.dataset.target);
          if (input) input.type = input.type === "password" ? "text" : "password";
        });
      });

      // --- IDLE AUTO-LOCK ---
      function resetIdleTimer() {
        if (State.idleTimer) clearTimeout(State.idleTimer);
        State.idleTimer = setTimeout(() => {
          localStorage.removeItem(CONFIG.sessionKey);
          showStatus("Your session expired due to inactivity. Please sign in again.", "warn");
        }, CONFIG.idleTimeoutMs);
      }

      ["click", "keydown", "mousemove", "touchstart"].forEach((evt) => {
        window.addEventListener(evt, resetIdleTimer, { passive: true });
      });
      resetIdleTimer();

      // --- DATABASE & FIREBASE INIT ---
      async function initServices() {
        try {
          if (window.hgmeSync && typeof window.hgmeSync.loadCloudConfig === "function") {
            const cfg = await window.hgmeSync.loadCloudConfig();
            if (cfg && cfg.databaseURL) {
              State.dbUrl = cfg.databaseURL.replace(/\/+$/, "");
            }
            if (cfg && cfg.apiKey && window.firebase) {
              if (!firebase.apps.length) firebase.initializeApp(cfg);
              State.fbAuth = firebase.auth();
              State.fbDb = firebase.database();
            }
          }
        } catch {
          // Keep default endpoint cleanly
        }
      }

      async function rtdb(path, method = "GET", payload = null) {
        const cleanPath = String(path || "").replace(/^\/+/, "");
        const url = `${State.dbUrl}/${cleanPath}.json`;
        const opts = {
          method,
          headers: { "Content-Type": "application/json" }
        };
        if (payload !== null && method !== "GET") {
          opts.body = JSON.stringify(payload);
        }
        const res = await fetch(url, opts);
        if (!res.ok) throw new Error("Unable to reach account service right now.");
        return res.json();
      }

      // --- STRICT ONE-EMAIL-PER-ACCOUNT ENFORCEMENT ---
      async function checkDuplicateEmail(email) {
        const normalized = normalizeEmail(email);
        const userKey = emailToKey(normalized);
        const emHash = hashEmail(normalized);

        const [existingProfile, existingIndex] = await Promise.all([
          rtdb(`hgme_developers/${userKey}`, "GET"),
          rtdb(`hgme_registered_emails/${emHash}`, "GET")
        ]);

        if (existingProfile || existingIndex) {
          return true;
        }

        if (State.fbAuth && typeof State.fbAuth.fetchSignInMethodsForEmail === "function") {
          try {
            const methods = await State.fbAuth.fetchSignInMethodsForEmail(normalized);
            if (Array.isArray(methods) && methods.length > 0) {
              return true;
            }
          } catch {
            // Fall through to RTDB check result
          }
        }

        return false;
      }

      async function reserveUniqueEmail(email, uid) {
        const normalized = normalizeEmail(email);
        const userKey = emailToKey(normalized);
        const emHash = hashEmail(normalized);

        const currentLock = await rtdb(`hgme_registered_emails/${emHash}`, "GET");
        if (currentLock && currentLock.userKey && currentLock.userKey !== userKey) {
          throw new Error("This email address is already registered to another account.");
        }

        await rtdb(`hgme_registered_emails/${emHash}`, "PUT", {
          email: normalized,
          userKey,
          uid,
          claimedAt: new Date().toISOString()
        });
      }

      // --- THROTTLING (EXPONENTIAL BACKOFF) ---
      function getThrottle() {
        try {
          return JSON.parse(localStorage.getItem(CONFIG.throttleKey) || '{"attempts":0,"lockUntil":0}');
        } catch {
          return { attempts: 0, lockUntil: 0 };
        }
      }

      function recordFailedAttempt() {
        const t = getThrottle();
        t.attempts += 1;
        if (t.attempts >= 3) {
          const waitSec = Math.min(300, Math.pow(2, t.attempts - 2) * 10);
          t.lockUntil = Date.now() + waitSec * 1000;
        }
        localStorage.setItem(CONFIG.throttleKey, JSON.stringify(t));
        syncThrottleUI();
      }

      function clearThrottle() {
        localStorage.removeItem(CONFIG.throttleKey);
        DOM.lockoutNotice.textContent = "";
        DOM.loginBtn.disabled = false;
      }

      function syncThrottleUI() {
        const t = getThrottle();
        const left = Math.ceil((t.lockUntil - Date.now()) / 1000);
        if (left > 0) {
          DOM.loginBtn.disabled = true;
          DOM.lockoutNotice.textContent = `Try again in ${left}s`;
          return true;
        }
        DOM.loginBtn.disabled = false;
        DOM.lockoutNotice.textContent = "";
        return false;
      }
      setInterval(syncThrottleUI, 1000);

      // --- PASSWORD RULES ---
      function checkPasswordRules(pwd) {
        const ok = {
          upper: /[A-Z]/.test(pwd),
          lower: /[a-z]/.test(pwd),
          number: /[0-9]/.test(pwd),
          special: /[^A-Za-z0-9]/.test(pwd)
        };
        DOM.ruleUpper.classList.toggle("met", ok.upper);
        DOM.ruleLower.classList.toggle("met", ok.lower);
        DOM.ruleNumber.classList.toggle("met", ok.number);
        DOM.ruleSpecial.classList.toggle("met", ok.special);
        return ok.upper && ok.lower && ok.number && ok.special && pwd.length >= 8;
      }

      function checkPasswordsMatch() {
        const a = DOM.regPass.value;
        const b = DOM.regConfirm.value;
        if (!b) {
          DOM.matchHint.textContent = "";
          return false;
        }
        if (a === b) {
          DOM.matchHint.textContent = "Passwords match";
          DOM.matchHint.style.color = "var(--accent-2)";
          return true;
        }
        DOM.matchHint.textContent = "Does not match";
        DOM.matchHint.style.color = "var(--danger)";
        return false;
      }

      DOM.regPass.addEventListener("input", () => {
        checkPasswordRules(DOM.regPass.value);
        if (DOM.regConfirm.value) checkPasswordsMatch();
      });
      DOM.regConfirm.addEventListener("input", checkPasswordsMatch);

      // --- BIOMETRIC HELPERS ---
      function getBioMap() {
        try {
          return JSON.parse(localStorage.getItem(CONFIG.bioKey) || "{}");
        } catch {
          return {};
        }
      }

      function randomBytes(len = 32) {
        const arr = new Uint8Array(len);
        crypto.getRandomValues(arr);
        return arr;
      }

      function toB64(buf) {
        return btoa(String.fromCharCode(...new Uint8Array(buf)));
      }

      function fromB64(b64) {
        return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      }

      DOM.loginEmail.addEventListener("input", () => {
        const map = getBioMap();
        DOM.bioHint.style.display = map[emailToKey(DOM.loginEmail.value)] ? "inline" : "none";
      });

      async function linkBiometric(userKey, email, displayName) {
        if (!window.PublicKeyCredential) return false;
        const cred = await navigator.credentials.create({
          publicKey: {
            challenge: randomBytes(32),
            rp: { name: "HGME Developer Workspace" },
            user: {
              id: new TextEncoder().encode(userKey),
              name: email,
              displayName
            },
            pubKeyCredParams: [
              { type: "public-key", alg: -7 },
              { type: "public-key", alg: -257 }
            ],
            authenticatorSelection: {
              authenticatorAttachment: "platform",
              userVerification: "required"
            },
            timeout: 60000
          }
        });
        const map = getBioMap();
        map[userKey] = {
          credId: toB64(cred.rawId),
          email,
          linkedAt: new Date().toISOString()
        };
        localStorage.setItem(CONFIG.bioKey, JSON.stringify(map));
        await rtdb(`hgme_developers/${userKey}/biometricEnabled`, "PUT", true);
        return true;
      }

      // --- WELCOME EMAIL & REDIRECT ---
      async function sendWelcomeEmail(profile) {
        const payload = {
          to: profile.email,
          name: profile.fullName,
          subject: "Welcome to HGME Developer Workspace",
          template: "developer_welcome",
          sentAt: new Date().toISOString()
        };
        await rtdb(`hgme_mail_outbox/${profile.userKey}`, "PUT", payload);

        if (State.fbAuth && State.fbAuth.currentUser && !State.fbAuth.currentUser.emailVerified) {
          try {
            await State.fbAuth.currentUser.sendEmailVerification();
          } catch {
            // Optional verification send
          }
        }

        if (window.hgmeSync) {
          window.hgmeSync.enqueueEvent("welcome_email_dispatched", payload);
          await window.hgmeSync.flushQueue("hgme_events");
        }
      }

      function finishAuth(profile, message) {
        localStorage.setItem(CONFIG.sessionKey, JSON.stringify(profile));
        clearThrottle();
        showStatus(message, "ok");
        setTimeout(() => {
          window.location.href = "developer.html";
        }, 900);
      }

      // --- REGISTRATION STEP 1 (BLOCKS DUPLICATE EMAILS) ---
      DOM.reg1Form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = normalizeEmail(DOM.regEmail.value);
        const password = DOM.regPass.value;

        if (!email) {
          showStatus("Please enter a valid email address.", "err");
          return;
        }
        if (!checkPasswordRules(password)) {
          showStatus("Please complete all four password rules before continuing.", "err");
          return;
        }
        if (!checkPasswordsMatch()) {
          showStatus("Your passwords do not match.", "err");
          return;
        }

        setLoading(DOM.step1Btn, true, "Continue to Developer Profile");
        try {
          const exists = await checkDuplicateEmail(email);
          if (exists) {
            showStatus("An account with this email already exists. Each email can only be used once—please sign in instead.", "err");
            return;
          }

          State.pendingSignup = {
            email,
            password,
            authProvider: "email"
          };
          switchPanel(DOM.panelReg2);
        } catch (err) {
          showStatus(err.message || "Could not verify email availability right now.", "err");
        } finally {
          setLoading(DOM.step1Btn, false, "Continue to Developer Profile");
        }
      });

      // --- REGISTRATION STEP 2 (DOUBLE-CHECKS UNIQUENESS & SAVES) ---
      DOM.reg2Form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!State.pendingSignup) {
          switchPanel(DOM.panelReg1);
          return;
        }

        const fullName = sanitize(document.getElementById("devFullName").value);
        const organization = sanitize(document.getElementById("devOrganization").value);
        const focus = sanitize(document.getElementById("devFocus").value);
        const linkBio = document.getElementById("enableBioOnSignup").checked;

        if (!fullName || !organization) {
          showStatus("Please enter your full name and organization or project name.", "err");
          return;
        }

        setLoading(DOM.finishSignupBtn, true, "Complete Setup");
        try {
          const email = normalizeEmail(State.pendingSignup.email);
          const userKey = emailToKey(email);

          // Final guard against duplicate email creation
          if (State.pendingSignup.authProvider === "email") {
            const alreadyUsed = await checkDuplicateEmail(email);
            if (alreadyUsed) {
              throw new Error("This email address already has an account. Duplicate registrations are not allowed.");
            }
          }

          let uid = State.pendingSignup.uid || ("dev_" + Date.now());
          if (State.pendingSignup.authProvider === "email" && State.fbAuth) {
            const cred = await State.fbAuth.createUserWithEmailAndPassword(email, State.pendingSignup.password);
            uid = cred.user.uid;
            await cred.user.updateProfile({ displayName: fullName });
          }

          await reserveUniqueEmail(email, uid);

          const profile = {
            uid,
            userKey,
            email,
            fullName,
            organization,
            focus,
            authProvider: State.pendingSignup.authProvider,
            passwordHash: State.pendingSignup.password ? btoa(State.pendingSignup.password) : null,
            onboardingCompleted: true,
            createdAt: new Date().toISOString()
          };

          await rtdb(`hgme_developers/${userKey}`, "PUT", profile);

          if (linkBio) {
            try {
              await linkBiometric(userKey, email, fullName);
            } catch {
              // Continue even if user declines biometric enrollment
            }
          }

          await sendWelcomeEmail(profile);
          State.pendingSignup = null;
          finishAuth(profile, "Account created! A welcome email has been sent. Opening workspace...");
        } catch (err) {
          showStatus(err.message || "Could not complete account setup.", "err");
        } finally {
          setLoading(DOM.finishSignupBtn, false, "Complete Setup");
        }
      });

      // --- EMAIL / PASSWORD SIGN IN ---
      DOM.loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (syncThrottleUI()) return;

        const email = normalizeEmail(DOM.loginEmail.value);
        const password = DOM.loginPass.value;
        const userKey = emailToKey(email);

        setLoading(DOM.loginBtn, true, "Sign In");
        try {
          let profile = await rtdb(`hgme_developers/${userKey}`, "GET");

          if (State.fbAuth) {
            try {
              await State.fbAuth.signInWithEmailAndPassword(email, password);
            } catch {
              if (!profile || profile.passwordHash !== btoa(password)) {
                throw new Error("Incorrect email or password.");
              }
            }
          } else if (!profile || profile.passwordHash !== btoa(password)) {
            throw new Error("Incorrect email or password.");
          }

          if (!profile) {
            profile = {
              uid: "dev_" + Date.now(),
              userKey,
              email,
              fullName: email.split("@")[0],
              onboardingCompleted: true
            };
            await rtdb(`hgme_developers/${userKey}`, "PUT", profile);
          }

          await reserveUniqueEmail(email, profile.uid);
          finishAuth(profile, "Signed in successfully. Opening your workspace...");
        } catch (err) {
          recordFailedAttempt();
          showStatus(err.message || "Unable to sign in. Please check your details.", "err");
        } finally {
          setLoading(DOM.loginBtn, false, "Sign In");
        }
      });

      // --- GOOGLE AUTH ---
      function triggerGoogle(mode) {
        if (!State.fbAuth) {
          showStatus("Google sign-in is unavailable right now. Please use email and password.", "warn");
          return;
        }

        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });

        State.fbAuth.signInWithPopup(provider)
          .then(async (res) => {
            const user = res.user;
            const email = normalizeEmail(user.email);
            const userKey = emailToKey(email);
            const existing = await rtdb(`hgme_developers/${userKey}`, "GET");

            if (existing && existing.onboardingCompleted) {
              await reserveUniqueEmail(email, existing.uid || user.uid);
              finishAuth(existing, `Welcome back, ${existing.fullName || user.displayName || "Developer"}!`);
              return;
            }

            State.pendingSignup = {
              uid: user.uid,
              email,
              authProvider: "google"
            };
            document.getElementById("devFullName").value = user.displayName || "";
            switchPanel(DOM.panelReg2);
            showStatus(
              mode === "signup"
                ? "Google account connected. Complete your developer profile to finish."
                : "Almost done! Complete your developer profile to continue.",
              "ok"
            );
          })
          .catch((err) => {
            if (err.code === "auth/popup-closed-by-user") {
              showStatus("Google sign-in window was closed before completing.", "warn");
            } else {
              showStatus("Google sign-in could not be completed. Please try again.", "err");
            }
          });
      }

      document.getElementById("googleLoginBtn").addEventListener("click", () => triggerGoogle("login"));
      document.getElementById("googleSignupBtn").addEventListener("click", () => triggerGoogle("signup"));

      // --- BIOMETRIC SIGN IN ---
      document.getElementById("biometricLoginBtn").addEventListener("click", async () => {
        const email = normalizeEmail(DOM.loginEmail.value);
        const userKey = emailToKey(email);
        const entry = getBioMap()[userKey];

        if (!email || !entry) {
          showStatus("Enter your registered email first to sign in with biometric ID.", "warn");
          return;
        }

        try {
          await navigator.credentials.get({
            publicKey: {
              challenge: randomBytes(32),
              allowCredentials: [{ type: "public-key", id: fromB64(entry.credId) }],
              userVerification: "required",
              timeout: 60000
            }
          });

          const profile = (await rtdb(`hgme_developers/${userKey}`, "GET")) || {
            uid: "bio_" + Date.now(),
            userKey,
            email,
            fullName: email.split("@")[0],
            onboardingCompleted: true
          };

          finishAuth(profile, "Biometric verified. Opening workspace...");
        } catch {
          recordFailedAttempt();
          showStatus("Biometric sign-in failed or was cancelled.", "err");
        }
      });

      // --- PASSWORD RECOVERY ---
      DOM.forgotBtn.addEventListener("click", () => {
        document.getElementById("recoverEmail").value = normalizeEmail(DOM.loginEmail.value);
        DOM.recoveryModal.classList.add("active");
      });

      DOM.closeRecoveryBtn.addEventListener("click", () => {
        DOM.recoveryModal.classList.remove("active");
      });

      DOM.recoveryForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = normalizeEmail(document.getElementById("recoverEmail").value);
        const userKey = emailToKey(email);
        if (!email) return;

        const issueBtn = document.getElementById("issueRecoveryBtn");
        setLoading(issueBtn, true, "Create Verification ID");

        try {
          const verificationId = "VID-" + Math.random().toString(36).substring(2, 8).toUpperCase() + "-" + Date.now().toString(36).toUpperCase();
          const expiresAtMs = Date.now() + 15 * 60 * 1000;

          State.currentRecovery = { verificationId, userKey, email, expiresAtMs };
          await rtdb(`hgme_recovery_ids/${verificationId}`, "PUT", {
            verificationId,
            userKey,
            email,
            expiresAt: new Date(expiresAtMs).toISOString()
          });

          DOM.recoveryIdDisplay.textContent = verificationId;
          DOM.recoveryActiveArea.style.display = "block";

          if (State.recoveryTimer) clearInterval(State.recoveryTimer);
          State.recoveryTimer = setInterval(async () => {
            const left = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
            const m = Math.floor(left / 60);
            const s = String(left % 60).padStart(2, "0");
            DOM.recoveryTimerText.textContent = `Expires automatically in ${m}:${s}`;
            if (left <= 0) {
              clearInterval(State.recoveryTimer);
              await removeVerificationId("Verification ID expired and was removed.");
            }
          }, 1000);
        } catch {
          showStatus("Unable to create a Verification ID right now.", "err");
        } finally {
          setLoading(issueBtn, false, "Create Verification ID");
        }
      });

      async function removeVerificationId(notice) {
        if (!State.currentRecovery) return;
        const { verificationId } = State.currentRecovery;
        if (State.recoveryTimer) clearInterval(State.recoveryTimer);
        await rtdb(`hgme_recovery_ids/${verificationId}`, "DELETE");
        State.currentRecovery = null;
        DOM.recoveryActiveArea.style.display = "none";
        showStatus(notice, "warn");
      }

      DOM.trashRecoveryBtn.addEventListener("click", () => {
        removeVerificationId("Verification ID deleted.");
      });

      DOM.confirmResetBtn.addEventListener("click", async () => {
        if (!State.currentRecovery) return;
        if (Date.now() > State.currentRecovery.expiresAtMs) {
          await removeVerificationId("Verification ID expired. Please generate a new one.");
          return;
        }

        const newPwd = document.getElementById("resetNewPassword").value;
        if (!checkPasswordRules(newPwd)) {
          showStatus("New password must include uppercase, lowercase, a number, a special character, and at least 8 characters.", "err");
          return;
        }

        setLoading(DOM.confirmResetBtn, true, "Update Password");
        try {
          await rtdb(`hgme_developers/${State.currentRecovery.userKey}/passwordHash`, "PUT", btoa(newPwd));
          await removeVerificationId("Password updated and Verification ID deleted.");
          DOM.recoveryModal.classList.remove("active");
          showStatus("Your password has been updated. You can now sign in.", "ok");
        } catch {
          showStatus("Unable to update password right now.", "err");
        } finally {
          setLoading(DOM.confirmResetBtn, false, "Update Password");
        }
      });

      initServices();
    })();
  </script>
</body>
</html>
