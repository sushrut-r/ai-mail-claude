'use strict';

/* ============================================
   EMAIL MODULE — Email Data Management
   ============================================ */
const EmailManager = (() => {
  let emails = [];
  let currentEmailId = null;

  const init = async () => {
    // Load from storage first
    const stored = Storage.get('emails', null);
    if (stored && Array.isArray(stored) && stored.length > 0) {
      emails = stored;
    } else {
      await loadDemoEmails();
    }
  };

  const loadDemoEmails = async () => {
    try {
      const res = await fetch('./data/demo-emails.json');
      if (!res.ok) throw new Error('Failed to load demo emails');
      const data = await res.json();
      emails = data.emails || [];
      Storage.set('emails', emails);
    } catch (err) {
      console.warn('Could not load demo emails, using fallback');
      emails = getFallbackEmails();
      Storage.set('emails', emails);
    }
  };

  const getFallbackEmails = () => [{
    id: 'fallback_001',
    from: { name: 'System', email: 'system@inboxai.demo', avatar: 'SY' },
    to: [{ name: 'User', email: 'user@demo.com' }],
    cc: [],
    subject: 'Welcome to InboxAI Demo',
    body: 'Welcome to InboxAI! This is a demo email to show you how the system works. Try analyzing this email using the AI features on the right.',
    timestamp: new Date().toISOString(),
    isRead: false,
    isStarred: false,
    hasAttachment: false,
    category: 'Inbox',
    labels: [],
    thread: ['fallback_001'],
    priority: 'low',
    sentiment: 'positive',
    spamScore: 0.01,
    phishingScore: 0.01
  }];

  const getAll = () => emails;

  const getById = (id) => emails.find(e => e.id === id) || null;

  const getByCategory = (category) => {
    if (category === 'All' || category === 'inbox') return emails.filter(e => e.category !== 'Spam');
    if (category === 'starred') return emails.filter(e => e.isStarred);
    if (category === 'unread') return emails.filter(e => !e.isRead && e.category !== 'Spam');
    if (category === 'Spam') return emails.filter(e => e.category === 'Spam' || e.spamScore > 0.7);
    return emails.filter(e => e.category === category);
  };

  const getUnreadCount = () => emails.filter(e => !e.isRead && e.category !== 'Spam').length;

  const getSpamCount = () => emails.filter(e => e.category === 'Spam' || e.spamScore > 0.7).length;

  const getImportantCount = () => emails.filter(e => e.priority === 'high' && !e.isRead).length;

  const markRead = (id) => {
    const email = emails.find(e => e.id === id);
    if (email) {
      email.isRead = true;
      Storage.set('emails', emails);
    }
  };

  const markUnread = (id) => {
    const email = emails.find(e => e.id === id);
    if (email) {
      email.isRead = false;
      Storage.set('emails', emails);
    }
  };

  const toggleStar = (id) => {
    const email = emails.find(e => e.id === id);
    if (email) {
      email.isStarred = !email.isStarred;
      Storage.set('emails', emails);
      return email.isStarred;
    }
    return false;
  };

  const deleteEmail = (id) => {
    emails = emails.filter(e => e.id !== id);
    Storage.set('emails', emails);
  };

  const moveToSpam = (id) => {
    const email = emails.find(e => e.id === id);
    if (email) {
      email.category = 'Spam';
      Storage.set('emails', emails);
    }
  };

  const addEmail = (email) => {
    const newEmail = {
      id: 'email_' + Date.now(),
      timestamp: new Date().toISOString(),
      isRead: false,
      isStarred: false,
      hasAttachment: false,
      category: 'Sent',
      labels: [],
      thread: [],
      priority: 'low',
      sentiment: 'neutral',
      spamScore: 0,
      phishingScore: 0,
      ...email
    };
    newEmail.thread = [newEmail.id];
    emails.unshift(newEmail);
    Storage.set('emails', emails);
    return newEmail;
  };

  const search = (query) => {
    if (!query || !query.trim()) return emails.filter(e => e.category !== 'Spam');
    const q = query.trim().toLowerCase();

    // Special query operators
    if (q.startsWith('from:')) {
      const name = q.slice(5).trim();
      return emails.filter(e => e.from.name.toLowerCase().includes(name) || e.from.email.toLowerCase().includes(name));
    }
    if (q.startsWith('to:')) {
      const name = q.slice(3).trim();
      return emails.filter(e => e.to.some(t => t.name.toLowerCase().includes(name) || t.email.toLowerCase().includes(name)));
    }
    if (q.startsWith('subject:')) {
      const sub = q.slice(8).trim();
      return emails.filter(e => e.subject.toLowerCase().includes(sub));
    }
    if (q === 'is:unread') return emails.filter(e => !e.isRead);
    if (q === 'is:read') return emails.filter(e => e.isRead);
    if (q === 'is:starred') return emails.filter(e => e.isStarred);
    if (q === 'is:important') return emails.filter(e => e.priority === 'high');
    if (q === 'has:attachment') return emails.filter(e => e.hasAttachment);
    if (q.startsWith('after:')) {
      const date = new Date(q.slice(6));
      return emails.filter(e => new Date(e.timestamp) >= date);
    }
    if (q.startsWith('before:')) {
      const date = new Date(q.slice(7));
      return emails.filter(e => new Date(e.timestamp) <= date);
    }

    // Natural language + full text
    const terms = q.split(/\s+/);
    return emails.filter(e => {
      const text = [e.from.name, e.from.email, e.subject, e.body, e.category, ...(e.labels || [])].join(' ').toLowerCase();
      return terms.every(term => text.includes(term));
    });
  };

  const getCurrentEmail = () => currentEmailId ? getById(currentEmailId) : null;

  const setCurrentEmail = (id) => {
    currentEmailId = id;
    if (id) markRead(id);
  };

  const getStats = () => ({
    total: emails.length,
    unread: getUnreadCount(),
    important: emails.filter(e => e.priority === 'high').length,
    spam: getSpamCount(),
    starred: emails.filter(e => e.isStarred).length,
    withAttachments: emails.filter(e => e.hasAttachment).length,
    byCategory: {
      work: emails.filter(e => e.category === 'Work').length,
      college: emails.filter(e => e.category === 'College').length,
      personal: emails.filter(e => e.category === 'Personal').length,
      finance: emails.filter(e => e.category === 'Finance').length,
      promotions: emails.filter(e => e.category === 'Promotions').length,
      notifications: emails.filter(e => e.category === 'Notifications').length,
    },
    priorityBreakdown: {
      high: emails.filter(e => e.priority === 'high').length,
      medium: emails.filter(e => e.priority === 'medium').length,
      low: emails.filter(e => e.priority === 'low').length,
    },
    security: {
      phishing: emails.filter(e => e.phishingScore > 0.7).length,
      spam: emails.filter(e => e.spamScore > 0.7).length,
      suspicious: emails.filter(e => e.phishingScore > 0.3 && e.phishingScore <= 0.7).length,
    }
  });

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    const now = new Date();
    const diff = now - d;
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (mins < 60) return mins <= 1 ? 'just now' : `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    if (days < 7) return d.toLocaleDateString('en-IN', { weekday: 'short' });
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  return {
    init, getAll, getById, getByCategory, getUnreadCount, getSpamCount, getImportantCount,
    markRead, markUnread, toggleStar, deleteEmail, moveToSpam, addEmail, search,
    getCurrentEmail, setCurrentEmail, getStats, formatTime
  };
})();

window.EmailManager = EmailManager;
