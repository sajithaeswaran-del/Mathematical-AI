/* Mathematical AI — Auth JS */

// ── Math canvas (shared with landing) ───────────────────────────────────────
const canvas = document.getElementById('mathCanvas');
if (canvas) {
  const ctx = canvas.getContext('2d');
  const SYMS = ['∫','∑','∂','π','√','∞','Δ','∇','λ','θ','σ','dx','lim','e^x','∀','∃'];
  let pts = [];
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  function mkPt() {
    return { x: Math.random()*canvas.width, y: canvas.height+20,
      sym: SYMS[Math.floor(Math.random()*SYMS.length)],
      sz: Math.random()*10+7, sp: Math.random()*0.3+0.12,
      op: Math.random()*0.07+0.02, dr: (Math.random()-0.5)*0.25 };
  }
  function init() { pts = []; const n = Math.floor(innerWidth*innerHeight/28000);
    for(let i=0;i<n;i++){const p=mkPt(); p.y=Math.random()*canvas.height; pts.push(p);} }
  function draw() {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    pts.forEach((p,i)=>{ p.y-=p.sp; p.x+=p.dr;
      if(p.y<-30){pts[i]=mkPt();return;}
      ctx.globalAlpha=p.op; ctx.fillStyle='#6366F1';
      ctx.font=`${p.sz}px 'JetBrains Mono',monospace`;
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(p.sym,p.x,p.y); });
    ctx.globalAlpha=1; requestAnimationFrame(draw); }
  window.addEventListener('resize',()=>{resize();init()});
  resize(); init(); draw();
}

// ── Utility helpers ──────────────────────────────────────────────────────────
const API = 'http://localhost:4000/api';

function showAlert(msg, type = 'error') {
  const box = document.getElementById('alertBox');
  if (!box) return;
  box.className = `alert ${type}`;
  box.innerHTML = `<i class="fa-solid fa-${type==='error'?'circle-exclamation':type==='success'?'circle-check':'circle-info'}"></i><span>${msg}</span>`;
  box.style.display = 'flex';
}
function hideAlert() {
  const box = document.getElementById('alertBox');
  if (box) box.style.display = 'none';
}

function setLoading(loading) {
  const btn = document.getElementById('submitBtn');
  if (!btn) return;
  btn.disabled = loading;
  btn.querySelector('.btn-label').style.display = loading ? 'none' : '';
  btn.querySelector('.btn-arrow').style.display = loading ? 'none' : '';
  btn.querySelector('.btn-spinner').style.display = loading ? '' : 'none';
}

function validate(id, msg) {
  const el = document.getElementById(id);
  const errEl = document.getElementById(id + 'Err');
  if (errEl) errEl.textContent = msg;
  if (el) { el.closest('.field-wrap')?.querySelector('input,select')?.classList.toggle('invalid', !!msg); }
  return !msg;
}

// ── Password toggle ──────────────────────────────────────────────────────────
document.getElementById('pwToggle')?.addEventListener('click', function() {
  const inp = document.getElementById('password');
  if (!inp) return;
  const visible = inp.type === 'text';
  inp.type = visible ? 'password' : 'text';
  this.innerHTML = `<i class="fa-solid fa-eye${visible ? '' : '-slash'}"></i>`;
});

// ── LOGIN ────────────────────────────────────────────────────────────────────
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    let ok = true;
    ok = validate('email', email ? '' : 'Email is required') && ok;
    ok = validate('password', password ? '' : 'Password is required') && ok;
    if (!ok) return;

    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Login failed');

      localStorage.setItem('mat_token', data.data.accessToken);
      localStorage.setItem('mat_refresh', data.data.refreshToken);
      localStorage.setItem('mat_user', JSON.stringify(data.data.user));
      showAlert('Signed in! Redirecting…', 'success');
      setTimeout(() => { window.location.href = 'app.html'; }, 800);
    } catch (err) {
      // Demo/offline fallback
      if (err.message.includes('fetch') || err.message.includes('network') || err.message.includes('Failed')) {
        // Simulate successful login for demo
        const demoUser = { name: 'Demo User', email, studentId: 'MATHAI-DEMO01', level: 'High School' };
        localStorage.setItem('mat_token', 'demo-token');
        localStorage.setItem('mat_user', JSON.stringify(demoUser));
        showAlert('Demo mode: backend not connected. Redirecting…', 'info');
        setTimeout(() => { window.location.href = 'app.html'; }, 900);
      } else {
        showAlert(err.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  });
}

// ── REGISTER ─────────────────────────────────────────────────────────────────
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert();

    const name = document.getElementById('name')?.value.trim();
    const email = document.getElementById('email')?.value.trim();
    const level = document.getElementById('level')?.value;
    const password = document.getElementById('password')?.value;
    const confirm = document.getElementById('confirm')?.value;
    const isMinor = document.getElementById('isMinor')?.checked;
    const parentEmail = document.getElementById('parentEmail')?.value.trim();
    const terms = document.getElementById('terms')?.checked;

    let ok = true;
    ok = validate('name', name ? '' : 'Name is required') && ok;
    ok = validate('email', email ? '' : 'Email is required') && ok;
    ok = validate('password', password.length >= 8 ? '' : 'Password must be at least 8 characters') && ok;
    ok = validate('confirm', password === confirm ? '' : 'Passwords do not match') && ok;
    document.getElementById('termsErr').textContent = terms ? '' : 'You must accept the terms';
    if (!terms) ok = false;
    if (isMinor && !parentEmail) {
      showAlert('Parent/guardian email is required for accounts under 18.', 'error');
      ok = false;
    }
    if (!ok) return;

    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, level, isMinor, parentEmail }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Registration failed');

      localStorage.setItem('mat_token', data.data.accessToken);
      localStorage.setItem('mat_refresh', data.data.refreshToken);
      localStorage.setItem('mat_user', JSON.stringify(data.data.user));
      showAlert('Account created! Welcome to Mathematical AI 🎉', 'success');
      setTimeout(() => { window.location.href = 'app.html'; }, 1200);
    } catch (err) {
      if (err.message.includes('fetch') || err.message.includes('network') || err.message.includes('Failed')) {
        // Demo fallback
        const demoUser = { name, email, studentId: document.getElementById('idCode')?.textContent || 'MATHAI-DEMO01', level };
        localStorage.setItem('mat_token', 'demo-token');
        localStorage.setItem('mat_user', JSON.stringify(demoUser));
        showAlert('Demo mode: backend not running. Entering app…', 'info');
        setTimeout(() => { window.location.href = 'app.html'; }, 1000);
      } else {
        showAlert(err.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  });
}
