'use strict';
(() => {
  const API = 'https://gtuycqunlihegsbvvsol.supabase.co';
  const PUBLIC_KEY = 'sb_publishable_zFqzEsppitLusrbVtSakQQ_plPLsg-C';
  const SESSION_KEY = 'fc_customer_session';
  let session = null;
  let billing = 'monthly';
  let availablePlans = new Map();
  const $ = id => document.getElementById(id);

  function status(message, error = false) {
    const node = $('auth-status');
    node.textContent = message;
    node.classList.toggle('error', error);
  }
  function parse(text) {
    try { return text ? JSON.parse(text) : {}; }
    catch (_) { return { message: text || 'Unexpected server response.' }; }
  }
  function renderSession() {
    $('account-title').textContent = session
      ? 'Signed in as ' + (session.user?.email || 'customer')
      : 'Sign in or create your free account';
    $('credentials').hidden = !!session;
    $('signin').hidden = !!session;
    $('signup').hidden = !!session;
    $('logout').hidden = !session;
    document.querySelectorAll('.subscribe').forEach(button => {
      button.disabled = false;
    });
    if (session) status('Account session detected. Loading available subscription plans…');
    else status('Sign in to continue to secure checkout.');
  }
  function setSession(data) {
    session = { access_token: data.access_token, user: data.user };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    renderSession();
  }
  async function post(action, payload = {}) {
    if (!session?.access_token) throw new Error('Your sign-in session has expired. Please sign in again.');
    const body = { action, ...payload };
    if (action === 'create-subscription' && !/^(starter|professional|business)_(monthly|yearly)$/.test(String(body.plan_code || ''))) {
      throw new Error('The selected plan code is missing or invalid. Please refresh the pricing page.');
    }
    const response = await fetch(API + '/functions/v1/razorpay-subscriptions', {
      method: 'POST',
      headers: {
        apikey: PUBLIC_KEY,
        Authorization: 'Bearer ' + session.access_token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    const data = parse(await response.text());
    if (!response.ok) {
      if (response.status === 404 && action === 'create-subscription') {
        throw new Error('Server could not find plan "' + body.plan_code + '". Refresh the page and retry; no payment was taken.');
      }
      throw new Error(data.error || data.message || 'Subscription request failed (' + response.status + ').');
    }
    return data;
  }
  async function loadPlans() {
    if (!session?.access_token) return;
    try {
      const result = await post('list-plans');
      const rows = Array.isArray(result.plans) ? result.plans : [];
      availablePlans = new Map(rows.map(plan => [plan.code, plan]));
      for (const button of document.querySelectorAll('.subscribe')) {
        const code = button.dataset.planBase + '_' + billing;
        const isAvailable = availablePlans.has(code);
        button.disabled = !isAvailable;
        button.title = isAvailable ? 'Subscribe to ' + code.replace('_', ' ') : 'This billing plan is not currently available';
      }
      const active = ['starter','professional','business']
        .map(base => base + '_' + billing)
        .filter(code => availablePlans.has(code)).length;
      status(active + ' paid plans verified from the server. Choose a plan to open Razorpay Checkout.');
      billingUi();
    } catch (error) {
      availablePlans.clear();
      document.querySelectorAll('.subscribe').forEach(button => { button.disabled = true; });
      status('Could not load plans from the payment server: ' + error.message, true);
    }
  }
  async function auth(action) {
    const email = $('email').value.trim();
    const password = $('password').value;
    if (!email || !password) throw new Error('Enter your email and password.');
    if (action === 'signup' && password.length < 8) throw new Error('Password must contain at least 8 characters.');
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address.');
    const path = action === 'signin' ? '/auth/v1/token?grant_type=password' : '/auth/v1/signup';
    const response = await fetch(API + path, {
      method: 'POST',
      headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = parse(await response.text());
    if (!response.ok) throw new Error(data.msg || data.message || data.error_description || 'Account request failed.');
    if (action === 'signup' && !data.access_token) {
      status('Account created. Check your email to confirm it, then sign in.');
      return;
    }
    setSession(data);
    $('password').value = '';
    await loadPlans();
  }
  function billingUi() {
    document.querySelectorAll('.price').forEach(node => {
      node.innerHTML = (billing === 'monthly' ? node.dataset.month : node.dataset.year) + ' <small>/ ' + billing + '</small>';
    });
    $('monthly').setAttribute('aria-pressed', String(billing === 'monthly'));
    $('yearly').setAttribute('aria-pressed', String(billing === 'yearly'));
    $('monthly').classList.toggle('light', billing !== 'monthly');
    $('yearly').classList.toggle('light', billing !== 'yearly');
    if (session) {
      for (const button of document.querySelectorAll('.subscribe')) {
        const code = button.dataset.planBase + '_' + billing;
        button.disabled = !availablePlans.has(code);
      }
    }
  }
  async function subscribe(button) {
    if (!session) {
      status('Please sign in or create a free account before subscribing.', true);
      $('account-panel').scrollIntoView({ behavior: 'smooth' });
      $('email').focus();
      return;
    }
    const code = button.dataset.planBase + '_' + billing;
    const plan = availablePlans.get(code);
    if (!plan) {
      status('Plan "' + code + '" is not listed as active by the payment server. No payment was attempted.', true);
      await loadPlans();
      return;
    }
    button.disabled = true;
    status('Creating ' + plan.name + ' ' + billing + ' subscription…');
    try {
      if (typeof window.Razorpay !== 'function') throw new Error('Razorpay Checkout did not load. Refresh the page and retry.');
      const created = await post('create-subscription', { plan_code: code });
      if (created.plan?.code !== code) throw new Error('Server returned a different plan. Checkout was stopped for safety.');
      if (!created.subscription_id || !String(created.key_id || '').startsWith('rzp_live_')) {
        throw new Error('Live subscription configuration is not ready. No checkout was opened.');
      }
      const checkout = new Razorpay({
        key: created.key_id,
        subscription_id: created.subscription_id,
        name: 'Friendly Calculator',
        description: created.plan.name + ' subscription',
        prefill: { email: session.user?.email || '' },
        theme: { color: '#101c2c' },
        handler: async result => {
          status('Payment submitted. Verifying securely with Razorpay…');
          try {
            const verified = await post('verify-subscription', {
              razorpay_subscription_id: result.razorpay_subscription_id || created.subscription_id,
              razorpay_payment_id: result.razorpay_payment_id,
              razorpay_signature: result.razorpay_signature
            });
            status(verified.verified
              ? 'Payment verified. Subscription status: ' + verified.status + '.'
              : 'Payment could not be verified. Please contact support.', !verified.verified);
          } catch (error) {
            status('Checkout returned, but verification needs attention: ' + error.message, true);
          }
        },
        modal: { ondismiss: () => status('Checkout closed. No successful payment has been confirmed.') }
      });
      checkout.on('payment.failed', () => status('Razorpay reported that the payment failed. No paid access has been activated.', true));
      checkout.open();
      status('Razorpay Checkout opened. Review the plan, amount and billing cycle before authorizing payment.');
    } catch (error) {
      status(error.message, true);
    } finally {
      button.disabled = false;
    }
  }
  $('signin').addEventListener('click', async () => {
    $('signin').disabled = true;
    try { status('Signing in…'); await auth('signin'); }
    catch (error) { status(error.message, true); }
    finally { $('signin').disabled = false; }
  });
  $('signup').addEventListener('click', async () => {
    $('signup').disabled = true;
    try { status('Creating account…'); await auth('signup'); }
    catch (error) { status(error.message, true); }
    finally { $('signup').disabled = false; }
  });
  $('logout').addEventListener('click', async () => {
    const token = session?.access_token;
    session = null;
    availablePlans.clear();
    sessionStorage.removeItem(SESSION_KEY);
    renderSession();
    if (token) {
      try {
        await fetch(API + '/auth/v1/logout', {
          method: 'POST',
          headers: { apikey: PUBLIC_KEY, Authorization: 'Bearer ' + token }
        });
      } catch (_) {}
    }
  });
  $('monthly').addEventListener('click', () => { billing = 'monthly'; billingUi(); if (session) loadPlans(); });
  $('yearly').addEventListener('click', () => { billing = 'yearly'; billingUi(); if (session) loadPlans(); });
  document.querySelectorAll('.subscribe').forEach(button => button.addEventListener('click', () => subscribe(button)));
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if (saved?.access_token && saved?.user) {
      session = saved;
      renderSession();
      loadPlans();
    }
  } catch (_) {
    sessionStorage.removeItem(SESSION_KEY);
  }
  billingUi();
})();
