'use strict';

/* ============================================
   SECURITY MODULE — Frontend Security Center
   ============================================ */
const Security = (() => {

  // ---- XSS-safe text setter ----
  const safeText = (el, text) => {
    if (el) el.textContent = String(text ?? '');
  };

  // ---- Sanitize HTML for safe rendering ----
  const sanitizeHTML = (html) => {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
  };

  // ---- Validate email address ----
  const validateEmail = (email) => {
    const re = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
    return re.test(String(email).toLowerCase());
  };

  // ---- Validate mobile number (India) ----
  const validateMobile = (mobile) => {
    return /^[6-9]\d{9}$/.test(mobile.replace(/\s/g, ''));
  };

  // ---- Check for suspicious links in text ----
  const checkLinks = (text) => {
    const urlPattern = /https?:\/\/[^\s)]+/gi;
    const urls = text.match(urlPattern) || [];
    const suspicious = [];
    const safe = [];

    const trustedDomains = ['google.com', 'github.com', 'linkedin.com', 'amazon.com', 'microsoft.com', 'apple.com', 'youtube.com', 'university.edu', 'college.edu', 'aicte-india.org', 'hackerearth.com', 'coursera.org', 'hdfc.com', 'hdfcbank.com', 'medium.com', 'swiggy.in', 'flipkart.com'];

    urls.forEach(url => {
      try {
        const domain = new URL(url).hostname.replace('www.', '');
        const isTrusted = trustedDomains.some(td => domain === td || domain.endsWith('.' + td));
        const isSuspicious = domain.includes('verify') || domain.includes('secure-') ||
          domain.endsWith('.xyz') || domain.endsWith('.tk') || domain.includes('login-') ||
          domain.includes('account-update') || url.includes('token=') && !isTrusted;

        if (isSuspicious) {
          suspicious.push({ url, domain, reason: 'Domain appears suspicious' });
        } else {
          safe.push({ url, domain });
        }
      } catch {
        suspicious.push({ url, domain: 'unknown', reason: 'Malformed URL' });
      }
    });

    return { urls, suspicious, safe, hasLinks: urls.length > 0 };
  };

  // ---- Check attachment safety ----
  const checkAttachment = (attachment) => {
    const { name, type } = attachment;
    const ext = name.split('.').pop()?.toLowerCase() || '';
    const dangerousExts = ['exe', 'bat', 'cmd', 'sh', 'ps1', 'vbs', 'js', 'jar', 'msi', 'dll', 'scr'];
    const suspiciousExts = ['zip', 'rar', '7z', 'tar', 'gz', 'iso'];
    const safeExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'png', 'jpg', 'jpeg'];

    let risk = 'low';
    let reason = 'File type appears safe';

    if (dangerousExts.includes(ext)) { risk = 'high'; reason = `Executable file type (.${ext}) — do not open from unknown sources`; }
    else if (suspiciousExts.includes(ext)) { risk = 'medium'; reason = `Compressed file (.${ext}) — scan before opening`; }
    else if (safeExts.includes(ext)) { risk = 'low'; reason = 'Common document format — generally safe'; }

    return { risk, reason, ext, riskLabel: risk === 'high' ? '🔴 Dangerous' : risk === 'medium' ? '🟡 Caution' : '🟢 Safe' };
  };

  // ---- Get overall inbox security score ----
  const getInboxSecurityScore = (emails) => {
    const total = emails.length;
    if (total === 0) return { score: 100, grade: 'A', label: 'Excellent' };

    const phishingCount = emails.filter(e => e.phishingScore > 0.7).length;
    const spamCount = emails.filter(e => e.spamScore > 0.7).length;
    const suspiciousCount = emails.filter(e => e.phishingScore > 0.3).length;

    let score = 100;
    score -= (phishingCount / total) * 40;
    score -= (spamCount / total) * 20;
    score -= (suspiciousCount / total) * 10;
    score = Math.max(0, Math.round(score));

    let grade, label;
    if (score >= 90) { grade = 'A'; label = 'Excellent'; }
    else if (score >= 75) { grade = 'B'; label = 'Good'; }
    else if (score >= 60) { grade = 'C'; label = 'Fair'; }
    else if (score >= 40) { grade = 'D'; label = 'Poor'; }
    else { grade = 'F'; label = 'Critical'; }

    return { score, grade, label, phishingCount, spamCount, suspiciousCount, total };
  };

  // ---- Sanitize user input for display ----
  const escapeForDisplay = (str) => {
    if (typeof str !== 'string') return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  };

  // ---- Input validation ----
  const validateInput = (value, type) => {
    const val = String(value || '').trim();
    switch (type) {
      case 'email': return { valid: validateEmail(val), msg: 'Please enter a valid email address' };
      case 'mobile': return { valid: validateMobile(val), msg: 'Please enter a valid 10-digit mobile number' };
      case 'subject': return { valid: val.length >= 2 && val.length <= 200, msg: 'Subject must be 2–200 characters' };
      case 'body': return { valid: val.length >= 5, msg: 'Email body must be at least 5 characters' };
      case 'name': return { valid: val.length >= 2 && val.length <= 100, msg: 'Name must be 2–100 characters' };
      case 'otp': return { valid: /^\d{4,6}$/.test(val), msg: 'OTP must be 4–6 digits' };
      case 'search': return { valid: val.length <= 500, msg: 'Search query too long' };
      default: return { valid: val.length > 0, msg: 'This field is required' };
    }
  };

  return { safeText, sanitizeHTML, validateEmail, validateMobile, checkLinks, checkAttachment, getInboxSecurityScore, escapeForDisplay, validateInput };
})();

window.Security = Security;
