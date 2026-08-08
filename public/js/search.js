'use strict';

/* ============================================
   SEARCH MODULE — Advanced Email Search
   ============================================ */
const Search = (() => {
  let searchTimeout = null;

  // ---- Debounced search ----
  const debounce = (fn, delay = 300) => {
    return (...args) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => fn(...args), delay);
    };
  };

  // ---- Highlight matching terms in text ----
  const highlight = (text, query) => {
    if (!query || !text) return Security.escapeForDisplay(text || '');
    const escaped = Security.escapeForDisplay(text);
    const terms = query.trim().split(/\s+/).filter(t => t.length > 1);
    if (terms.length === 0) return escaped;

    let result = escaped;
    terms.forEach(term => {
      const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      result = result.replace(regex, '<mark class="search-highlight">$1</mark>');
    });
    return result;
  };

  // ---- Format search results ----
  const formatResults = (emails, query) => {
    if (!emails || emails.length === 0) return [];
    return emails.map(email => ({
      ...email,
      _highlightedSubject: highlight(email.subject, query),
      _highlightedSender: highlight(email.from.name, query),
      _highlightedPreview: highlight(email.body.slice(0, 120), query),
    }));
  };

  // ---- Get search suggestions ----
  const getSuggestions = (query) => {
    const operators = [
      { label: 'from:name', desc: 'Search by sender' },
      { label: 'to:name', desc: 'Search by recipient' },
      { label: 'subject:word', desc: 'Search in subject' },
      { label: 'is:unread', desc: 'Show unread emails' },
      { label: 'is:starred', desc: 'Show starred emails' },
      { label: 'is:important', desc: 'Show important emails' },
      { label: 'has:attachment', desc: 'Show emails with attachments' },
      { label: 'after:2026-08-01', desc: 'Emails after a date' },
      { label: 'before:2026-08-10', desc: 'Emails before a date' },
    ];

    if (!query || query.length < 2) return operators;
    return operators.filter(op => op.label.startsWith(query) || op.desc.toLowerCase().includes(query.toLowerCase()));
  };

  // ---- Natural language query parsing ----
  const parseNaturalLanguage = (query, emails) => {
    const q = query.toLowerCase();
    const results = AI.askInbox(q, emails);
    return results;
  };

  const createDebouncedSearch = (callback, delay = 300) => {
    return debounce(callback, delay);
  };

  return { highlight, formatResults, getSuggestions, parseNaturalLanguage, createDebouncedSearch };
})();

window.Search = Search;
