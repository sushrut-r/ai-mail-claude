'use strict';

/* ============================================
   APP.JS — Main Application Controller
   AI Email Assistant
   ============================================ */

// Global app state
const App = {
  currentView: 'view-dashboard',
  currentEmailId: null,
  sidebarCollapsed: false,
  notificationCount: 0,
  tasks: [],
  contacts: [],
  notifications: [],
  demoStep: 0,
  demoRunning: false,
  currentReplyStyle: 'professional',
  currentLang: 'en',
  voiceRate: 1,
};

// ========================
// INITIALIZATION
// ========================
const init = async () => {
  try {
    I18n.init();
    await EmailManager.init();
    setupAuth();
  } catch (err) {
    console.error('Init error:', err);
    UI.showToast('Failed to load application. Please refresh.', 'error');
  }
};

const setupAuth = () => {
  const loggedIn = Storage.get('loggedIn', false);
  if (loggedIn) {
    showApp();
  } else {
    showLanding();
  }
};

const showLanding = () => {
  const landing = document.getElementById('landing-screen');
  const app = document.getElementById('app-screen');
  if (landing) landing.style.display = 'block';
  if (app) app.style.display = 'none';
  setupLandingAnimations();
};

const showApp = () => {
  const landing = document.getElementById('landing-screen');
  const app = document.getElementById('app-screen');
  if (landing) landing.style.display = 'none';
  if (app) { app.style.display = 'grid'; app.classList.add('show'); }
  initApp();
};

const initApp = () => {
  App.tasks = Storage.get('tasks', []);
  App.contacts = Storage.get('contacts', getDefaultContacts());
  App.notifications = Storage.get('notifications', []);
  App.currentLang = I18n.getLang();

  CalendarModule.init();
  setupNavigation();
  setupSidebar();
  setupTopbar();
  setupCommandPalette();
  setupEmailList();
  setupComposer();
  setupAskInbox();
  setupSettings();
  setupNotificationCenter();
  setupLanguageSelector();
  renderDashboard();
  renderEmailList('inbox');
  renderTasks();
  renderContacts();
  renderCalendarView();
  renderAnalytics();
  renderSecurityCenter();
  seedNotifications();
  updateSidebarCounts();
  UI.setupTiltCards();

  UI.showToast(I18n.t('demoMode'), 'info');
};

// ========================
// NAVIGATION
// ========================
const setupNavigation = () => {
  document.querySelectorAll('.nav-item[data-view]').forEach(item => {
    item.addEventListener('click', () => {
      const view = item.dataset.view;
      navigateTo(view);
    });
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigateTo(item.dataset.view); }
    });
  });
};

const navigateTo = (viewId) => {
  App.currentView = viewId;
  UI.showView(viewId);
  closeMobileSidebar();

  // View-specific refresh
  if (viewId === 'view-dashboard') renderDashboard();
  else if (viewId === 'view-analytics') renderAnalytics();
  else if (viewId === 'view-security') renderSecurityCenter();
  else if (viewId === 'view-calendar') renderCalendarView();
  else if (viewId === 'view-tasks') renderTasks();
  else if (viewId === 'view-contacts') renderContacts();
};

// ========================
// SIDEBAR
// ========================
const setupSidebar = () => {
  const sidebar = document.getElementById('sidebar');
  const toggleBtn = document.getElementById('sidebar-toggle');
  const overlay = document.getElementById('sidebar-overlay');
  const mobileBtn = document.getElementById('mobile-menu-btn');

  toggleBtn?.addEventListener('click', () => {
    App.sidebarCollapsed = !App.sidebarCollapsed;
    sidebar?.classList.toggle('collapsed', App.sidebarCollapsed);
    document.querySelector('.app-shell')?.classList.toggle('sidebar-collapsed', App.sidebarCollapsed);
    Storage.set('sidebarCollapsed', App.sidebarCollapsed);
  });

  mobileBtn?.addEventListener('click', () => {
    sidebar?.classList.add('mobile-open');
    overlay?.classList.add('show');
  });

  overlay?.addEventListener('click', closeMobileSidebar);

  // Restore state
  const collapsed = Storage.get('sidebarCollapsed', false);
  if (collapsed) {
    App.sidebarCollapsed = true;
    sidebar?.classList.add('collapsed');
    document.querySelector('.app-shell')?.classList.add('sidebar-collapsed');
  }

  // Compose button
  document.getElementById('sidebar-compose-btn')?.addEventListener('click', openComposer);
};

const closeMobileSidebar = () => {
  document.getElementById('sidebar')?.classList.remove('mobile-open');
  document.getElementById('sidebar-overlay')?.classList.remove('show');
};

// ========================
// TOPBAR
// ========================
const setupTopbar = () => {
  // Search
  const searchInput = document.getElementById('topbar-search');
  const debouncedSearch = Search.createDebouncedSearch((query) => {
    if (query.trim()) {
      const results = EmailManager.search(query);
      renderSearchResults(results, query);
      navigateTo('view-search');
    }
  }, 300);

  searchInput?.addEventListener('input', (e) => {
    debouncedSearch(Security.validateInput(e.target.value, 'search').valid ? e.target.value : '');
  });
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const query = searchInput.value.trim();
      if (query) {
        const results = EmailManager.search(query);
        renderSearchResults(results, query);
        navigateTo('view-search');
      }
    }
  });

  // Notification bell
  document.getElementById('notif-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('notification-dropdown')?.classList.toggle('show');
  });
  document.addEventListener('click', () => {
    document.getElementById('notification-dropdown')?.classList.remove('show');
  });

  // Theme toggle (dark only - demo)
  document.getElementById('theme-btn')?.addEventListener('click', () => {
    UI.showToast('Dark mode is the default premium theme. Light mode coming soon!', 'info');
  });
};

// ========================
// COMMAND PALETTE
// ========================
const setupCommandPalette = () => {
  const overlay = document.getElementById('command-palette-overlay');
  const input = document.getElementById('command-search');
  const list = document.getElementById('command-list');

  const commands = [
    { icon: '✏️', label: 'Compose Email', kbd: 'C', action: openComposer },
    { icon: '🔍', label: 'Search Inbox', kbd: '/', action: () => document.getElementById('topbar-search')?.focus() },
    { icon: '🤖', label: 'Ask AI', kbd: 'A', action: () => { navigateTo('view-ask-inbox'); overlay.classList.remove('show'); } },
    { icon: '📬', label: 'Open Inbox', kbd: 'I', action: () => { navigateTo('view-inbox'); overlay.classList.remove('show'); } },
    { icon: '📊', label: 'Analytics', kbd: '', action: () => { navigateTo('view-analytics'); overlay.classList.remove('show'); } },
    { icon: '📅', label: 'Calendar', kbd: '', action: () => { navigateTo('view-calendar'); overlay.classList.remove('show'); } },
    { icon: '✅', label: 'Tasks', kbd: '', action: () => { navigateTo('view-tasks'); overlay.classList.remove('show'); } },
    { icon: '🔒', label: 'Security Scan', kbd: '', action: () => { navigateTo('view-security'); overlay.classList.remove('show'); } },
    { icon: '⚙️', label: 'Settings', kbd: '', action: () => { navigateTo('view-settings'); overlay.classList.remove('show'); } },
    { icon: '▶', label: 'Run Demo', kbd: 'D', action: () => { overlay.classList.remove('show'); runDemo(); } },
  ];

  const renderCommands = (filter = '') => {
    const filtered = filter ? commands.filter(c => c.label.toLowerCase().includes(filter.toLowerCase())) : commands;
    list.innerHTML = filtered.map((c, i) => `
      <div class="command-item ${i === 0 && filter ? 'focused' : ''}" data-index="${i}" role="option" tabindex="-1">
        <span class="command-item-icon">${c.icon}</span>
        <span class="command-item-label">${Security.escapeForDisplay(c.label)}</span>
        ${c.kbd ? `<kbd class="command-item-kbd">${c.kbd}</kbd>` : ''}
      </div>`).join('');

    list.querySelectorAll('.command-item').forEach((el, i) => {
      el.addEventListener('click', () => { filtered[i]?.action(); overlay.classList.remove('show'); });
    });
  };

  // Open palette
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      overlay.classList.toggle('show');
      if (overlay.classList.contains('show')) { input.value = ''; renderCommands(); input.focus(); }
    }
    if (e.key === 'Escape' && overlay.classList.contains('show')) overlay.classList.remove('show');
  });

  overlay?.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('show'); });
  input?.addEventListener('input', (e) => renderCommands(e.target.value));

  document.getElementById('open-command-btn')?.addEventListener('click', () => {
    overlay.classList.add('show');
    input.value = '';
    renderCommands();
    input.focus();
  });

  renderCommands();
};

// ========================
// EMAIL LIST
// ========================
const setupEmailList = () => {
  const filterBtns = document.querySelectorAll('.email-filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderEmailList(btn.dataset.filter);
    });
  });
};

const renderEmailList = (category = 'inbox') => {
  const container = document.getElementById('email-list');
  if (!container) return;

  UI.showSkeleton(container, 4);

  setTimeout(() => {
    const emails = EmailManager.getByCategory(category);
    if (emails.length === 0) {
      container.innerHTML = UI.emptyState('📭', 'Inbox Clear', "You're all caught up!", `<button class="btn btn-primary" onclick="openComposer()">✏️ Compose Email</button>`);
      return;
    }

    container.innerHTML = `<div role="list">${emails.map(e => UI.buildEmailItem(e)).join('')}</div>`;
    bindEmailItemEvents(container);
    updateSidebarCounts();
  }, 300);
};

const bindEmailItemEvents = (container) => {
  container.querySelectorAll('.email-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('[data-action]')) return;
      openEmail(item.dataset.id);
    });
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') openEmail(item.dataset.id);
    });
  });

  // Quick actions
  container.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const { action, id } = btn.dataset;
      handleEmailAction(action, id, btn);
    });
  });
};

const handleEmailAction = (action, id, btn) => {
  if (action === 'star') {
    const starred = EmailManager.toggleStar(id);
    btn.textContent = starred ? '⭐' : '☆';
    UI.showToast(starred ? 'Email starred' : 'Star removed', 'success');
  } else if (action === 'archive') {
    UI.showToast('Email archived', 'success');
    renderEmailList(App.currentView === 'view-inbox' ? 'inbox' : 'All');
  } else if (action === 'delete') {
    EmailManager.deleteEmail(id);
    renderEmailList(App.currentView === 'view-inbox' ? 'inbox' : 'All');
    UI.showToast('Email deleted', 'success');
  }
  updateSidebarCounts();
};

// ========================
// EMAIL READER
// ========================
const openEmail = (id) => {
  const email = EmailManager.getById(id);
  if (!email) return;

  App.currentEmailId = id;
  EmailManager.setCurrentEmail(id);
  navigateTo('view-email-reader');
  renderEmailReader(email);
};

const renderEmailReader = (email) => {
  const container = document.getElementById('email-reader-content');
  if (!container) return;

  const attachments = email.attachments || [];
  const attachmentsHtml = attachments.map(att => {
    const check = Security.checkAttachment(att);
    return `<div class="email-reader-attachment">
      <span class="attachment-icon">📎</span>
      <div>
        <div class="attachment-name">${Security.escapeForDisplay(att.name)}</div>
        <div class="attachment-size">${Security.escapeForDisplay(att.size)}</div>
      </div>
      <span class="attachment-risk badge ${check.risk === 'high' ? 'badge-danger' : check.risk === 'medium' ? 'badge-warning' : 'badge-success'}">${Security.escapeForDisplay(check.riskLabel)}</span>
      <span class="text-xs text-muted" style="margin-left:auto">${Security.escapeForDisplay(check.reason)}</span>
    </div>`;
  }).join('');

  const phishing = AI.detectPhishing(email);
  const phishingBanner = phishing.level === 'high' ? `
    <div class="phishing-banner" role="alert">
      <div class="phishing-banner-title">⚠️ Potential Phishing Email Detected</div>
      <div class="phishing-reasons">
        ${phishing.reasons.map(r => `<div class="phishing-reason-item">${Security.escapeForDisplay(r)}</div>`).join('')}
      </div>
      <div class="phishing-disclaimer">${Security.escapeForDisplay(phishing.disclaimer)}</div>
    </div>` : '';

  container.innerHTML = `
    ${phishingBanner}
    <div class="email-reader-header">
      <h1 class="email-reader-subject">${Security.escapeForDisplay(email.subject)}</h1>
      <div class="email-reader-meta">
        <div class="email-reader-from">
          <div class="email-reader-avatar" style="background:${UI.getAvatarColor(email.from.name)}">${Security.escapeForDisplay(email.from.avatar || email.from.name.charAt(0))}</div>
          <div>
            <div class="email-reader-sender-name">${Security.escapeForDisplay(email.from.name)}</div>
            <div class="email-reader-sender-email">${Security.escapeForDisplay(email.from.email)}</div>
          </div>
        </div>
        <div class="flex gap-2" style="flex-wrap:wrap">
          <span class="badge badge-neutral">To: ${Security.escapeForDisplay(email.to[0]?.name || 'me')}</span>
          <span class="badge badge-neutral">${new Date(email.timestamp).toLocaleString('en-IN')}</span>
          ${email.priority === 'high' ? '<span class="badge badge-danger">⚡ High Priority</span>' : ''}
        </div>
      </div>
      <div class="email-reader-actions">
        <button class="btn btn-primary btn-sm" onclick="analyzeEmailWithAI('${Security.escapeForDisplay(email.id)}')">🤖 AI Analyze</button>
        <button class="btn btn-secondary btn-sm" onclick="openReplyComposer('${Security.escapeForDisplay(email.id)}')">↩ Reply</button>
        <button class="btn btn-secondary btn-sm" onclick="EmailManager.toggleStar('${Security.escapeForDisplay(email.id)}');UI.showToast('Starred!','success')">⭐ Star</button>
        <button class="btn btn-ghost btn-sm" onclick="EmailManager.moveToSpam('${Security.escapeForDisplay(email.id)}');navigateTo('view-inbox');renderEmailList('inbox')">🚫 Spam</button>
        <button class="btn btn-ghost btn-sm" onclick="EmailManager.deleteEmail('${Security.escapeForDisplay(email.id)}');navigateTo('view-inbox');renderEmailList('inbox')">🗑 Delete</button>
      </div>
    </div>
    <div class="email-reader-body" role="document">${Security.escapeForDisplay(email.body)}</div>
    ${attachmentsHtml ? `<div style="margin-top:8px">${attachmentsHtml}</div>` : ''}`;

  // Clear and reset AI panel
  const aiPanel = document.getElementById('ai-analysis-panel');
  if (aiPanel) {
    aiPanel.innerHTML = `
      <div style="text-align:center;padding:40px 20px;color:var(--text-muted)">
        <div style="font-size:48px;margin-bottom:12px">🤖</div>
        <div style="font-size:var(--text-base);font-weight:700;color:var(--text-secondary)">AI Analysis Ready</div>
        <div style="font-size:var(--text-sm);margin-top:8px">Click "AI Analyze" to get insights about this email</div>
        <button class="btn btn-primary" style="margin-top:20px" onclick="analyzeEmailWithAI('${Security.escapeForDisplay(email.id)}')">🤖 Start AI Analysis</button>
      </div>`;
  }
};

// ========================
// AI ANALYSIS
// ========================
window.analyzeEmailWithAI = async (id) => {
  const email = EmailManager.getById(id);
  if (!email) return;

  const panel = document.getElementById('ai-analysis-panel');
  if (!panel) return;

  UI.showAILoading(panel, I18n.t('analyzing'));
  updateOrbState('analyzing');

  // Simulate AI processing time
  await delay(1200);

  const summary = AI.summarizeEmail(email);
  const priority = AI.detectPriority(email);
  const sentiment = AI.detectSentiment(email);
  const phishing = AI.detectPhishing(email);
  const spam = AI.detectSpam(email);
  const deadline = AI.detectDeadline(email);
  const meeting = AI.detectMeeting(email);
  const replies = AI.generateReply(email, App.currentReplyStyle);
  const tone = AI.analyzeTone(email.body);

  updateOrbState('generating');
  await delay(500);
  updateOrbState('complete');

  panel.innerHTML = buildAIPanel(email, summary, priority, sentiment, phishing, spam, deadline, meeting, replies, tone);

  // Set up reply style buttons
  setupReplyStyleButtons(email);
  setupVoicePanel(email, summary);
  setupSmartReplies(replies);
};

const buildAIPanel = (email, summary, priority, sentiment, phishing, spam, deadline, meeting, replies, tone) => {
  const lang = I18n.getLang();
  return `
    <!-- AI Summary -->
    <div class="ai-panel" id="summary-panel">
      <div class="ai-panel-header">
        <div class="ai-panel-title">
          <div class="ai-orb-container">
            <div class="ai-orb complete" aria-hidden="true"><div class="ai-orb-inner"></div></div>
            <span>🤖 ${I18n.t('aiSummary')}</span>
          </div>
        </div>
        <div class="flex gap-2">
          <span class="badge badge-neutral">📝 ${summary.originalWords} words</span>
          <span class="badge badge-success">⚡ ${summary.savedMinutes}min saved</span>
        </div>
      </div>
      <div class="ai-panel-body ai-result-enter">
        <div class="summary-section">
          <div class="summary-label">${I18n.t('tldr')}</div>
          <div class="summary-content">${Security.escapeForDisplay(summary.tldr)}</div>
        </div>
        <div class="summary-section">
          <div class="summary-label">${I18n.t('keyPoints')}</div>
          <ul class="key-points">${summary.keyPoints.map(p => `<li>${Security.escapeForDisplay(p)}</li>`).join('') || '<li>No specific key points detected.</li>'}</ul>
        </div>
        <div class="grid grid-2 gap-4">
          <div>
            <div class="summary-label">${I18n.t('intent')}</div>
            <div class="badge badge-primary">${Security.escapeForDisplay(summary.mainTopic)}</div>
          </div>
          <div>
            <div class="summary-label">Tone</div>
            <div class="badge badge-neutral">${Security.escapeForDisplay(tone)}</div>
          </div>
        </div>
        ${summary.peopleMentioned.length ? `
          <div class="summary-section" style="margin-top:12px">
            <div class="summary-label">People Mentioned</div>
            <div class="flex gap-2" style="flex-wrap:wrap">${summary.peopleMentioned.map(p => `<span class="tag">${Security.escapeForDisplay(p)}</span>`).join('')}</div>
          </div>` : ''}
        <div style="font-size:var(--text-xs);color:var(--text-muted);margin-top:12px;padding:8px;background:var(--bg-surface-2);border-radius:8px">
          📊 Original: ${summary.originalWords} words → AI Summary: ${summary.summaryWords} words → ${summary.savedMinutes} min saved
        </div>
      </div>
    </div>

    <!-- Priority -->
    <div class="ai-panel">
      <div class="ai-panel-header"><div class="ai-panel-title">⚡ ${I18n.t('priority')}</div></div>
      <div class="ai-panel-body ai-result-enter">${UI.buildPriorityDisplay(priority)}</div>
    </div>

    <!-- Sentiment -->
    <div class="ai-panel">
      <div class="ai-panel-header"><div class="ai-panel-title">💭 ${I18n.t('sentiment')}</div></div>
      <div class="ai-panel-body ai-result-enter">${UI.buildSentimentDisplay(sentiment)}</div>
    </div>

    ${deadline ? `
    <!-- Deadline -->
    <div class="ai-panel">
      <div class="ai-panel-header"><div class="ai-panel-title">📅 ${I18n.t('deadlineDetected')}</div></div>
      <div class="ai-panel-body ai-result-enter">
        <div class="deadline-banner">
          <div class="deadline-icon">📅</div>
          <div class="deadline-info">
            <div class="deadline-label">Deadline Detected${deadline.uncertain ? ' (Uncertain)' : ''}</div>
            <div class="deadline-title">${Security.escapeForDisplay(email.subject.slice(0, 50))}</div>
            <div class="deadline-date">${Security.escapeForDisplay(deadline.primaryDate)}${deadline.primaryTime ? ' at ' + deadline.primaryTime : ''}</div>
          </div>
          <button class="btn btn-sm btn-primary" onclick="addDeadlineAsTask('${Security.escapeForDisplay(email.id)}')">${I18n.t('createReminder')}</button>
        </div>
        ${deadline.dates.length > 1 ? `<div class="text-xs text-muted">All dates: ${deadline.dates.map(d => Security.escapeForDisplay(d)).join(', ')}</div>` : ''}
      </div>
    </div>` : ''}

    ${meeting ? `
    <!-- Meeting -->
    <div class="ai-panel">
      <div class="ai-panel-header"><div class="ai-panel-title">🗓 ${I18n.t('meetingDetected')}</div></div>
      <div class="ai-panel-body ai-result-enter">
        <div class="meeting-card">
          <div class="meeting-title">${Security.escapeForDisplay(meeting.title)}</div>
          <div class="meeting-details">
            ${meeting.date ? `<div class="meeting-detail-label">Date</div><div class="meeting-detail-value">${Security.escapeForDisplay(meeting.date)}</div>` : ''}
            ${meeting.time ? `<div class="meeting-detail-label">Time</div><div class="meeting-detail-value">${Security.escapeForDisplay(meeting.time)}</div>` : ''}
            <div class="meeting-detail-label">Location</div>
            <div class="meeting-detail-value">${Security.escapeForDisplay(meeting.location)}</div>
            ${meeting.link ? `<div class="meeting-detail-label">Link</div><div class="meeting-detail-value"><a href="#" onclick="return false;" style="color:var(--color-primary-light)">${Security.escapeForDisplay(meeting.link.slice(0, 50))}</a></div>` : ''}
          </div>
          <div class="flex gap-2" style="margin-top:12px">
            <button class="btn btn-sm btn-primary" onclick="addMeetingToCalendar('${Security.escapeForDisplay(email.id)}')">${I18n.t('addToCalendar')}</button>
          </div>
        </div>
      </div>
    </div>` : ''}

    <!-- Action Items -->
    <div class="ai-panel">
      <div class="ai-panel-header"><div class="ai-panel-title">✅ ${I18n.t('actionItems')}</div></div>
      <div class="ai-panel-body ai-result-enter" id="action-items-panel">
        ${summary.actions.length > 0 ? summary.actions.map((action, i) =>
          `<div class="task-item">
            <div class="task-checkbox" onclick="this.classList.toggle('checked');this.innerHTML=this.classList.contains('checked')?'✓':''" role="checkbox" aria-checked="false" tabindex="0"></div>
            <div class="task-body">
              <div class="task-title">${Security.escapeForDisplay(action)}</div>
            </div>
            <button class="btn btn-sm btn-ghost" onclick="addActionAsTask('${Security.escapeForDisplay(email.id)}', ${i})">+ Task</button>
          </div>`).join('') : '<div class="text-sm text-muted">No specific action items detected.</div>'}
      </div>
    </div>

    <!-- Security -->
    <div class="ai-panel">
      <div class="ai-panel-header"><div class="ai-panel-title">🔒 ${I18n.t('security')}</div></div>
      <div class="ai-panel-body ai-result-enter">
        <div style="margin-bottom:12px">
          <div class="summary-label">Phishing Analysis</div>
          ${UI.buildPhishingDisplay(phishing)}
        </div>
        <div>
          <div class="summary-label">Spam Analysis</div>
          <div style="padding:12px;background:var(--bg-surface-2);border-radius:var(--radius-lg)">
            <div style="font-weight:700;margin-bottom:6px">${Security.escapeForDisplay(spam.label)}</div>
            <div class="text-xs text-muted">Probability: ${spam.probability}%</div>
            <div class="progress-bar" style="margin-top:6px">
              <div class="progress-fill ${spam.probability > 60 ? 'danger' : spam.probability > 25 ? 'warning' : 'success'}" style="width:${spam.probability}%"></div>
            </div>
            ${spam.reasons.length ? `<div class="text-xs text-muted" style="margin-top:8px">${spam.reasons.map(r => Security.escapeForDisplay(r)).join(' · ')}</div>` : ''}
          </div>
        </div>
        ${checkLinksInEmail(email)}
      </div>
    </div>

    <!-- Smart Replies -->
    <div class="ai-panel" id="smart-replies-panel">
      <div class="ai-panel-header"><div class="ai-panel-title">↩ ${I18n.t('smartReply')}</div></div>
      <div class="ai-panel-body">
        <div class="reply-style-bar" role="group" aria-label="Reply style">
          ${['Professional','Friendly','Formal','Casual','Concise','Detailed','Positive','Apologetic'].map(s =>
            `<button class="reply-style-btn ${s.toLowerCase() === App.currentReplyStyle ? 'active' : ''}" 
                     data-style="${s.toLowerCase()}">${Security.escapeForDisplay(s)}</button>`).join('')}
        </div>
        <div id="reply-cards-container">
          ${replies.map(r => buildReplyCard(r)).join('')}
        </div>
      </div>
    </div>

    <!-- Voice Summary -->
    <div class="ai-panel">
      <div class="ai-panel-header"><div class="ai-panel-title">🔊 ${I18n.t('readSummary')}</div></div>
      <div class="ai-panel-body">
        <div class="voice-panel" id="voice-panel-section">
          ${Voice.isSupported() ? `
          <div style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:12px">
            AI will read the summary aloud in your selected language.
          </div>
          <div class="voice-waveform" id="voice-waveform">
            ${Array(12).fill(0).map((_, i) => `<div class="voice-bar" style="height:${4 + Math.sin(i * 0.8) * 8}px"></div>`).join('')}
          </div>
          <div class="voice-controls">
            <button class="btn btn-primary btn-sm" id="voice-play-btn" onclick="playVoiceSummary('${Security.escapeForDisplay(email.id)}')">▶ ${I18n.t('play')}</button>
            <button class="btn btn-secondary btn-sm" id="voice-pause-btn" onclick="Voice.pause()" disabled>⏸ ${I18n.t('pause')}</button>
            <button class="btn btn-ghost btn-sm" id="voice-stop-btn" onclick="Voice.stop();document.getElementById('voice-panel-section')?.classList.remove('playing')" disabled>⏹ ${I18n.t('stop')}</button>
            <div class="voice-speed-btns">
              <button class="voice-speed-btn" onclick="setVoiceRate(0.75,'slow')">Slow</button>
              <button class="voice-speed-btn active" onclick="setVoiceRate(1,'normal')">Normal</button>
              <button class="voice-speed-btn" onclick="setVoiceRate(1.5,'fast')">Fast</button>
            </div>
          </div>` : '<div class="text-sm text-muted">Voice synthesis is not supported in your browser. Please use a modern browser like Chrome, Edge, or Safari.</div>'}
        </div>
      </div>
    </div>`;
};

const checkLinksInEmail = (email) => {
  const linkCheck = Security.checkLinks(email.body);
  if (!linkCheck.hasLinks) return '';
  return `<div style="margin-top:12px">
    <div class="summary-label">Link Analysis</div>
    <div style="padding:12px;background:var(--bg-surface-2);border-radius:var(--radius-lg)">
      <div class="text-xs text-muted">Found ${linkCheck.urls.length} link(s)</div>
      ${linkCheck.suspicious.length > 0 ? `
        <div style="margin-top:8px;color:var(--text-danger);font-size:var(--text-xs);font-weight:700">⚠ ${linkCheck.suspicious.length} suspicious link(s) detected</div>
        ${linkCheck.suspicious.map(l => `<div class="text-xs text-muted" style="margin-top:4px">• ${Security.escapeForDisplay(l.domain)}: ${Security.escapeForDisplay(l.reason)}</div>`).join('')}
      ` : '<div class="text-xs" style="color:var(--text-success);margin-top:4px">🟢 No suspicious links detected</div>'}
    </div>
  </div>`;
};

const buildReplyCard = (reply) => {
  return `<div class="reply-card">
    <div class="reply-card-type">${Security.escapeForDisplay(reply.type)}</div>
    <div class="reply-card-text">${Security.escapeForDisplay(reply.text)}</div>
    <div class="reply-card-actions">
      <button class="btn btn-sm btn-primary" onclick="useReply(this)">${I18n.t('useReply')}</button>
      <button class="btn btn-sm btn-secondary" onclick="copyReply(this)">${I18n.t('copy')}</button>
    </div>
  </div>`;
};

const setupReplyStyleButtons = (email) => {
  document.querySelectorAll('.reply-style-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.reply-style-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      App.currentReplyStyle = btn.dataset.style;

      const container = document.getElementById('reply-cards-container');
      if (!container) return;
      UI.showAILoading(container, I18n.t('generating'));

      await delay(700);
      const updatedReplies = AI.generateReply(email, App.currentReplyStyle);
      container.innerHTML = updatedReplies.map(r => buildReplyCard(r)).join('');
    });
  });
};

const setupSmartReplies = (replies) => {};

const setupVoicePanel = (email, summary) => {};

window.playVoiceSummary = (id) => {
  const email = EmailManager.getById(id);
  if (!email) return;
  const voiceText = AI.generateVoiceSummary(email);
  const panel = document.getElementById('voice-panel-section');
  const playBtn = document.getElementById('voice-play-btn');
  const pauseBtn = document.getElementById('voice-pause-btn');
  const stopBtn = document.getElementById('voice-stop-btn');

  Voice.speak(voiceText, {
    rate: App.voiceRate,
    onStart: () => {
      panel?.classList.add('playing');
      if (playBtn) playBtn.disabled = true;
      if (pauseBtn) pauseBtn.disabled = false;
      if (stopBtn) stopBtn.disabled = false;
    },
    onEnd: () => {
      panel?.classList.remove('playing');
      if (playBtn) { playBtn.disabled = false; playBtn.textContent = '▶ ' + I18n.t('play'); }
      if (pauseBtn) pauseBtn.disabled = true;
      if (stopBtn) stopBtn.disabled = true;
    }
  });
};

window.setVoiceRate = (rate, name) => {
  App.voiceRate = rate;
  document.querySelectorAll('.voice-speed-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.voice-speed-btn').forEach(b => {
    if (b.textContent.toLowerCase() === name) b.classList.add('active');
  });
  Voice.setRate(rate);
};

window.useReply = (btn) => {
  const text = btn.closest('.reply-card').querySelector('.reply-card-text').textContent;
  openComposer({ body: text });
  UI.showToast('Reply loaded in composer', 'success');
};

window.copyReply = (btn) => {
  const text = btn.closest('.reply-card').querySelector('.reply-card-text').textContent;
  navigator.clipboard?.writeText(text).then(() => UI.showToast('Copied to clipboard!', 'success'))
    .catch(() => UI.showToast('Copy failed. Please copy manually.', 'error'));
};

window.addDeadlineAsTask = (emailId) => {
  const email = EmailManager.getById(emailId);
  if (!email) return;
  const deadline = AI.detectDeadline(email);
  addTask({
    title: 'Deadline: ' + email.subject.slice(0, 50),
    deadline: deadline?.primaryDate || '',
    source: email.id,
    priority: 'high',
  });
};

window.addMeetingToCalendar = (emailId) => {
  const email = EmailManager.getById(emailId);
  if (!email) return;
  const meeting = AI.detectMeeting(email);
  if (meeting) {
    CalendarModule.addEvent({
      id: 'cal_' + Date.now(),
      title: meeting.title,
      date: meeting.date,
      time: meeting.time,
      type: 'meeting',
      color: 'var(--color-primary)',
      sourceId: emailId,
    });
    UI.showToast('Meeting added to calendar!', 'success');
  }
};

window.addActionAsTask = (emailId, index) => {
  const email = EmailManager.getById(emailId);
  if (!email) return;
  const actions = AI.extractActionItems(email.body);
  if (actions[index]) {
    addTask({ title: actions[index], source: emailId, priority: email.priority });
    UI.showToast('Task added!', 'success');
  }
};

window.openReplyComposer = (emailId) => {
  const email = EmailManager.getById(emailId);
  if (!email) return;
  openComposer({ to: email.from.email, subject: 'Re: ' + email.subject, replyTo: email });
};

// ========================
// COMPOSER
// ========================
const setupComposer = () => {
  const modal = document.getElementById('composer-modal');

  document.getElementById('composer-close')?.addEventListener('click', () => UI.closeModal('composer-modal'));
  document.getElementById('composer-cancel')?.addEventListener('click', () => {
    saveDraft();
    UI.closeModal('composer-modal');
  });

  // AI actions
  document.getElementById('composer-ai-generate')?.addEventListener('click', generateComposerContent);
  document.getElementById('composer-ai-improve')?.addEventListener('click', improveComposerContent);
  document.getElementById('composer-ai-subject')?.addEventListener('click', generateComposerSubject);
  document.getElementById('composer-ai-analyze')?.addEventListener('click', analyzeComposerWriting);

  // Tone buttons
  document.querySelectorAll('.composer-tone-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.composer-tone-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Send button
  document.getElementById('composer-send')?.addEventListener('click', sendEmail);

  // Sensitive info detection
  const bodyArea = document.getElementById('composer-body');
  const debouncedSensitiveCheck = Search.createDebouncedSearch((text) => {
    const issues = AI.detectSensitiveInfo(text);
    const warningEl = document.getElementById('sensitive-warning');
    if (issues.length > 0 && warningEl) {
      warningEl.innerHTML = `<div class="sensitive-warning">
        <div class="sensitive-warning-title">${I18n.t('sensitiveWarning')}</div>
        <div class="sensitive-items">${issues.map(i => `<div class="sensitive-item">${Security.escapeForDisplay(i)}</div>`).join('')}</div>
        <div style="margin-top:8px;display:flex;gap:8px">
          <button class="btn btn-sm btn-warning" onclick="document.getElementById('sensitive-warning').innerHTML=''">Review</button>
          <button class="btn btn-sm btn-ghost" onclick="document.getElementById('sensitive-warning').innerHTML=''">Dismiss</button>
        </div>
      </div>`;
    } else if (warningEl) {
      warningEl.innerHTML = '';
    }
  }, 500);

  bodyArea?.addEventListener('input', (e) => debouncedSensitiveCheck(e.target.value));
};

window.openComposer = (opts = {}) => {
  const { to = '', subject = '', body = '', replyTo = null } = opts;
  document.getElementById('composer-to').value = to;
  document.getElementById('composer-subject').value = subject;
  document.getElementById('composer-body').value = body;
  document.getElementById('writing-analysis-result').innerHTML = '';
  document.getElementById('subject-suggestions').style.display = 'none';
  document.getElementById('sensitive-warning').innerHTML = '';
  UI.openModal('composer-modal');
};

const saveDraft = () => {
  const draft = {
    id: 'draft_' + Date.now(),
    to: document.getElementById('composer-to')?.value,
    subject: document.getElementById('composer-subject')?.value,
    body: document.getElementById('composer-body')?.value,
    savedAt: new Date().toISOString(),
  };
  const drafts = Storage.get('drafts', []);
  drafts.push(draft);
  Storage.set('drafts', drafts);
  UI.showToast('Draft saved!', 'success');
};

const generateComposerContent = async () => {
  const to = document.getElementById('composer-to')?.value || 'the recipient';
  const subject = document.getElementById('composer-subject')?.value || '';
  const body = document.getElementById('composer-body');
  const tone = document.querySelector('.composer-tone-btn.active')?.dataset?.tone || 'professional';

  if (!body) return;
  const original = body.value;
  body.value = I18n.t('generating');
  body.disabled = true;

  await delay(900);
  const generated = AI.generateEmail({ to, subject, tone, length: 'medium', context: original });
  body.value = generated;
  body.disabled = false;
  UI.showToast('Email generated!', 'success');
};

const improveComposerContent = async () => {
  const body = document.getElementById('composer-body');
  if (!body || !body.value.trim()) { UI.showToast('Write some content first!', 'warning'); return; }
  const tone = document.querySelector('.composer-tone-btn.active')?.dataset?.tone || 'professional';
  body.disabled = true;
  await delay(700);
  body.value = AI.improveEmail(body.value, tone);
  body.disabled = false;
  UI.showToast('Email improved!', 'success');
};

const generateComposerSubject = async () => {
  const body = document.getElementById('composer-body')?.value || '';
  const suggestionsEl = document.getElementById('subject-suggestions');
  if (!suggestionsEl) return;
  if (!body.trim()) { UI.showToast('Write the email body first!', 'warning'); return; }

  suggestionsEl.style.display = 'block';
  suggestionsEl.innerHTML = '<div class="text-sm text-muted">Generating subjects...</div>';

  await delay(600);
  const subjects = AI.generateSubject(body);
  suggestionsEl.innerHTML = `
    <div class="summary-label" style="margin-bottom:8px">${I18n.t('subjectSuggestions')}</div>
    ${subjects.map((s, i) => `
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;padding:8px;background:var(--bg-surface-2);border-radius:var(--radius-lg);font-size:var(--text-sm)">
        <span style="flex:1">${Security.escapeForDisplay(s)}</span>
        <button class="btn btn-sm btn-ghost" onclick="document.getElementById('composer-subject').value='${s.replace(/'/g, "\\'")}';document.getElementById('subject-suggestions').style.display='none'">Use</button>
      </div>`).join('')}`;
};

const analyzeComposerWriting = async () => {
  const body = document.getElementById('composer-body')?.value || '';
  const resultEl = document.getElementById('writing-analysis-result');
  if (!resultEl) return;
  if (!body.trim()) { UI.showToast('Write some content first!', 'warning'); return; }

  resultEl.innerHTML = '<div class="text-sm text-muted">Analyzing writing...</div>';
  await delay(600);

  const scores = AI.analyzeWriting(body);
  resultEl.innerHTML = `<div style="margin-top:12px;padding:16px;background:var(--bg-surface-2);border-radius:var(--radius-xl)"><div class="summary-label" style="margin-bottom:12px">${I18n.t('writingScore')}</div>${UI.buildWritingAnalysis(scores)}</div>`;
};

const sendEmail = () => {
  const to = document.getElementById('composer-to')?.value.trim();
  const subject = document.getElementById('composer-subject')?.value.trim();
  const body = document.getElementById('composer-body')?.value.trim();

  const toValidation = Security.validateInput(to, 'email');
  if (!toValidation.valid) { UI.showToast(toValidation.msg, 'warning'); return; }
  if (!subject) { UI.showToast('Please add a subject', 'warning'); return; }
  if (!body) { UI.showToast('Please write the email body', 'warning'); return; }

  EmailManager.addEmail({ from: { name: 'Student', email: 'student@college.edu', avatar: 'ST' }, to: [{ name: to, email: to }], subject, body, category: 'Sent' });
  UI.closeModal('composer-modal');
  UI.showToast('Email sent (Demo Mode — not actually sent)', 'success');
  addNotification({ icon: '📤', text: `Email sent to ${to}`, type: 'success' });
};

// ========================
// TASKS
// ========================
const addTask = (taskData) => {
  const task = {
    id: 'task_' + Date.now(),
    title: taskData.title || '',
    deadline: taskData.deadline || '',
    priority: taskData.priority || 'medium',
    source: taskData.source || '',
    completed: false,
    createdAt: new Date().toISOString(),
  };
  App.tasks.push(task);
  Storage.set('tasks', App.tasks);
  renderTasks();
  addNotification({ icon: '✅', text: 'Task added: ' + task.title.slice(0, 40), type: 'info' });
};

const renderTasks = () => {
  const container = document.getElementById('tasks-list');
  if (!container) return;

  if (App.tasks.length === 0) {
    container.innerHTML = UI.emptyState('✅', 'No Tasks', 'Your action list is clear.', `<button class="btn btn-primary" onclick="openAddTaskModal()">+ Add Task</button>`);
    return;
  }

  container.innerHTML = App.tasks.map(task => `
    <div class="task-item ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
      <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
           onclick="toggleTask('${task.id}')"
           role="checkbox" aria-checked="${task.completed}" tabindex="0"
           aria-label="Mark task ${task.completed ? 'incomplete' : 'complete'}">
        ${task.completed ? '✓' : ''}
      </div>
      <div class="task-body">
        <div class="task-title">${Security.escapeForDisplay(task.title)}</div>
        ${task.deadline ? `<div class="task-deadline">📅 ${Security.escapeForDisplay(task.deadline)}</div>` : ''}
        ${task.source ? `<div class="task-source">From email #${Security.escapeForDisplay(task.source)}</div>` : ''}
        <div class="flex gap-2" style="margin-top:4px">
          <span class="badge ${task.priority === 'high' ? 'badge-danger' : task.priority === 'medium' ? 'badge-warning' : 'badge-neutral'}">${Security.escapeForDisplay(task.priority)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn btn-sm btn-ghost" onclick="deleteTask('${task.id}')" aria-label="Delete task">🗑</button>
      </div>
    </div>`).join('');
};

window.toggleTask = (id) => {
  const task = App.tasks.find(t => t.id === id);
  if (task) { task.completed = !task.completed; Storage.set('tasks', App.tasks); renderTasks(); }
};

window.deleteTask = (id) => {
  App.tasks = App.tasks.filter(t => t.id !== id);
  Storage.set('tasks', App.tasks);
  renderTasks();
  UI.showToast('Task deleted', 'success');
};

window.openAddTaskModal = () => {
  const title = prompt('Task title:');
  if (title) {
    const deadline = prompt('Deadline (optional):');
    addTask({ title, deadline: deadline || '' });
    UI.showToast('Task added!', 'success');
  }
};

// ========================
// CONTACTS
// ========================
const getDefaultContacts = () => {
  const emails = EmailManager.getAll();
  const seen = new Set();
  return emails.map(e => ({
    id: 'contact_' + e.id,
    name: e.from.name,
    email: e.from.email,
    avatar: e.from.avatar || e.from.name.charAt(0),
    organization: e.from.email.split('@')[1]?.split('.')[0] || '',
    lastContacted: e.timestamp,
    emailCount: 1,
  })).filter(c => { if (seen.has(c.email)) return false; seen.add(c.email); return true; });
};

const renderContacts = () => {
  const container = document.getElementById('contacts-list');
  if (!container) return;

  if (App.contacts.length === 0) {
    container.innerHTML = UI.emptyState('👥', 'No Contacts', 'Contacts from your emails will appear here.');
    return;
  }

  container.innerHTML = App.contacts.map(c => `
    <div class="contact-card">
      <div class="contact-avatar" style="background:${UI.getAvatarColor(c.name)}">${Security.escapeForDisplay(c.avatar || c.name.charAt(0))}</div>
      <div style="flex:1;min-width:0">
        <div class="contact-name">${Security.escapeForDisplay(c.name)}</div>
        <div class="contact-email">${Security.escapeForDisplay(c.email)}</div>
        ${c.organization ? `<div class="contact-org">${Security.escapeForDisplay(c.organization)}</div>` : ''}
      </div>
      <div class="contact-actions">
        <button class="btn btn-sm btn-primary" onclick="openComposer({to:'${c.email}'})" aria-label="Compose email to ${Security.escapeForDisplay(c.name)}">✏️</button>
      </div>
    </div>`).join('');
};

// ========================
// DASHBOARD
// ========================
const renderDashboard = () => {
  const stats = EmailManager.getStats();
  const emails = EmailManager.getAll();

  // Update stat cards
  const setCount = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setCount('dash-unread-count', stats.unread);
  setCount('dash-high-count', stats.priorityBreakdown.high);
  setCount('dash-tasks-count', App.tasks.filter(t => !t.completed).length);
  setCount('dash-threats-count', stats.security.phishing + stats.security.spam);

  // Impact numbers
  setCount('impact-analyzed', stats.total);
  setCount('impact-important', stats.priorityBreakdown.high);
  setCount('impact-tasks', App.tasks.length);
  setCount('impact-threats', stats.security.phishing + stats.security.spam);
  setCount('impact-time', Math.round(stats.total * 2.5));

  // Render mini inbox
  renderMiniInbox(emails);

  // Render upcoming deadlines
  renderUpcomingDeadlines(emails);

  // Render recent activity
  renderRecentActivity(emails);

  // Security score
  renderDashboardSecurity(emails);
};

const renderMiniInbox = (emails) => {
  const container = document.getElementById('mini-inbox-list');
  if (!container) return;
  const top = emails.filter(e => !e.isRead).slice(0, 5);
  if (top.length === 0) {
    container.innerHTML = '<div class="inbox-mini-item"><div class="text-xs text-muted">All caught up! 🎉</div></div>';
    return;
  }
  container.innerHTML = top.map(e => `
    <div class="inbox-mini-item" onclick="openEmail('${e.id}')" role="button" tabindex="0" aria-label="Open: ${Security.escapeForDisplay(e.subject)}">
      <div class="inbox-mini-avatar" style="background:${UI.getAvatarColor(e.from.name)}">${Security.escapeForDisplay(e.from.avatar || e.from.name.charAt(0))}</div>
      <div style="flex:1;min-width:0">
        <div class="inbox-mini-subject">${Security.escapeForDisplay(e.subject)}</div>
        <div class="inbox-mini-sender">${Security.escapeForDisplay(e.from.name)} · ${EmailManager.formatTime(e.timestamp)}</div>
      </div>
      ${e.priority === 'high' ? '<span class="priority-dot high"></span>' : ''}
    </div>`).join('');
};

const renderUpcomingDeadlines = (emails) => {
  const container = document.getElementById('upcoming-deadlines-list');
  if (!container) return;

  const withDeadlines = emails.filter(e => AI.detectDeadline(e));
  if (withDeadlines.length === 0) {
    container.innerHTML = '<div class="text-sm text-muted" style="padding:12px">No upcoming deadlines detected.</div>';
    return;
  }
  container.innerHTML = withDeadlines.slice(0, 4).map(e => {
    const d = AI.detectDeadline(e);
    return `<div class="deadline-banner" style="margin-bottom:8px" onclick="openEmail('${e.id}')" role="button" tabindex="0">
      <div class="deadline-icon">📅</div>
      <div class="deadline-info">
        <div class="deadline-label">Deadline</div>
        <div class="deadline-title">${Security.escapeForDisplay(e.subject.slice(0, 45))}</div>
        <div class="deadline-date">${Security.escapeForDisplay(d.primaryDate)}</div>
      </div>
    </div>`;
  }).join('');
};

const renderRecentActivity = (emails) => {
  const container = document.getElementById('recent-activity-list');
  if (!container) return;
  container.innerHTML = emails.slice(0, 6).map(e => `
    <div class="flex items-center gap-3" style="padding:8px 0;border-bottom:1px solid var(--border-subtle)">
      <div class="email-avatar" style="width:32px;height:32px;font-size:11px;background:${UI.getAvatarColor(e.from.name)}">${Security.escapeForDisplay(e.from.avatar || e.from.name.charAt(0))}</div>
      <div style="flex:1;min-width:0">
        <div class="text-xs font-weight-600">${Security.escapeForDisplay(e.subject.slice(0, 50))}</div>
        <div class="text-xs text-muted">${Security.escapeForDisplay(e.from.name)}</div>
      </div>
      <div class="text-xs text-muted">${EmailManager.formatTime(e.timestamp)}</div>
    </div>`).join('');
};

const renderDashboardSecurity = (emails) => {
  const container = document.getElementById('dash-security-score');
  if (!container) return;
  const sec = Security.getInboxSecurityScore(emails);
  const color = sec.score >= 75 ? 'var(--color-success)' : sec.score >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';
  container.innerHTML = `
    <div style="display:flex;align-items:center;gap:16px">
      <div style="text-align:center">
        <div style="font-size:var(--text-4xl);font-weight:900;color:${color}">${sec.score}</div>
        <div class="text-xs text-muted">Security Score</div>
        <div class="badge" style="background:${color}1a;color:${color};border:1px solid ${color}44;margin-top:4px">${sec.grade} — ${sec.label}</div>
      </div>
      <div style="flex:1">
        <div class="text-xs text-muted" style="margin-bottom:8px">Inbox Security</div>
        <div class="progress-bar"><div class="progress-fill" style="width:${sec.score}%;background:${color}"></div></div>
        <div class="text-xs text-muted" style="margin-top:6px">${sec.phishingCount} phishing · ${sec.spamCount} spam · ${sec.suspiciousCount} suspicious</div>
      </div>
    </div>`;
};

// ========================
// ASK MY INBOX
// ========================
const setupAskInbox = () => {
  const input = document.getElementById('ask-inbox-input');
  const btn = document.getElementById('ask-inbox-btn');
  const result = document.getElementById('ask-inbox-result');

  const quickQuestions = [
    'Which emails are unread?',
    'What are my deadlines?',
    'Are there any suspicious emails?',
    'Which emails need a reply?',
    'What meetings do I have?',
    'Show emails from Rahul',
    'Find urgent emails',
    'Summarize my inbox',
  ];

  // Render quick questions
  const quickContainer = document.getElementById('ask-quick-questions');
  if (quickContainer) {
    quickContainer.innerHTML = quickQuestions.map(q => `
      <button class="ai-quick-btn" onclick="setAskQuestion('${q.replace(/'/g, "\\'")}')">
        <span>💬</span> ${Security.escapeForDisplay(q)}
      </button>`).join('');
  }

  const runQuery = async () => {
    const query = input?.value.trim();
    if (!query) { UI.showToast('Please enter a question', 'warning'); return; }

    const validation = Security.validateInput(query, 'search');
    if (!validation.valid) { UI.showToast(validation.msg, 'warning'); return; }

    if (result) {
      UI.showAILoading(result, I18n.t('analyzing'));
      result.style.display = 'block';
    }

    await delay(800);

    const emails = EmailManager.getAll();
    const { answer, sources } = AI.askInbox(query, emails);

    if (result) {
      result.innerHTML = `
        <div class="ai-orb-container" style="margin-bottom:12px">
          <div class="ai-orb complete"><div class="ai-orb-inner"></div></div>
          <div class="ai-orb-state-label">AI Response</div>
        </div>
        <div class="ask-inbox-answer">${Security.escapeForDisplay(answer)}</div>
        ${sources.length > 0 ? `
          <div class="ask-inbox-sources">
            <div class="summary-label" style="margin-bottom:8px">Related Emails</div>
            ${sources.slice(0, 5).map(e => `
              <div class="ask-source-item" onclick="openEmail('${e.id}')" role="button" tabindex="0">
                <span>${Security.escapeForDisplay(e.from.avatar || '📧')}</span>
                <span style="flex:1">${Security.escapeForDisplay(e.subject.slice(0, 60))}</span>
                <span class="text-xs text-muted">${Security.escapeForDisplay(e.from.name)}</span>
              </div>`).join('')}
          </div>` : ''}
        <div style="font-size:var(--text-xs);color:var(--text-muted);margin-top:12px">🔒 AI responses are based only on your demo inbox data.</div>`;
    }
  };

  btn?.addEventListener('click', runQuery);
  input?.addEventListener('keydown', (e) => { if (e.key === 'Enter') runQuery(); });
};

window.setAskQuestion = (q) => {
  const input = document.getElementById('ask-inbox-input');
  if (input) { input.value = q; input.focus(); }
};

// ========================
// ANALYTICS
// ========================
const renderAnalytics = () => {
  const emails = EmailManager.getAll();
  const data = Analytics.getAnalyticsData(emails);

  // Bar chart — emails per day
  Analytics.drawBarChart(document.getElementById('emails-per-day-chart'), {
    labels: data.last7Days,
    values: data.emailsPerDay,
  });

  // Donut — category
  const categoryColors = {
    'Work': '#6366f1', 'College': '#06b6d4', 'Personal': '#10b981',
    'Finance': '#f59e0b', 'Promotions': '#ec4899', 'Notifications': '#8b5cf6', 'Spam': '#ef4444'
  };
  Analytics.drawDonutChart(document.getElementById('category-chart'), {
    segments: Object.entries(data.categories).map(([k, v]) => ({
      label: k, value: v, color: categoryColors[k] || '#64748b'
    }))
  }, { size: 160, radius: 60, strokeWidth: 18, showLegend: true, centerLabel: 'Total', centerValue: data.totalEmails });

  // Priority donut
  Analytics.drawDonutChart(document.getElementById('priority-chart'), {
    segments: [
      { label: 'High', value: data.priority.high, color: '#ef4444' },
      { label: 'Medium', value: data.priority.medium, color: '#f59e0b' },
      { label: 'Low', value: data.priority.low, color: '#10b981' },
    ]
  }, { size: 160, radius: 60, strokeWidth: 18, showLegend: true, centerLabel: 'Priority', centerValue: '' });

  // Sentiment bar
  Analytics.drawBarChart(document.getElementById('sentiment-chart'), {
    labels: ['Positive', 'Neutral', 'Negative'],
    values: [data.sentiment.positive, data.sentiment.neutral, data.sentiment.negative],
    colors: ['#10b981', '#64748b', '#ef4444'],
  }, { height: 120 });

  // Stats
  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setEl('analytics-total', data.totalEmails);
  setEl('analytics-unread', data.unread);
  setEl('analytics-response', data.responseRate + '%');
  setEl('analytics-starred', data.starred);
};

// ========================
// CALENDAR VIEW
// ========================
const renderCalendarView = () => {
  const container = document.getElementById('calendar-container');
  if (!container) return;
  const now = CalendarModule.getCurrentDate();
  CalendarModule.renderCalendar(container, now.getFullYear(), now.getMonth());

  // Render events list
  const eventsList = document.getElementById('calendar-events-list');
  if (eventsList) {
    const events = CalendarModule.getEvents();
    if (events.length === 0) {
      eventsList.innerHTML = UI.emptyState('📅', 'No Events', 'Events from your emails will appear here.');
    } else {
      eventsList.innerHTML = events.map(e => `
        <div style="display:flex;align-items:flex-start;gap:12px;padding:12px;background:var(--bg-surface-2);border-radius:var(--radius-lg);margin-bottom:8px;border-left:3px solid ${e.color || 'var(--color-primary)'}">
          <div style="flex:1">
            <div class="text-sm" style="font-weight:700">${Security.escapeForDisplay(e.title)}</div>
            <div class="text-xs text-muted">${Security.escapeForDisplay(e.date || '')} ${Security.escapeForDisplay(e.time || '')}</div>
            <div><span class="badge ${e.type === 'meeting' ? 'badge-primary' : 'badge-danger'}" style="margin-top:4px">${Security.escapeForDisplay(e.type)}</span></div>
          </div>
          <button class="btn btn-sm btn-ghost" onclick="CalendarModule.removeEvent('${e.id}');renderCalendarView()">🗑</button>
        </div>`).join('');
    }
  }
};

// ========================
// SECURITY CENTER
// ========================
const renderSecurityCenter = () => {
  const emails = EmailManager.getAll();
  const secScore = Security.getInboxSecurityScore(emails);

  // Score ring
  const ringContainer = document.getElementById('security-score-ring');
  if (ringContainer) {
    const r = 54, cx = 70, cy = 70, circumference = 2 * Math.PI * r;
    const dash = (secScore.score / 100) * circumference;
    const color = secScore.score >= 75 ? '#10b981' : secScore.score >= 50 ? '#f59e0b' : '#ef4444';
    ringContainer.innerHTML = `
      <svg width="140" height="140" class="security-ring-svg" viewBox="0 0 140 140" role="img" aria-label="Security score ${secScore.score}">
        <circle cx="${cx}" cy="${cy}" r="${r}" class="security-ring-bg"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" class="security-ring-fill progress-ring"
                stroke="${color}" stroke-dasharray="${dash} ${circumference - dash}" stroke-dashoffset="0"/>
      </svg>
      <div class="security-score-text">
        <div class="security-score-number" style="color:${color}">${secScore.score}</div>
        <div class="security-score-label">${secScore.label}</div>
      </div>`;
  }

  // Stats
  const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setEl('sec-scanned', emails.length);
  setEl('sec-spam', secScore.spamCount);
  setEl('sec-phishing', secScore.phishingCount);
  setEl('sec-suspicious', secScore.suspiciousCount);
  setEl('sec-links', emails.filter(e => Security.checkLinks(e.body).suspicious.length > 0).length);

  // Threat list
  const threatList = document.getElementById('security-threat-list');
  if (threatList) {
    const threats = emails.filter(e => e.phishingScore > 0.3 || e.spamScore > 0.5);
    if (threats.length === 0) {
      threatList.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-success)">🟢 No threats detected in your inbox.</div>';
    } else {
      threatList.innerHTML = threats.map(e => {
        const phish = AI.detectPhishing(e);
        return `<div class="threat-item" onclick="openEmail('${e.id}')" role="button" tabindex="0">
          <span class="threat-icon">${phish.level === 'high' ? '🔴' : '🟡'}</span>
          <div>
            <div class="threat-label">${Security.escapeForDisplay(e.subject.slice(0, 50))}</div>
            <div class="threat-desc">${Security.escapeForDisplay(e.from.name)} · ${Security.escapeForDisplay(phish.riskLabel)}</div>
          </div>
          <div class="threat-level"><span class="badge ${phish.level === 'high' ? 'badge-danger' : 'badge-warning'}">${phish.level === 'high' ? 'High Risk' : 'Suspicious'}</span></div>
        </div>`;
      }).join('');
    }
  }
};

// ========================
// SEARCH RESULTS
// ========================
const renderSearchResults = (emails, query) => {
  const container = document.getElementById('search-results');
  const queryDisplay = document.getElementById('search-query-display');
  if (queryDisplay) queryDisplay.textContent = `Results for: "${query}"`;

  if (!container) return;
  if (emails.length === 0) {
    container.innerHTML = UI.emptyState('🔍', 'No Results', 'Try a different search or use operators like from:name, is:unread');
    return;
  }

  const formatted = Search.formatResults(emails, query);
  container.innerHTML = formatted.map(e => `
    <div class="search-result-item" onclick="openEmail('${e.id}')" role="button" tabindex="0">
      <div class="flex items-center gap-3" style="margin-bottom:8px">
        <div class="inbox-mini-avatar" style="background:${UI.getAvatarColor(e.from.name)}">${Security.escapeForDisplay(e.from.avatar || e.from.name.charAt(0))}</div>
        <div>
          <span class="text-sm" style="font-weight:700">${e._highlightedSender || Security.escapeForDisplay(e.from.name)}</span>
          <span class="text-xs text-muted"> · ${EmailManager.formatTime(e.timestamp)}</span>
        </div>
      </div>
      <div class="text-sm" style="font-weight:600;margin-bottom:4px">${e._highlightedSubject || Security.escapeForDisplay(e.subject)}</div>
      <div class="text-xs text-muted">${e._highlightedPreview || Security.escapeForDisplay(e.body.slice(0, 120))}</div>
    </div>`).join('');

  // Note: _highlighted fields contain safe markup from Search.highlight()
  // Re-apply innerHTML for highlighted results
  container.querySelectorAll('.search-result-item').forEach((el, i) => {
    const e = formatted[i];
    const senderEl = el.querySelector('span[style*="font-weight:700"]');
    const subjectEl = el.querySelector('div[style*="font-weight:600"]');
    const previewEl = el.querySelector('div.text-xs');
    if (senderEl) senderEl.innerHTML = e._highlightedSender || Security.escapeForDisplay(e.from.name);
    if (subjectEl) subjectEl.innerHTML = e._highlightedSubject || Security.escapeForDisplay(e.subject);
    if (previewEl) previewEl.innerHTML = e._highlightedPreview || Security.escapeForDisplay(e.body.slice(0, 120));
  });
};

// ========================
// NOTIFICATIONS
// ========================
const seedNotifications = () => {
  if (App.notifications.length === 0) {
    const emails = EmailManager.getAll();
    const urgent = emails.filter(e => e.priority === 'high' && !e.isRead).slice(0, 3);
    urgent.forEach(e => addNotification({ icon: '⚡', text: `Important: ${e.subject.slice(0, 50)}`, type: 'warning', emailId: e.id }));

    const phishing = emails.filter(e => e.phishingScore > 0.7).slice(0, 2);
    phishing.forEach(e => addNotification({ icon: '🔴', text: `Phishing risk: ${e.from.email}`, type: 'error', emailId: e.id }));
  }
  renderNotifications();
};

const addNotification = (notif) => {
  const n = { id: 'notif_' + Date.now(), isRead: false, timestamp: new Date().toISOString(), ...notif };
  App.notifications.unshift(n);
  if (App.notifications.length > 50) App.notifications = App.notifications.slice(0, 50);
  Storage.set('notifications', App.notifications);
  renderNotifications();
  updateNotifBadge();
};

const renderNotifications = () => {
  const list = document.getElementById('notif-list');
  if (!list) return;

  const unread = App.notifications.filter(n => !n.isRead);
  if (App.notifications.length === 0) {
    list.innerHTML = `<div style="padding:24px;text-align:center;color:var(--text-muted);font-size:var(--text-sm)">🎉 You're all caught up!</div>`;
  } else {
    list.innerHTML = App.notifications.slice(0, 15).map(n => `
      <div class="notif-item ${n.isRead ? '' : 'unread'}" data-notif-id="${n.id}" onclick="markNotifRead('${n.id}')">
        <span class="notif-icon">${n.icon || 'ℹ️'}</span>
        <div class="notif-content">
          <div class="notif-text">${Security.escapeForDisplay(n.text)}</div>
          <div class="notif-time">${EmailManager.formatTime(n.timestamp)}</div>
        </div>
      </div>`).join('');
  }
  updateNotifBadge();
};

window.markNotifRead = (id) => {
  const notif = App.notifications.find(n => n.id === id);
  if (notif) { notif.isRead = true; Storage.set('notifications', App.notifications); renderNotifications(); }
};

const updateNotifBadge = () => {
  const count = App.notifications.filter(n => !n.isRead).length;
  const badge = document.querySelector('#notif-btn .badge');
  if (badge) { badge.textContent = count > 0 ? (count > 9 ? '9+' : count) : ''; badge.style.display = count > 0 ? '' : 'none'; }
};

const setupNotificationCenter = () => {
  document.getElementById('mark-all-read')?.addEventListener('click', () => {
    App.notifications.forEach(n => n.isRead = true);
    Storage.set('notifications', App.notifications);
    renderNotifications();
    UI.showToast('All notifications marked as read', 'success');
  });
};

// ========================
// SETTINGS
// ========================
const setupSettings = () => {
  document.getElementById('settings-logout')?.addEventListener('click', () => {
    if (confirm('Sign out of demo?')) {
      Storage.remove('loggedIn');
      Voice.stop();
      showLanding();
    }
  });

  document.getElementById('settings-clear-data')?.addEventListener('click', () => {
    if (confirm('Clear all demo data? This will reset the app.')) {
      Storage.clear();
      location.reload();
    }
  });
};

// ========================
// LANGUAGE SELECTOR
// ========================
const setupLanguageSelector = () => {
  const btn = document.getElementById('lang-btn');
  const dropdown = document.getElementById('lang-dropdown');

  btn?.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown?.classList.toggle('show');
  });

  document.addEventListener('click', () => dropdown?.classList.remove('show'));

  document.querySelectorAll('.lang-option').forEach(opt => {
    opt.addEventListener('click', () => {
      const lang = opt.dataset.lang;
      I18n.setLang(lang);
      App.currentLang = lang;
      dropdown?.classList.remove('show');
      const langNames = { en: 'English', hi: 'हिन्दी', hinglish: 'Hinglish' };
      btn.textContent = '🌐 ' + (langNames[lang] || 'English');
      UI.showToast('Language changed to ' + (langNames[lang] || lang), 'success');
      document.querySelectorAll('.lang-option').forEach(o => o.classList.toggle('active', o.dataset.lang === lang));
    });
  });
};

// ========================
// ORB STATE
// ========================
const updateOrbState = (state) => {
  document.querySelectorAll('.ai-orb').forEach(orb => {
    orb.classList.remove('analyzing', 'generating', 'complete');
    if (state !== 'ready') orb.classList.add(state);
  });
};

// ========================
// SIDEBAR COUNTS
// ========================
const updateSidebarCounts = () => {
  UI.updateBadge('#nav-inbox-badge', EmailManager.getUnreadCount());
  UI.updateBadge('#nav-spam-badge', EmailManager.getSpamCount());
  UI.updateBadge('#nav-tasks-badge', App.tasks.filter(t => !t.completed).length);
};

// ========================
// DEMO RUNNER
// ========================
window.runDemo = async () => {
  if (App.demoRunning) return;
  App.demoRunning = true;

  const steps = [
    { msg: '📬 Step 1: Loading inbox...', fn: () => { navigateTo('view-inbox'); renderEmailList('inbox'); } },
    { msg: '⚡ Step 2: Detecting important emails...', fn: () => { renderEmailList('inbox'); updateSidebarCounts(); } },
    { msg: '🤖 Step 3: Opening email for analysis...', fn: () => openEmail('email_001') },
    { msg: '🔍 Step 4: Running AI analysis...', fn: () => analyzeEmailWithAI('email_001') },
    { msg: '📅 Step 5: Checking deadlines...', fn: () => navigateTo('view-tasks') },
    { msg: '💭 Step 6: Analyzing sentiment...', fn: () => openEmail('email_003') },
    { msg: '🔒 Step 7: Security scan...', fn: () => { navigateTo('view-security'); renderSecurityCenter(); } },
    { msg: '🛡 Step 8: Opening phishing email...', fn: () => openEmail('email_006') },
    { msg: '📊 Step 9: Viewing analytics...', fn: () => { navigateTo('view-analytics'); renderAnalytics(); } },
    { msg: '✏️ Step 10: AI composer...', fn: () => openComposer({ to: 'professor@university.edu', subject: 'Re: Project Submission', body: '' }) },
    { msg: '🎤 Step 11: Voice summary ready...', fn: () => { UI.closeModal('composer-modal'); openEmail('email_002'); analyzeEmailWithAI('email_002'); } },
    { msg: '✅ Demo complete! Explore all features.', fn: () => { navigateTo('view-dashboard'); App.demoRunning = false; } },
  ];

  for (const step of steps) {
    UI.showToast(step.msg, 'info', 2500);
    await delay(2800);
    try { await step.fn(); } catch {}
  }
  App.demoRunning = false;
};

// ========================
// LANDING PAGE
// ========================
const setupLandingAnimations = () => {
  UI.setupScrollReveal();

  // Auth tabs
  document.querySelectorAll('.auth-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.auth-form').forEach(f => f.style.display = 'none');
      const target = document.getElementById(btn.dataset.target);
      if (target) target.style.display = 'block';
    });
  });

  // Login
  document.getElementById('login-btn')?.addEventListener('click', handleLogin);
  document.getElementById('signup-btn')?.addEventListener('click', handleSignup);
  document.getElementById('demo-btn')?.addEventListener('click', handleDemoLogin);
  document.getElementById('otp-send-btn')?.addEventListener('click', handleOTPSend);
  document.getElementById('otp-verify-btn')?.addEventListener('click', handleOTPVerify);

  // Landing CTA
  document.getElementById('cta-get-started')?.addEventListener('click', () => {
    document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('cta-explore')?.addEventListener('click', () => {
    document.getElementById('features-section')?.scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('cta-demo')?.addEventListener('click', handleDemoLogin);
  document.getElementById('run-demo-btn')?.addEventListener('click', handleDemoLogin);
};

const handleLogin = () => {
  const email = document.getElementById('login-email')?.value.trim();
  const pass = document.getElementById('login-password')?.value.trim();
  const validation = Security.validateInput(email, 'email');
  if (!validation.valid) { UI.showToast(validation.msg, 'warning'); return; }
  if (!pass) { UI.showToast('Please enter a password', 'warning'); return; }
  Storage.set('loggedIn', true);
  Storage.set('userEmail', email);
  showApp();
  UI.showToast('Welcome! Demo login successful.', 'success');
};

const handleSignup = () => {
  const email = document.getElementById('signup-email')?.value.trim();
  const pass = document.getElementById('signup-password')?.value.trim();
  const validation = Security.validateInput(email, 'email');
  if (!validation.valid) { UI.showToast(validation.msg, 'warning'); return; }
  if (pass.length < 6) { UI.showToast('Password must be at least 6 characters', 'warning'); return; }
  Storage.set('loggedIn', true);
  Storage.set('userEmail', email);
  showApp();
  UI.showToast('Account created! Welcome to InboxAI Demo.', 'success');
};

const handleDemoLogin = () => {
  Storage.set('loggedIn', true);
  Storage.set('userEmail', 'demo@inboxai.com');
  showApp();
  UI.showToast('Welcome to InboxAI Demo! ✨', 'success');
};

const handleOTPSend = () => {
  const mobile = document.getElementById('otp-mobile')?.value.trim();
  const validation = Security.validateInput(mobile, 'mobile');
  if (!validation.valid) { UI.showToast(validation.msg, 'warning'); return; }
  document.getElementById('otp-step2')?.style.setProperty('display', 'block');
  UI.showToast('⚠ Demo Mode: No real OTP sent. Use 1234.', 'warning', 5000);
};

const handleOTPVerify = () => {
  const otp = document.getElementById('otp-input')?.value.trim();
  if (otp === '1234' || otp.length === 4) {
    Storage.set('loggedIn', true);
    Storage.set('userEmail', 'demo@inboxai.com');
    showApp();
  } else {
    UI.showToast('Invalid OTP. Demo: use 1234', 'error');
  }
};

// ========================
// UTILITIES
// ========================
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ========================
// STARTUP
// ========================
document.addEventListener('DOMContentLoaded', init);

// Global nav helper
window.navigateTo = navigateTo;
window.openEmail = openEmail;
window.openComposer = openComposer;
window.runDemo = window.runDemo;
window.renderEmailList = renderEmailList;
window.renderCalendarView = renderCalendarView;
