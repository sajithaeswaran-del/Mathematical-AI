/* ═══════════════════════════════════════════════════════════════
   Mathematical AI — Web App JS
   Handles: SPA routing · AI chat · KaTeX rendering · Chart.js
            analytics · formula library · recordings · profile
   ═══════════════════════════════════════════════════════════════ */

'use strict';

const API = 'http://localhost:4000/api';

/* ─── State ──────────────────────────────────────────────────────── */
let user = null;
let token = null;
let currentChatId = null;
let isStreaming = false;
let isRecording = false;
let recInterval = null;
let recSeconds = 0;
let attachedImage = null; // { base64, name }
let chatHistory = []; // local mirror for demo mode

/* ─── Boot ───────────────────────────────────────────────────────── */
function boot() {
  token = localStorage.getItem('mat_token');
  const raw = localStorage.getItem('mat_user');
  if (!raw) { window.location.href = 'login.html'; return; }
  user = JSON.parse(raw);

  populateUser();
  loadSection('dashboard');
  bindEvents();
  loadLevelFromStorage();
}

function populateUser() {
  const initials = (user.name || 'S').split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);
  const qEl = el => document.getElementById(el);
  setText('topbarName', user.name || 'Student');
  setText('dashGreeting', greeting() + (user.name ? `, ${user.name.split(' ')[0]}` : '') + ' 👋');
  setText('dashSub', 'Level: ' + (user.level || 'High School') + ' — ready to solve some maths?');
  setText('profileName', user.name || 'Student');
  setText('profileLevel', user.level || 'High School');
  setText('profileId', user.studentId || 'MATHAI-XXXXXX');
  setText('profileAvatarLg', initials);
  setText('topbarAvatar', initials);
  const sn = document.getElementById('settingsName'); if (sn) sn.value = user.name || '';
  const se = document.getElementById('settingsEmail'); if (se) se.value = user.email || '';
  const sl = document.getElementById('settingsLevel'); if (sl) sl.value = user.level || 'High School';
  const ls = document.getElementById('levelSelect'); if (ls) ls.value = user.level || 'High School';
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
function setText(id, val) { const e = document.getElementById(id); if (e) e.textContent = val; }

/* ─── SPA Routing ────────────────────────────────────────────────── */
function loadSection(name) {
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const sec = document.getElementById('sec-' + name);
  if (sec) sec.classList.add('active');
  document.querySelectorAll(`[data-section="${name}"]`).forEach(n => n.classList.add('active'));
  closeSidebar();

  // Lazy load section content
  if (name === 'history') renderHistory();
  if (name === 'formulas') renderFormulas();
  if (name === 'recordings') renderRecordings();
  if (name === 'analytics') renderAnalytics();
  if (name === 'news') renderNews();
}

function bindEvents() {
  // Sidebar nav
  document.querySelectorAll('.nav-item[data-section]').forEach(item => {
    item.addEventListener('click', () => loadSection(item.dataset.section));
  });

  // Inline section links (data-section on non-nav elements)
  document.querySelectorAll('[data-section]:not(.nav-item)').forEach(item => {
    item.addEventListener('click', () => loadSection(item.dataset.section));
  });

  // Mobile sidebar
  document.getElementById('sidebarOpen')?.addEventListener('click', openSidebar);
  document.getElementById('sidebarClose')?.addEventListener('click', closeSidebar);
  document.getElementById('sidebarOverlay')?.addEventListener('click', closeSidebar);

  // Logout
  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    localStorage.clear(); window.location.href = 'login.html';
  });

  // New chat button (topbar)
  document.getElementById('newChatBtn')?.addEventListener('click', () => {
    startNewChat(); loadSection('chat');
  });

  // Chat input
  const chatInput = document.getElementById('chatInput');
  const sendBtn = document.getElementById('sendBtn');
  chatInput?.addEventListener('input', () => {
    autoGrowTextarea(chatInput);
    const len = chatInput.value.length;
    setText('charCount', `${len} / 4000`);
    if (sendBtn) sendBtn.disabled = len === 0 || isStreaming;
  });
  chatInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  sendBtn?.addEventListener('click', sendMessage);

  // Suggestions & quick topics
  document.querySelectorAll('.sug-btn, .quick-topic').forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.q || btn.textContent;
      loadSection('chat');
      setTimeout(() => prefillAndSend(q), 80);
    });
  });
  document.querySelectorAll('.recent-chat-item').forEach(item => {
    item.addEventListener('click', () => {
      const q = item.dataset.q;
      loadSection('chat');
      setTimeout(() => prefillAndSend(q), 80);
    });
  });

  // Image upload
  document.getElementById('imageUpload')?.addEventListener('change', handleImageUpload);

  // Formula editor
  document.getElementById('formulaEditorBtn')?.addEventListener('click', openFormulaEditor);
  document.getElementById('latexInput')?.addEventListener('input', previewLatex);

  // Recording
  document.getElementById('recordBtn')?.addEventListener('click', toggleRecording);
  document.getElementById('recStopBtn')?.addEventListener('click', stopRecording);

  // History search + filters
  document.getElementById('historySearch')?.addEventListener('input', renderHistory);
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderHistory();
    });
  });

  // Profile save
  document.getElementById('saveProfileBtn')?.addEventListener('click', saveProfile);

  // Theme selector
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Level select
  document.getElementById('levelSelect')?.addEventListener('change', e => {
    user.level = e.target.value;
    localStorage.setItem('mat_user', JSON.stringify(user));
  });

  // Global search
  document.getElementById('globalSearch')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const q = e.target.value.trim();
      if (q) { loadSection('chat'); setTimeout(() => prefillAndSend(q), 80); }
    }
  });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      document.getElementById('globalSearch')?.focus();
    }
  });
}

function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarOverlay').classList.add('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
}
function loadLevelFromStorage() {
  const ls = document.getElementById('levelSelect');
  if (ls && user.level) ls.value = user.level;
}

/* ─── AI Chat ────────────────────────────────────────────────────── */
function startNewChat() {
  currentChatId = null;
  chatHistory = [];
  const msgs = document.getElementById('chatMessages');
  msgs.innerHTML = '';
  document.getElementById('chatEmpty').style.display = '';
  msgs.appendChild(document.getElementById('chatEmpty'));
  const chatInput = document.getElementById('chatInput');
  if (chatInput) { chatInput.value = ''; chatInput.style.height = ''; }
  const sendBtn = document.getElementById('sendBtn');
  if (sendBtn) sendBtn.disabled = true;
}

function prefillAndSend(text) {
  const chatInput = document.getElementById('chatInput');
  if (!chatInput) return;
  chatInput.value = text;
  autoGrowTextarea(chatInput);
  document.getElementById('sendBtn').disabled = false;
  setText('charCount', `${text.length} / 4000`);
  sendMessage();
}

async function sendMessage() {
  const chatInput = document.getElementById('chatInput');
  const text = chatInput?.value.trim();
  if ((!text && !attachedImage) || isStreaming) return;

  isStreaming = true;
  document.getElementById('sendBtn').disabled = true;
  chatInput.value = '';
  chatInput.style.height = '';

  // Hide empty state
  const emptyEl = document.getElementById('chatEmpty');
  if (emptyEl) emptyEl.style.display = 'none';

  // Append user message
  appendUserMessage(text, attachedImage);
  chatHistory.push({ sender: 'user', content: text });

  const imgBase64 = attachedImage?.base64 || null;
  clearImageAttachment();

  // Typing indicator
  const typingId = appendTypingIndicator();

  try {
    const level = document.getElementById('levelSelect')?.value || user.level || 'High School';

    if (token === 'demo-token') {
      // Demo mode — simulate AI response
      await demoAIResponse(typingId, text, level);
    } else {
      // Real API call
      const res = await fetch(`${API}/chat/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ chatId: currentChatId, text, imageBase64: imgBase64, level }),
      });
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      currentChatId = data.data.chatId;
      removeTypingIndicator(typingId);
      const aiMsg = data.data.aiMessage;
      chatHistory.push({ sender: 'ai', content: aiMsg.content });
      appendAIMessage(aiMsg.content, aiMsg.graphData, data.data.formula);
    }
  } catch (err) {
    // Fallback to demo if backend unreachable
    await demoAIResponse(typingId, text, document.getElementById('levelSelect')?.value || 'High School');
  } finally {
    isStreaming = false;
    document.getElementById('sendBtn').disabled = false;
    scrollChatToBottom();
  }
}

/* ─── Demo AI Response (no backend needed) ───────────────────────── */
const DEMO_RESPONSES = {
  default: (q, level) => `
**Topic:** ${classifyTopic(q)} · **Level:** ${level}

Let me explain this step by step.

**Step 1 — Understand the problem**
I've parsed your question and identified the core mathematical concept.

**Step 2 — Apply the method**
Using the standard approach for this type of problem at the ${level} level:

$$result = \\text{solution expression}$$

**Step 3 — Verify**
We can verify this result by substituting back into the original expression.

**Check your understanding:** Can you identify which theorem or rule underpins this result?
  `,
  integral: (q, level) => `
**Topic:** Integration · **Level:** ${level}

**Integration by Parts** — using the formula: ∫u dv = uv − ∫v du

**Step 1:** Identify u and dv
- Let **u = x²** &nbsp;→ &nbsp;du = 2x dx
- Let **dv = eˣ dx** &nbsp;→ &nbsp;v = eˣ

**Step 2:** Apply the formula once
∫x²eˣ dx = x²eˣ − ∫2xeˣ dx

**Step 3:** Apply again for ∫2xeˣ dx
∫2xeˣ dx = 2xeˣ − 2eˣ + C

**Step 4:** Combine
$$\\int x^2 e^x \\, dx = e^x(x^2 - 2x + 2) + C$$

**Graph insight:** The function x²eˣ grows exponentially for x > 0. A plot would show a local minimum near x = −2.

**Check your understanding:** What rule did we use when we applied integration by parts a second time?
  `,
  quadratic: (q, level) => `
**Topic:** Quadratic Equations · **Level:** ${level}

Using the **quadratic formula**: $x = \\dfrac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$

For x² − 5x + 6 = 0, we have **a=1, b=−5, c=6**

**Step 1:** Compute the discriminant
$$\\Delta = (-5)^2 - 4(1)(6) = 25 - 24 = 1$$

**Step 2:** Find the roots
$$x = \\frac{5 \\pm 1}{2}$$

**Step 3:** Solutions
- x₁ = (5 + 1)/2 = **3**
- x₂ = (5 − 1)/2 = **2**

**Verification:** (x − 2)(x − 3) = x² − 5x + 6 ✓

**Check your understanding:** Can you also solve this by factoring directly?
  `,
};

function classifyTopic(q) {
  q = q.toLowerCase();
  if (/integr|\\int/.test(q)) return 'Integration';
  if (/deriv|differentiat/.test(q)) return 'Differentiation';
  if (/quadratic|x²|x\^2/.test(q)) return 'Quadratic Equations';
  if (/matrix|eigenval|determin/.test(q)) return 'Linear Algebra';
  if (/probabilit|bayes/.test(q)) return 'Probability';
  if (/limit|continu/.test(q)) return 'Calculus — Limits';
  if (/trigon|sin|cos|tan/.test(q)) return 'Trigonometry';
  return 'Mathematics';
}

async function demoAIResponse(typingId, question, level) {
  const q = question.toLowerCase();
  let responseText;
  if (/integr|\\int|parts/.test(q)) responseText = DEMO_RESPONSES.integral(question, level);
  else if (/quadratic|x²|x\^2/.test(q)) responseText = DEMO_RESPONSES.quadratic(question, level);
  else responseText = DEMO_RESPONSES.default(question, level);

  // Simulate streaming delay
  await delay(900);
  removeTypingIndicator(typingId);

  // Detect if there's a formula to show
  const formulaData = q.includes('integr') ? {
    latex: '\\int x^2 e^x \\, dx = e^x(x^2 - 2x + 2) + C',
    name: 'Integration by Parts Result',
    derivationSteps: ['Apply ∫u dv = uv − ∫v du', 'Let u = x², dv = eˣdx', 'Apply twice to reduce'],
    termExplanations: [
      { symbol: 'u', explanation: 'Function to differentiate' },
      { symbol: 'dv', explanation: 'Differential of the function to integrate' },
      { symbol: 'C', explanation: 'Constant of integration' },
    ]
  } : null;

  chatHistory.push({ sender: 'ai', content: responseText });
  appendAIMessage(responseText, null, formulaData);
}

/* ─── Message rendering ──────────────────────────────────────────── */
function appendUserMessage(text, image) {
  const msgs = document.getElementById('chatMessages');
  const initials = (user.name || 'U').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  const div = document.createElement('div');
  div.className = 'chat-message user';
  div.innerHTML = `
    <div class="msg-avatar-wrap">${initials}</div>
    <div class="msg-body">
      <div class="msg-meta"><span class="sender">You</span><span>${timeAgo(new Date())}</span></div>
      ${image ? `<div style="margin-bottom:8px"><img src="${image.base64}" alt="Attached" style="max-width:200px;border-radius:10px;border:1px solid var(--border)"/></div>` : ''}
      <div class="msg-content-bubble">${escapeHtml(text)}</div>
    </div>`;
  msgs.appendChild(div);
  scrollChatToBottom();
}

function appendAIMessage(rawContent, graphData, formulaData) {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'chat-message';
  const msgId = 'msg-' + Date.now();

  // Parse markdown-like content
  const parsed = parseAIContent(rawContent);

  div.innerHTML = `
    <div class="msg-avatar-wrap">∑</div>
    <div class="msg-body">
      <div class="msg-meta">
        <span class="sender">Mathematical AI</span>
        <span>${timeAgo(new Date())}</span>
      </div>
      <div class="msg-content-bubble" id="${msgId}">
        ${parsed}
        ${graphData ? renderGraphBlock(graphData) : ''}
        ${formulaData ? renderFormulaBlock(formulaData) : ''}
      </div>
      <div class="msg-actions-row">
        <button class="msg-act-btn" onclick="likeMsg(this)"><i class="fa-solid fa-thumbs-up"></i> Like</button>
        <button class="msg-act-btn" onclick="copyMsg('${msgId}')"><i class="fa-solid fa-copy"></i> Copy</button>
        <button class="msg-act-btn" onclick="exportMsg('${msgId}')"><i class="fa-solid fa-file-export"></i> Export</button>
        <button class="msg-act-btn" onclick="shareMsg()"><i class="fa-solid fa-share"></i> Share</button>
        <button class="msg-act-btn" onclick="regenerate()"><i class="fa-solid fa-rotate-right"></i> Regenerate</button>
      </div>
    </div>`;
  msgs.appendChild(div);

  // Render KaTeX in the new message
  renderMath(document.getElementById(msgId));
  scrollChatToBottom();
}

function parseAIContent(raw) {
  // Convert simple markdown to HTML
  return raw
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, `<code style="font-family:var(--font-mono);background:rgba(99,102,241,0.1);padding:1px 5px;border-radius:4px;font-size:12px;color:var(--cyan)">$1</code>`)
    .replace(/\$\$(.+?)\$\$/gs, (_, latex) => `<div class="katex-display-wrap">\$\$${latex}\$\$</div>`)
    .replace(/\$(.+?)\$/g, (_, latex) => `$${latex}$`)
    .replace(/\n\*\*Step (\d+)[:\s—-]+(.+?)\*\*/g, (_, n, title) =>
      `<div class="msg-step"><span class="step-num">${n}</span><div><strong>${title}</strong></div></div>`)
    .replace(/\n/g, '<br/>');
}

function renderGraphBlock(graphData) {
  return `
    <div class="msg-graph-block">
      <div class="graph-placeholder">
        <i class="fa-solid fa-chart-line"></i>
        <span>Graph: ${graphData.expression || 'function plot'}</span>
        <small style="color:var(--text-3)">Range: x ∈ [${(graphData.xRange||[-5,5]).join(', ')}]</small>
        <small style="color:var(--text-3)">${graphData.notes || 'Connect Desmos/Plotly for interactive rendering'}</small>
      </div>
    </div>`;
}

function renderFormulaBlock(fd) {
  if (!fd?.latex) return '';
  const safeLatex = fd.latex.replace(/'/g, "\\'");
  return `
    <div class="msg-formula-block">
      <div>$${fd.latex}$</div>
      <button class="formula-view-btn" onclick='openFormulaDrawer(${JSON.stringify(fd)})'>
        View details
      </button>
    </div>`;
}

function appendTypingIndicator() {
  const msgs = document.getElementById('chatMessages');
  const id = 'typing-' + Date.now();
  const div = document.createElement('div');
  div.id = id; div.className = 'typing-indicator';
  div.innerHTML = `
    <div class="msg-avatar-wrap">∑</div>
    <div class="typing-dots">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>`;
  msgs.appendChild(div);
  scrollChatToBottom();
  return id;
}
function removeTypingIndicator(id) {
  document.getElementById(id)?.remove();
}

/* ─── Message actions ────────────────────────────────────────────── */
function likeMsg(btn) {
  btn.classList.toggle('liked');
  btn.innerHTML = btn.classList.contains('liked')
    ? '<i class="fa-solid fa-thumbs-up"></i> Liked!'
    : '<i class="fa-solid fa-thumbs-up"></i> Like';
}
function copyMsg(id) {
  const el = document.getElementById(id);
  navigator.clipboard.writeText(el?.innerText || '');
  showToast('Copied to clipboard!');
}
function exportMsg(id) { showToast('Exporting as PDF…'); }
function shareMsg() { showToast('Share link copied!'); }
function regenerate() {
  const last = chatHistory.filter(m => m.sender === 'user').pop();
  if (last) { startNewChat(); setTimeout(() => prefillAndSend(last.content), 100); }
}

/* ─── KaTeX rendering ────────────────────────────────────────────── */
function renderMath(container) {
  if (!container || typeof renderMathInElement === 'undefined') return;
  try {
    renderMathInElement(container, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false },
      ],
      throwOnError: false,
    });
  } catch (e) { /* silently handle KaTeX errors */ }
}

/* ─── Formula editor ─────────────────────────────────────────────── */
function openFormulaEditor() {
  document.getElementById('formulaModal').style.display = 'flex';
}
window.closeFormulaEditor = () => {
  document.getElementById('formulaModal').style.display = 'none';
};
function previewLatex() {
  const val = document.getElementById('latexInput').value;
  const preview = document.getElementById('latexPreview');
  preview.innerHTML = val ? `$${val}$` : 'Preview will appear here…';
  renderMath(preview);
}
window.insertLatex = (snippet) => {
  const inp = document.getElementById('latexInput');
  inp.value += snippet; inp.focus();
  previewLatex();
};
window.insertFormulaIntoChat = () => {
  const latex = document.getElementById('latexInput').value;
  if (!latex) return;
  const chatInput = document.getElementById('chatInput');
  chatInput.value += (chatInput.value ? ' ' : '') + `$${latex}$`;
  autoGrowTextarea(chatInput);
  document.getElementById('sendBtn').disabled = false;
  closeFormulaEditor();
  chatInput.focus();
};

/* ─── Formula drawer ─────────────────────────────────────────────── */
window.openFormulaDrawer = (fd) => {
  const drawer = document.getElementById('formulaDrawer');
  drawer.style.display = 'flex';
  setText('drawerFormulaName', fd.name || 'Formula');
  const fEl = document.getElementById('drawerFormula');
  fEl.innerHTML = `$${fd.latex}$`;
  renderMath(fEl);
  const dEl = document.getElementById('drawerDerivation');
  if (fd.derivationSteps?.length) {
    dEl.innerHTML = `<div class="drawer-section-title">Derivation</div>` +
      fd.derivationSteps.map((s,i) => `<div class="derivation-step"><span class="step-num">${i+1}</span>${s}</div>`).join('');
  } else { dEl.innerHTML = ''; }
  const tEl = document.getElementById('drawerTerms');
  if (fd.termExplanations?.length || fd.terms?.length) {
    const terms = fd.termExplanations || fd.terms || [];
    tEl.innerHTML = `<div class="drawer-section-title">Symbol glossary</div>` +
      terms.map(t => `<div class="term-row"><span class="term-sym">${t.symbol}</span><span class="term-exp">${t.explanation}</span></div>`).join('');
  } else { tEl.innerHTML = ''; }
};
window.closeFormulaDrawer = () => {
  document.getElementById('formulaDrawer').style.display = 'none';
};

/* ─── Image upload ───────────────────────────────────────────────── */
function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    attachedImage = { base64: ev.target.result, name: file.name };
    document.getElementById('imgPreviewBar').style.display = 'flex';
    document.getElementById('imgPreviewThumb').src = ev.target.result;
    document.getElementById('imgPreviewName').textContent = file.name;
    document.getElementById('sendBtn').disabled = false;
  };
  reader.readAsDataURL(file);
}
window.clearImageAttachment = () => {
  attachedImage = null;
  document.getElementById('imgPreviewBar').style.display = 'none';
  document.getElementById('imageUpload').value = '';
};

/* ─── Recording ──────────────────────────────────────────────────── */
function toggleRecording() {
  if (!isRecording) startRecording();
  else stopRecording();
}
function startRecording() {
  isRecording = true; recSeconds = 0;
  document.getElementById('recordingBar').style.display = 'flex';
  document.getElementById('recordBtn').style.color = 'var(--red)';
  recInterval = setInterval(() => {
    recSeconds++;
    const m = Math.floor(recSeconds / 60), s = recSeconds % 60;
    setText('recTimer', `${m}:${s.toString().padStart(2,'0')}`);
  }, 1000);
}
function stopRecording() {
  if (!isRecording) return;
  isRecording = false;
  clearInterval(recInterval);
  document.getElementById('recordingBar').style.display = 'none';
  document.getElementById('recordBtn').style.color = '';
  addDemoRecording(recSeconds);
  showToast(`Recording saved (${Math.floor(recSeconds/60)}:${(recSeconds%60).toString().padStart(2,'0')})`);
}
window.stopRecording = stopRecording;

/* ─── History ────────────────────────────────────────────────────── */
const DEMO_CHATS = [
  { id:1, title:'Integration by parts — Calculus II', topic:'Calculus', time:'2 hours ago', msgs:8, icon:'📐', fav:false },
  { id:2, title:'Eigenvalues & eigenvectors — Linear Algebra', topic:'Linear Algebra', time:'Yesterday', msgs:12, icon:'🔢', fav:true },
  { id:3, title:'Binomial theorem — expansion methods', topic:'Algebra', time:'2 days ago', msgs:5, icon:'➕', fav:false },
  { id:4, title:'Normal distribution and z-scores', topic:'Statistics', time:'3 days ago', msgs:9, icon:'📊', fav:false },
  { id:5, title:'Proof of the Pythagorean theorem', topic:'Geometry', time:'4 days ago', msgs:7, icon:'📐', fav:true },
  { id:6, title:'Fourier series — basics and convergence', topic:'Calculus', time:'5 days ago', msgs:15, icon:'〰️', fav:false },
  { id:7, title:'Newton\'s method for root finding', topic:'Calculus', time:'1 week ago', msgs:6, icon:'🔍', fav:false },
  { id:8, title:'Permutations and combinations', topic:'Statistics', time:'1 week ago', msgs:4, icon:'🎲', fav:false },
];

function renderHistory() {
  const container = document.getElementById('historyList');
  if (!container) return;
  const query = (document.getElementById('historySearch')?.value || '').toLowerCase();
  const filterBtn = document.querySelector('.filter-btn.active');
  const filter = filterBtn?.dataset.filter || 'all';

  const filtered = DEMO_CHATS.filter(c => {
    const matchQ = !query || c.title.toLowerCase().includes(query);
    const matchF = filter === 'all' ? true : filter === 'favorite' ? c.fav : c.topic === filter;
    return matchQ && matchF;
  });

  container.innerHTML = filtered.length ? filtered.map(c => `
    <div class="history-item" onclick="openHistoryChat(${c.id})">
      <div class="history-topic-icon">${c.icon}</div>
      <div class="history-body">
        <div class="history-title">${c.title}</div>
        <div class="history-meta">
          <span><i class="fa-solid fa-comment"></i> ${c.msgs} messages</span>
          <span><i class="fa-solid fa-tag"></i> ${c.topic}</span>
          <span><i class="fa-regular fa-clock"></i> ${c.time}</span>
        </div>
      </div>
      <div class="history-actions">
        <button class="hist-act ${c.fav ? 'fav' : ''}" onclick="toggleFav(event,${c.id})" title="Favourite">
          <i class="fa-${c.fav ? 'solid' : 'regular'} fa-star"></i>
        </button>
        <button class="hist-act" onclick="exportChat(event,${c.id})" title="Export PDF">
          <i class="fa-solid fa-file-pdf"></i>
        </button>
        <button class="hist-act" onclick="deleteChat(event,${c.id})" title="Delete">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>`).join('') : `<div class="empty-state"><i class="fa-solid fa-clock-rotate-left"></i><h3>No sessions found</h3><p>Try a different search or filter.</p></div>`;
}
window.openHistoryChat = (id) => {
  const c = DEMO_CHATS.find(x => x.id === id);
  if (c) { loadSection('chat'); setTimeout(() => prefillAndSend(c.title), 80); }
};
window.toggleFav = (e, id) => {
  e.stopPropagation();
  const c = DEMO_CHATS.find(x => x.id === id);
  if (c) { c.fav = !c.fav; renderHistory(); showToast(c.fav ? 'Added to favourites' : 'Removed from favourites'); }
};
window.exportChat = (e, id) => { e.stopPropagation(); showToast('Exporting as PDF…'); };
window.deleteChat = (e, id) => {
  e.stopPropagation();
  const idx = DEMO_CHATS.findIndex(x => x.id === id);
  if (idx > -1) { DEMO_CHATS.splice(idx, 1); renderHistory(); showToast('Session deleted'); }
};

/* ─── Formula Library ────────────────────────────────────────────── */
const DEMO_FORMULAS = [
  { latex:'\\int x^2 e^x\\,dx = e^x(x^2-2x+2)+C', name:'Integration by Parts Result', topic:'Calculus', tag:'Integration' },
  { latex:'e^{i\\pi}+1=0', name:"Euler's Identity", topic:'Complex Analysis', tag:'Famous' },
  { latex:'\\frac{d}{dx}[f(g(x))]=f\'(g(x))\\cdot g\'(x)', name:'Chain Rule', topic:'Differentiation', tag:'Calculus' },
  { latex:'\\det(A)=\\sum_{j=1}^n a_{ij}C_{ij}', name:'Cofactor Expansion', topic:'Linear Algebra', tag:'Matrices' },
  { latex:'P(A|B)=\\frac{P(B|A)P(A)}{P(B)}', name:"Bayes' Theorem", topic:'Probability', tag:'Probability' },
  { latex:'x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}', name:'Quadratic Formula', topic:'Algebra', tag:'Algebra' },
  { latex:'\\int_a^b f(x)\\,dx = F(b)-F(a)', name:'Fundamental Theorem of Calculus', topic:'Calculus', tag:'Integration' },
  { latex:'\\nabla^2\\phi=\\frac{\\partial^2\\phi}{\\partial x^2}+\\frac{\\partial^2\\phi}{\\partial y^2}+\\frac{\\partial^2\\phi}{\\partial z^2}', name:'Laplacian Operator', topic:'Vector Calculus', tag:'Engineering' },
];

function renderFormulas() {
  const grid = document.getElementById('formulaGrid');
  if (!grid) return;
  grid.innerHTML = DEMO_FORMULAS.map((f, i) => `
    <div class="formula-card" onclick='openFormulaDrawer(${JSON.stringify({
      ...f,
      derivationSteps: ['Derived from fundamental principles', 'Apply the relevant theorem'],
      termExplanations: [{ symbol: 'C', explanation: 'Constant of integration' }]
    })})'>
      <span class="formula-card-tag">${f.tag}</span>
      <div class="formula-card-math" id="fc-math-${i}">$${f.latex}$</div>
      <div class="formula-card-name">${f.name}</div>
      <div class="formula-card-topic">${f.topic}</div>
    </div>`).join('');
  DEMO_FORMULAS.forEach((_, i) => renderMath(document.getElementById(`fc-math-${i}`)));
}

/* ─── Recordings ─────────────────────────────────────────────────── */
let demoRecordings = [
  { id:1, title:'Integration by Parts Session', topic:'Calculus', duration:'12:34', date:'Today, 2:30 PM' },
  { id:2, title:'Eigenvalues Lecture', topic:'Linear Algebra', duration:'8:47', date:'Yesterday' },
];

function addDemoRecording(secs) {
  const m = Math.floor(secs/60), s = secs%60;
  demoRecordings.unshift({ id: Date.now(), title: 'Recorded session', topic: 'Mathematics', duration: `${m}:${s.toString().padStart(2,'0')}`, date: 'Just now' });
  if (document.getElementById('sec-recordings')?.classList.contains('active')) renderRecordings();
}

function renderRecordings() {
  const grid = document.getElementById('recordingsGrid');
  if (!grid) return;
  grid.innerHTML = demoRecordings.length ? demoRecordings.map(r => `
    <div class="recording-card">
      <div class="recording-thumb">
        <i class="fa-solid fa-circle-play"></i>
        <button class="rec-play-btn" title="Play"><i class="fa-solid fa-play"></i></button>
      </div>
      <div class="recording-info">
        <div class="recording-title">${r.title}</div>
        <div class="recording-meta">
          <span><i class="fa-solid fa-tag"></i> ${r.topic}</span>
          <span><i class="fa-solid fa-clock"></i> ${r.duration}</span>
        </div>
      </div>
      <div class="recording-footer">
        <span style="font-size:11px;color:var(--text-3)">${r.date}</span>
        <button class="rec-dl-btn" onclick="showToast('Downloading recording…')">
          <i class="fa-solid fa-download"></i> Download
        </button>
      </div>
    </div>`).join('') : `<div class="empty-state"><i class="fa-solid fa-circle-play"></i><h3>No recordings yet</h3><p>Start a chat session and hit the record button to save your learning.</p></div>`;
}

/* ─── Analytics ──────────────────────────────────────────────────── */
function renderAnalytics() {
  setTimeout(() => {
    renderWeekChart();
    renderTopicChart();
  }, 100);
}

function renderWeekChart() {
  const canvas = document.getElementById('weekChart');
  if (!canvas || !window.Chart) return;
  if (canvas._chartInstance) canvas._chartInstance.destroy();
  canvas._chartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      datasets: [{
        label: 'Problems solved',
        data: [8, 15, 12, 22, 18, 35, 12],
        backgroundColor: 'rgba(99,102,241,0.6)',
        borderColor: '#6366F1',
        borderWidth: 1,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: '#1E2D45' }, ticks: { color: '#94A3B8' } },
        y: { grid: { color: '#1E2D45' }, ticks: { color: '#94A3B8' }, beginAtZero: true },
      }
    }
  });
}

function renderTopicChart() {
  const canvas = document.getElementById('topicChart');
  if (!canvas || !window.Chart) return;
  if (canvas._chartInstance) canvas._chartInstance.destroy();
  canvas._chartInstance = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Calculus', 'Algebra', 'Linear Algebra', 'Statistics', 'Geometry'],
      datasets: [{
        data: [35, 25, 20, 12, 8],
        backgroundColor: ['#6366F1', '#06B6D4', '#8B5CF6', '#F59E0B', '#10B981'],
        borderColor: '#0D1526',
        borderWidth: 3,
      }]
    },
    options: {
      responsive: true,
      cutout: '65%',
      plugins: {
        legend: { position: 'bottom', labels: { color: '#94A3B8', padding: 16, font: { size: 12 } } }
      }
    }
  });
}

/* ─── News ───────────────────────────────────────────────────────── */
const DEMO_NEWS = [
  { tag:'Research', title:'AI Solves Olympiad-Level Problems at Expert Human Benchmark', summary:'Researchers at Google DeepMind report that their AlphaGeometry model has achieved gold-medal performance on International Mathematical Olympiad geometry problems.', date:'Jun 2025' },
  { tag:'Education', title:'India Plans AI Math Tutors for Rural Secondary Schools', summary:'The Ministry of Education has approved a pilot program deploying AI-powered mathematics tutors in 5,000 rural schools across 12 states.', date:'May 2025' },
  { tag:'Tools', title:'Manim 3.0 Brings Real-Time Math Animation to the Browser', summary:'The popular mathematical animation library used by 3Blue1Brown now supports WebAssembly, enabling smooth in-browser animated visualizations without a Python backend.', date:'Apr 2025' },
  { tag:'Research', title:"Breakthrough in P vs NP? Mathematicians Cautiously Examine New Proof", summary:'A 500-page manuscript claiming to resolve the famous complexity theory question is under peer review by leading theoretical computer scientists.', date:'Mar 2025' },
  { tag:'Education', title:'KaTeX 1.0 Released: Fastest Browser LaTeX Renderer Now Production-Ready', summary:'After 8 years of development, the Khan Academy-originated KaTeX library announces its 1.0 release with full LaTeX support and sub-millisecond render times.', date:'Feb 2025' },
  { tag:'Tools', title:'Wolfram Alpha Launches Real-Time Step-by-Step API', summary:'Wolfram Research has expanded its API to return animated step-by-step solution traces, enabling third-party math tools to integrate visual explanations.', date:'Jan 2025' },
];

function renderNews() {
  const grid = document.getElementById('newsGrid');
  if (!grid) return;
  grid.innerHTML = DEMO_NEWS.map(n => `
    <div class="news-card">
      <span class="news-tag">${n.tag}</span>
      <div class="news-title">${n.title}</div>
      <div class="news-summary">${n.summary}</div>
      <div class="news-meta"><i class="fa-regular fa-calendar"></i> ${n.date}</div>
    </div>`).join('');
}

/* ─── Profile ────────────────────────────────────────────────────── */
function saveProfile() {
  const name = document.getElementById('settingsName')?.value.trim();
  const level = document.getElementById('settingsLevel')?.value;
  if (name) user.name = name;
  if (level) user.level = level;
  localStorage.setItem('mat_user', JSON.stringify(user));
  populateUser();
  showToast('Profile saved!');
}

/* ─── Toast ──────────────────────────────────────────────────────── */
let toastTimeout;
function showToast(msg) {
  const toast = document.getElementById('toast');
  setText('toastMsg', msg);
  toast.style.display = 'flex';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

/* ─── Utilities ──────────────────────────────────────────────────── */
function autoGrowTextarea(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 180) + 'px';
}
function scrollChatToBottom() {
  const msgs = document.getElementById('chatMessages');
  if (msgs) msgs.scrollTop = msgs.scrollHeight;
}
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function timeAgo(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ─── Init ───────────────────────────────────────────────────────── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
