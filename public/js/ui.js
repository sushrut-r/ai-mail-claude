'use strict';

/* ============================================
   UI MODULE — DOM Utilities & UI Components
   ============================================ */
const UI = (() => {
  // ---- Toast system ----
  const showToast = (message, type = 'info', duration = 3500) => {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <span class="toast-message"></span>
      <button class="toast-close" aria-label="Close notification">✕</button>`;
    toast.querySelector('.toast-message').textContent = message;
    container.appendChild(toast);

    const close = () => {
      toast.classList.add('hiding');
      setTimeout(() => toast.remove(), 300);
    };
    toast.querySelector('.toast-close').addEventListener('click', close);
    if (duration > 0) setTimeout(close, duration);
    return toast;
  };

  // ---- Modal management ----
  const openModal = (modalId) => {
    const overlay = document.getElementById(modalId);
    if (!overlay) return;
    overlay.style.display = 'flex';
    overlay.setAttribute('aria-hidden', 'false');
    const firstFocusable = overlay.querySelector('button, input, textarea, select, [tabindex]:not([tabindex="-1"])');
    if (firstFocusable) firstFocusable.focus();
    document.body.style.overflow = 'hidden';
  };

  const closeModal = (modalId) => {
    const overlay = document.getElementById(modalId);
    if (!overlay) return;
    overlay.style.display = 'none';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  const closeAllModals = () => {
    document.querySelectorAll('.modal-overlay').forEach(m => {
      m.style.display = 'none';
      m.setAttribute('aria-hidden', 'true');
    });
    document.body.style.overflow = '';
  };

  // ---- Skeleton loader ----
  const showSkeleton = (container, rows = 3) => {
    if (!container) return;
    let html = '';
    for (let i = 0; i < rows; i++) {
      html += `<div class="shimmer-card">
        <div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">
          <div class="skeleton skeleton-avatar"></div>
          <div style="flex:1">
            <div class="shimmer-line shimmer-title"></div>
            <div class="shimmer-line shimmer-subtitle"></div>
          </div>
        </div>
        <div class="shimmer-line" style="width:80%"></div>
        <div class="shimmer-line" style="width:60%"></div>
      </div>`;
    }
    container.innerHTML = html;
  };

  const hideSkeleton = (container, newContent = '') => {
    if (!container) return;
    if (newContent) container.innerHTML = newContent;
  };

  // ---- AI Typing animation ----
  const typeText = (container, text, { speed = 12, onComplete } = {}) => {
    if (!container) return;
    let i = 0;
    container.textContent = '';

    const type = () => {
      if (i < text.length) {
        container.textContent += text[i];
        i++;
        setTimeout(type, speed);
      } else {
        if (onComplete) onComplete();
      }
    };
    type();
  };

  // ---- Show AI analyzing state ----
  const showAILoading = (container, message = 'Analyzing...') => {
    if (!container) return;
    container.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;padding:16px">
        <div class="ai-orb analyzing">
          <div class="ai-orb-inner"></div>
          <div class="ai-orb-ring"></div>
          <div class="ai-orb-ring-2"></div>
        </div>
        <div>
          <div class="ai-orb-state-label">${Security.escapeForDisplay(message)}</div>
          <div class="typing-dots" style="display:flex;gap:4px;margin-top:4px">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
          </div>
        </div>
      </div>`;
  };

  // ---- Scroll reveal setup ----
  const setupScrollReveal = () => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    document.querySelectorAll('.reveal, .reveal-scale, .reveal-left, .reveal-right, .stagger-children, .feature-grid-card').forEach(el => {
      observer.observe(el);
    });
  };

  // ---- 3D Tilt effect ----
  const setupTiltCards = () => {
    const isTouchDevice = () => window.matchMedia('(hover: none)').matches;
    if (isTouchDevice()) return;

    document.querySelectorAll('.tilt-card').forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const maxTilt = 6;
        card.style.transform = `perspective(1000px) rotateX(${-y * maxTilt}deg) rotateY(${x * maxTilt}deg) scale(1.01)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  };

  // ---- Number counter on scroll ----
  const setupCounters = () => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          Analytics.animateCounters(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });
    document.querySelectorAll('[data-count-parent]').forEach(el => observer.observe(el));
  };

  // ---- Avatar color hash ----
  const getAvatarColor = (str) => {
    const colors = [
      'linear-gradient(135deg,#6366f1,#4f46e5)',
      'linear-gradient(135deg,#06b6d4,#0891b2)',
      'linear-gradient(135deg,#10b981,#059669)',
      'linear-gradient(135deg,#f59e0b,#d97706)',
      'linear-gradient(135deg,#ef4444,#dc2626)',
      'linear-gradient(135deg,#8b5cf6,#7c3aed)',
      'linear-gradient(135deg,#ec4899,#db2777)',
      'linear-gradient(135deg,#14b8a6,#0d9488)',
    ];
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  // ---- Build email item HTML ----
  const buildEmailItem = (email, query = '') => {
    const time = EmailManager.formatTime(email.timestamp);
    const avatarColor = getAvatarColor(email.from.name);
    const isSpam = email.spamScore > 0.7 || email.category === 'Spam';
    const isPhishing = email.phishingScore > 0.7;

    const priorityClass = email.priority === 'high' ? 'high-priority' : '';
    const unreadClass = !email.isRead ? 'unread' : '';

    const senderDisplay = Security.escapeForDisplay(email.from.name);
    const subjectDisplay = Security.escapeForDisplay(email.subject);
    const previewDisplay = Security.escapeForDisplay(email.body.slice(0, 100).replace(/\n/g, ' '));

    return `
      <article class="email-item ${unreadClass} ${priorityClass}" 
               data-id="${Security.escapeForDisplay(email.id)}" 
               role="listitem"
               tabindex="0"
               aria-label="Email from ${senderDisplay}: ${subjectDisplay}">
        <div class="email-avatar" style="background:${isSpam ? 'linear-gradient(135deg,#ef4444,#dc2626)' : avatarColor}" aria-hidden="true">
          ${Security.escapeForDisplay(email.from.avatar || email.from.name.charAt(0))}
        </div>
        <div class="email-main">
          <div class="email-header-row">
            <span class="email-sender">${senderDisplay}</span>
            <span class="email-time">${time}</span>
          </div>
          <div class="email-subject">${subjectDisplay}</div>
          <div class="email-preview">${previewDisplay}</div>
          <div class="email-meta">
            ${email.priority === 'high' ? '<span class="badge badge-danger">High Priority</span>' : ''}
            ${isPhishing ? '<span class="badge badge-danger">⚠ Phishing Risk</span>' : ''}
            ${isSpam ? '<span class="badge badge-warning">Spam</span>' : ''}
            ${email.hasAttachment ? '<span class="badge badge-neutral">📎</span>' : ''}
            ${email.isStarred ? '<span style="color:var(--color-warning)">⭐</span>' : ''}
            <span class="badge badge-neutral">${Security.escapeForDisplay(email.category)}</span>
          </div>
        </div>
        <div class="email-actions-quick" role="group" aria-label="Email actions">
          <button class="email-action-btn btn-star-${Security.escapeForDisplay(email.id)}" 
                  data-action="star" data-id="${Security.escapeForDisplay(email.id)}" 
                  title="Star" aria-label="Star email">
            ${email.isStarred ? '⭐' : '☆'}
          </button>
          <button class="email-action-btn" data-action="archive" data-id="${Security.escapeForDisplay(email.id)}" 
                  title="Archive" aria-label="Archive email">📁</button>
          <button class="email-action-btn" data-action="delete" data-id="${Security.escapeForDisplay(email.id)}" 
                  title="Delete" aria-label="Delete email">🗑</button>
        </div>
      </article>`;
  };

  // ---- Build priority display ----
  const buildPriorityDisplay = (priority) => {
    const { level, confidence, reasons } = priority;
    const colorMap = { high: 'var(--text-danger)', medium: 'var(--text-warning)', low: 'var(--text-success)' };
    return `
      <div class="priority-display">
        <div class="priority-badge-large ${level}" role="status">${level.toUpperCase()}</div>
        <div class="priority-info">
          <div class="priority-confidence">Confidence: <strong>${confidence}%</strong></div>
          <div class="priority-confidence-bar">
            <div class="progress-bar">
              <div class="progress-fill ${level === 'high' ? 'danger' : level === 'medium' ? 'warning' : 'success'}" style="width:${confidence}%"></div>
            </div>
          </div>
          <div class="priority-reasons">
            <div class="text-xs text-muted" style="margin-bottom:6px;font-weight:700;text-transform:uppercase;letter-spacing:.05em">Why:</div>
            ${reasons.map(r => `<div class="priority-reason-item">${Security.escapeForDisplay(r)}</div>`).join('')}
          </div>
        </div>
      </div>`;
  };

  // ---- Build sentiment display ----
  const buildSentimentDisplay = (sentiment) => {
    const emojis = { positive: '😊', negative: '😟', neutral: '😐' };
    const colors = { positive: 'var(--text-success)', negative: 'var(--text-danger)', neutral: 'var(--text-secondary)' };
    return `
      <div class="sentiment-display">
        <div class="sentiment-emoji">${emojis[sentiment.sentiment] || '😐'}</div>
        <div style="flex:1">
          <div style="font-size:var(--text-lg);font-weight:800;color:${colors[sentiment.sentiment]}">${sentiment.sentiment.charAt(0).toUpperCase() + sentiment.sentiment.slice(1)}</div>
          <div class="text-xs text-muted" style="margin:4px 0">Emotion: <strong>${Security.escapeForDisplay(sentiment.emotion)}</strong></div>
          <div class="text-xs text-muted">Confidence: ${sentiment.confidence}%</div>
          <div class="progress-bar" style="margin-top:8px">
            <div class="progress-fill ${sentiment.sentiment === 'positive' ? 'success' : sentiment.sentiment === 'negative' ? 'danger' : ''}" style="width:${sentiment.confidence}%"></div>
          </div>
        </div>
      </div>
      <div class="summary-content" style="margin-top:8px;font-size:var(--text-xs)">${Security.escapeForDisplay(sentiment.reason)}</div>`;
  };

  // ---- Build phishing display ----
  const buildPhishingDisplay = (phishing) => {
    const colorMap = { high: 'var(--color-danger)', suspicious: 'var(--color-warning)', safe: 'var(--color-success)' };
    const bgMap = { high: 'rgba(239,68,68,0.1)', suspicious: 'rgba(245,158,11,0.1)', safe: 'rgba(16,185,129,0.1)' };
    const borderMap = { high: 'rgba(239,68,68,0.4)', suspicious: 'rgba(245,158,11,0.4)', safe: 'rgba(16,185,129,0.3)' };

    return `
      <div style="background:${bgMap[phishing.level]};border:2px solid ${borderMap[phishing.level]};border-radius:var(--radius-xl);padding:16px">
        <div style="font-size:var(--text-lg);font-weight:800;color:${colorMap[phishing.level]};margin-bottom:8px">
          ${Security.escapeForDisplay(phishing.riskLabel)}
        </div>
        ${phishing.reasons.length > 0 ? `
          <div class="text-xs text-muted" style="margin-bottom:8px;font-weight:700;text-transform:uppercase;letter-spacing:.05em">Reasons:</div>
          ${phishing.reasons.map(r => `<div class="phishing-reason-item text-xs" style="margin-bottom:4px">${Security.escapeForDisplay(r)}</div>`).join('')}
        ` : '<div class="text-xs text-muted">No suspicious indicators detected.</div>'}
        <div class="text-xs" style="color:var(--text-muted);margin-top:12px;font-style:italic">${Security.escapeForDisplay(phishing.disclaimer)}</div>
      </div>`;
  };

  // ---- Build writing analysis ----
  const buildWritingAnalysis = (scores) => {
    if (!scores) return '<div class="text-muted text-sm">Write some content to analyze.</div>';
    const items = [
      { label: I18n.t('grammar'), value: scores.grammar, bar: 'success' },
      { label: I18n.t('clarity'), value: scores.clarity, bar: '' },
      { label: I18n.t('professionalism'), value: scores.professionalism, bar: 'success' },
    ];
    let html = '';
    items.forEach(item => {
      html += `<div class="writing-score-item">
        <div class="writing-score-label">${Security.escapeForDisplay(item.label)}</div>
        <div class="writing-score-bar"><div class="progress-bar"><div class="progress-fill ${item.bar}" style="width:${item.value}%"></div></div></div>
        <div class="writing-score-value" style="color:${item.value >= 80 ? 'var(--text-success)' : item.value >= 60 ? 'var(--text-warning)' : 'var(--text-danger)'}">${item.value}%</div>
      </div>`;
    });
    html += `<div class="divider"></div>
      <div class="writing-score-item">
        <div class="writing-score-label" style="font-weight:700;color:var(--text-primary)">${I18n.t('overall')}</div>
        <div class="writing-score-bar"><div class="progress-bar"><div class="progress-fill" style="width:${scores.overall}%"></div></div></div>
        <div class="writing-score-value" style="font-weight:800;color:${scores.overall >= 80 ? 'var(--text-success)' : 'var(--text-warning)'}">${scores.overall}%</div>
      </div>`;
    return html;
  };

  // ---- Show/hide views ----
  const showView = (viewId) => {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const target = document.getElementById(viewId);
    if (target) {
      target.classList.add('active');
      target.scrollTop = 0;
    }

    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(n => {
      n.classList.toggle('active', n.dataset.view === viewId);
    });
  };

  // ---- Format file size ----
  const formatSize = (bytes) => {
    if (typeof bytes === 'string') return bytes;
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  // ---- Update badge count ----
  const updateBadge = (selector, count) => {
    const el = document.querySelector(selector);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > 99 ? '99+' : count;
      el.style.display = '';
    } else {
      el.style.display = 'none';
    }
  };

  // ---- Empty state ----
  const emptyState = (icon, title, message, action = null) => {
    return `
      <div style="text-align:center;padding:60px 20px;color:var(--text-muted)">
        <div style="font-size:48px;margin-bottom:16px">${icon}</div>
        <div style="font-size:var(--text-lg);font-weight:700;color:var(--text-secondary);margin-bottom:8px">${Security.escapeForDisplay(title)}</div>
        <div style="font-size:var(--text-sm)">${Security.escapeForDisplay(message)}</div>
        ${action ? `<div style="margin-top:20px">${action}</div>` : ''}
      </div>`;
  };

  return {
    showToast, openModal, closeModal, closeAllModals,
    showSkeleton, hideSkeleton, typeText, showAILoading,
    setupScrollReveal, setupTiltCards, setupCounters,
    getAvatarColor, buildEmailItem, buildPriorityDisplay,
    buildSentimentDisplay, buildPhishingDisplay, buildWritingAnalysis,
    showView, formatSize, updateBadge, emptyState,
  };
})();

window.UI = UI;
