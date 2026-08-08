'use strict';

/* ============================================
   AI MODULE — Demo AI Engine
   All AI responses are deterministic and 
   grounded in actual email content.
   No API keys. No backend required.
   ============================================ */
const AI = (() => {

  // --- Utility: Word count ---
  const wordCount = (text) => text.trim().split(/\s+/).filter(Boolean).length;

  // --- Utility: Reading time (avg 200 wpm) ---
  const readingTime = (words) => Math.ceil(words / 200);

  // --- Extract dates from text ---
  const extractDates = (text) => {
    const patterns = [
      /(?:by|on|before|until|due|deadline)[:\s]+([A-Za-z]+\s+\d{1,2}(?:,?\s+\d{4})?)/gi,
      /(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)/gi,
      /(?:August|September|October|November|December|January|February|March|April|May|June|July)\s+\d{1,2}(?:,?\s+\d{4})?/gi,
      /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/g,
      /(?:today|tomorrow|next week|this week)/gi,
    ];
    const dates = new Set();
    patterns.forEach(p => {
      const matches = text.match(p);
      if (matches) matches.forEach(m => dates.add(m.trim()));
    });
    return Array.from(dates);
  };

  // --- Extract times from text ---
  const extractTimes = (text) => {
    const matches = text.match(/\d{1,2}(?::\d{2})?\s*(?:AM|PM|am|pm)\s*(?:IST|EST|GMT)?/g) || [];
    return [...new Set(matches)];
  };

  // --- Extract emails mentioned ---
  const extractNames = (text) => {
    const patterns = [
      /Dear\s+([A-Z][a-z]+ ?[A-Z]?[a-z]*)/g,
      /Hi\s+([A-Z][a-z]+ ?[A-Z]?[a-z]*)/g,
      /from\s+([A-Z][a-z]+ [A-Z][a-z]+)/g,
      /by\s+([A-Z][a-z]+ [A-Z][a-z]+)/g,
    ];
    const names = new Set();
    patterns.forEach(p => {
      let m;
      while ((m = p.exec(text)) !== null) {
        if (m[1] && m[1].length > 2) names.add(m[1].trim());
      }
    });
    return Array.from(names).slice(0, 5);
  };

  // --- Detect intent ---
  const detectIntent = (subject, body) => {
    const text = (subject + ' ' + body).toLowerCase();
    if (/interview|hiring|apply|application|job|position|recruit/i.test(text)) return 'Job Application / Recruitment';
    if (/deadline|submit|submission|extend|extension/i.test(text)) return 'Deadline / Submission Request';
    if (/meeting|schedule|attend|zoom|google meet|teams/i.test(text)) return 'Meeting Request / Notification';
    if (/payment|transaction|debit|credit|amount|bank|money/i.test(text)) return 'Financial Notification';
    if (/urgent|immediately|asap|action required|verify|suspend/i.test(text)) return 'Urgent Action Required';
    if (/scholarship|internship|opportunity|research/i.test(text)) return 'Opportunity Notification';
    if (/congratulations|achievement|certificate|completed/i.test(text)) return 'Achievement Notification';
    if (/follow.?up|waiting|response|haven't heard/i.test(text)) return 'Follow-up / Reminder';
    if (/newsletter|digest|unsubscribe|deals|offer|sale/i.test(text)) return 'Newsletter / Promotional';
    if (/bug|error|issue|github|pull request/i.test(text)) return 'Technical Issue / Bug Report';
    if (/placement|placement drive|campus/i.test(text)) return 'Placement / Career Notification';
    if (/exam|admit card|schedule/i.test(text)) return 'Academic / Examination';
    return 'General Information';
  };

  // --- Main: Summarize Email ---
  const summarizeEmail = (email) => {
    const { subject, body, from } = email;
    const words = wordCount(body);
    const summaryWords = Math.max(30, Math.min(100, Math.floor(words * 0.12)));
    const savedTime = Math.max(1, readingTime(words) - readingTime(summaryWords));

    // TL;DR — extract first meaningful sentences
    const sentences = body.replace(/\n+/g, ' ').split(/[.!?]+/).filter(s => s.trim().length > 20);
    const tldr = sentences.slice(0, 2).join('. ').trim().slice(0, 200) + (sentences.length > 2 ? '...' : '.');

    // Key points — look for numbered/bulleted content
    const keyPoints = extractKeyPoints(body, subject);

    // People mentioned
    const people = extractNames(body);
    const allPeople = [from.name, ...people].filter((p, i, arr) => arr.indexOf(p) === i).slice(0, 5);

    // Actions
    const actions = extractActionItems(body, subject);

    // Deadlines
    const dates = extractDates(body);
    const times = extractTimes(body);

    // Meeting info
    const meeting = extractMeetingInfo(body, subject);

    return {
      originalWords: words,
      summaryWords,
      savedMinutes: savedTime,
      tldr,
      keyPoints,
      peopleMentioned: allPeople,
      actions,
      deadlines: dates,
      times,
      meeting,
      mainTopic: detectIntent(subject, body),
    };
  };

  const extractKeyPoints = (body, subject) => {
    const points = [];
    const lines = body.split('\n').filter(l => l.trim().length > 10);

    // Numbered/bulleted lines
    lines.forEach(line => {
      const trimmed = line.trim();
      if (/^[\d]+[\.\)]\s+/.test(trimmed) || /^[-•*]\s+/.test(trimmed)) {
        const cleaned = trimmed.replace(/^[\d]+[\.\)]\s+/, '').replace(/^[-•*]\s+/, '');
        if (cleaned.length > 10 && points.length < 6) points.push(cleaned);
      }
    });

    // If no structured points, pull key sentences
    if (points.length < 3) {
      const sentences = body.split(/[.!?\n]+/).filter(s => s.trim().length > 25);
      const keywords = ['deadline', 'submit', 'attend', 'required', 'important', 'please', 'must', 'need', 'urgent', 'date', 'time', 'meeting', 'schedule', 'confirm'];
      sentences.forEach(s => {
        const lower = s.toLowerCase();
        if (keywords.some(k => lower.includes(k)) && points.length < 6) {
          points.push(s.trim());
        }
      });
    }

    return points.slice(0, 5);
  };

  // --- Extract Action Items ---
  const extractActionItems = (body, subject = '') => {
    const text = body + ' ' + subject;
    const actions = [];
    const patterns = [
      { regex: /(?:please|kindly|you (?:need|must|should)|required to|action required)[:\s]+([^.\n]{10,80})/gi, prefix: '' },
      { regex: /(?:submit|send|upload|provide|confirm|attend|register|complete|review|respond|reply)[:\s]*([^.\n]{10,80})/gi, prefix: '' },
      { regex: /(?:deadline|due|by)[:\s]+([^.\n]{5,60})/gi, prefix: 'By ' },
    ];

    patterns.forEach(({ regex, prefix }) => {
      let m;
      while ((m = regex.exec(text)) !== null) {
        const action = prefix + m[1].trim();
        if (action.length > 10 && actions.length < 8 && !actions.some(a => a.toLowerCase().includes(action.toLowerCase().slice(0, 20)))) {
          actions.push(action.charAt(0).toUpperCase() + action.slice(1));
        }
      }
    });

    // Also extract from numbered lists
    const lines = body.split('\n');
    lines.forEach(line => {
      const m = line.trim().match(/^(\d+)\.\s+(.{10,100})/);
      if (m && actions.length < 8) {
        const action = m[2].trim();
        if (!actions.some(a => a.toLowerCase().includes(action.toLowerCase().slice(0, 15)))) {
          actions.push(action);
        }
      }
    });

    return actions.slice(0, 6);
  };

  // --- Extract Meeting Info ---
  const extractMeetingInfo = (body, subject) => {
    const text = body + ' ' + subject;
    const hasZoom = /zoom\.us|google\.com\/meet|meet\.google|teams\.microsoft/i.test(text);
    const hasMeetingWord = /meeting|call|session|discussion|webinar|interview/i.test(text);
    if (!hasMeetingWord) return null;

    const dates = extractDates(text);
    const times = extractTimes(text);
    const link = text.match(/https?:\/\/(?:zoom\.us|meet\.google\.com|teams\.microsoft\.com)[^\s]*/i)?.[0] || null;

    return {
      title: subject.replace(/^Re:\s*/i, '').slice(0, 60),
      date: dates[0] || null,
      time: times[0] || null,
      location: hasZoom ? 'Online (Google Meet / Zoom)' : 'TBD',
      link,
      isOnline: hasZoom,
    };
  };

  // --- Detect Priority ---
  const detectPriority = (email) => {
    const text = (email.subject + ' ' + email.body).toLowerCase();
    let score = 0;
    const reasons = [];

    // Use stored priority as ground truth
    if (email.priority === 'high') score += 60;
    else if (email.priority === 'medium') score += 30;

    // Keyword scoring
    const highKeywords = ['urgent', 'asap', 'immediately', 'deadline', 'suspended', 'action required', 'compulsory', 'mandatory', 'final', 'important'];
    const mediumKeywords = ['please', 'request', 'follow-up', 'reminder', 'confirm', 'schedule', 'register'];

    highKeywords.forEach(kw => { if (text.includes(kw)) { score += 15; reasons.push(`Keyword "${kw}" detected`); } });
    mediumKeywords.forEach(kw => { if (text.includes(kw)) score += 5; });

    if (email.labels?.includes('Important')) { score += 20; reasons.push('Marked as Important'); }
    if (!email.isRead) { score += 10; }
    if (extractDates(email.body).length > 0) { score += 15; reasons.push('Deadline mentioned'); }
    if (extractActionItems(email.body).length > 0) { score += 10; reasons.push('Action required'); }
    if (email.from?.email?.includes('.edu') || email.from?.email?.includes('university')) {
      score += 5; reasons.push('Academic sender');
    }

    const confidence = Math.min(99, Math.max(60, score));
    let level = 'low';
    if (score >= 60) level = 'high';
    else if (score >= 30) level = 'medium';

    return {
      level,
      confidence,
      reasons: reasons.slice(0, 4).length > 0 ? reasons.slice(0, 4) : ['Based on content analysis', 'Sender reputation', 'No urgent keywords found'],
    };
  };

  // --- Detect Sentiment ---
  const detectSentiment = (email) => {
    const text = (email.subject + ' ' + email.body).toLowerCase();
    const lang = I18n.getLang();

    const positiveWords = ['congratulations', 'thank', 'pleased', 'happy', 'excited', 'opportunity', 'great', 'excellent', 'good', 'appreciate', 'success', 'achieve', 'well done', 'look forward'];
    const negativeWords = ['urgent', 'suspend', 'error', 'fail', 'problem', 'issue', 'asap', 'immediately', 'warning', 'critical', 'frustrated', 'delay', 'missing', 'waiting', 'disappointed'];
    const neutralWords = ['inform', 'schedule', 'update', 'notice', 'regarding', 'please', 'attached'];

    let posScore = 0, negScore = 0, neuScore = 0;
    positiveWords.forEach(w => { if (text.includes(w)) posScore += 2; });
    negativeWords.forEach(w => { if (text.includes(w)) negScore += 2; });
    neutralWords.forEach(w => { if (text.includes(w)) neuScore += 1; });

    // Use stored sentiment
    if (email.sentiment === 'positive') posScore += 10;
    else if (email.sentiment === 'negative') negScore += 10;
    else neuScore += 10;

    const total = posScore + negScore + neuScore + 1;
    let sentiment = 'neutral';
    let confidence = 70;
    let emotion = 'Informative';
    let reason = 'The email uses neutral, informative language.';

    if (posScore > negScore && posScore > neuScore) {
      sentiment = 'positive';
      confidence = Math.min(95, 60 + posScore * 2);
      emotion = posScore > 15 ? 'Excited' : 'Appreciative';
      reason = 'The sender uses positive, encouraging language and expresses enthusiasm or appreciation.';
    } else if (negScore > posScore) {
      sentiment = 'negative';
      confidence = Math.min(95, 60 + negScore * 2);
      emotion = text.includes('urgent') || text.includes('immediately') ? 'Urgent' :
                text.includes('disappoint') ? 'Frustrated' : 'Concerned';
      reason = 'The email contains urgent, critical, or dissatisfied language indicating a negative emotional tone.';
    } else {
      sentiment = 'neutral';
      confidence = 72;
      emotion = 'Professional';
      reason = 'The email maintains a balanced, professional tone without strong positive or negative indicators.';
    }

    return { sentiment, confidence, emotion, reason };
  };

  // --- Detect Spam ---
  const detectSpam = (email) => {
    const { body, subject, from, spamScore } = email;
    const text = (subject + ' ' + body).toLowerCase();
    const reasons = [];
    let score = (spamScore || 0) * 100;

    if (/sale|off|buy now|limited time|free|winner|prize|claim|click here/i.test(text)) { score += 20; reasons.push('Promotional language detected'); }
    if (/unsubscribe|opt.?out/i.test(text)) { score += 5; reasons.push('Unsubscribe link present'); }
    if (/\$\$|free money|earn \$|make money|passive income/i.test(text)) { score += 30; reasons.push('Financial bait language'); }
    if (from.email.includes('noreply') || from.email.includes('no-reply')) { score += 10; reasons.push('No-reply sender address'); }

    const level = score > 60 ? 'spam' : score > 25 ? 'suspicious' : 'clean';
    return {
      level,
      probability: Math.min(99, Math.round(score)),
      reasons: reasons.slice(0, 4),
      label: level === 'spam' ? '🔴 Likely Spam' : level === 'suspicious' ? '🟡 Possibly Promotional' : '🟢 Not Spam',
    };
  };

  // --- Detect Phishing ---
  const detectPhishing = (email) => {
    const { body, subject, from, phishingScore } = email;
    const text = (subject + ' ' + body).toLowerCase();
    const reasons = [];
    let score = (phishingScore || 0) * 100;

    // Suspicious patterns
    if (/verify.*account|confirm.*credentials|update.*password|suspended|blocked/i.test(text)) { score += 30; reasons.push('Account verification request'); }
    if (/click.*link|click here immediately|verify now/i.test(text)) { score += 20; reasons.push('Urgent link click requested'); }
    if (/atm pin|cvv|credit card|bank account number/i.test(text)) { score += 35; reasons.push('Sensitive financial info requested'); }
    if (/24 hours|48 hours|immediately or/i.test(text)) { score += 15; reasons.push('Artificial urgency created'); }

    // Suspicious domains
    const suspiciousDomains = ['.xyz', '.verify-now', '.secure-', '-verify.', 'secure-login', 'account-update'];
    const emailDomain = from.email.split('@')[1] || '';
    if (suspiciousDomains.some(d => emailDomain.includes(d) || body.includes(d))) {
      score += 35;
      reasons.push('Suspicious domain detected');
    }

    // Impersonation
    const impersonated = ['sbi', 'hdfc', 'icici', 'google', 'amazon', 'paypal', 'bank'];
    if (impersonated.some(b => text.includes(b)) && (score > 30)) {
      reasons.push('Possible brand impersonation');
    }

    // Check for real brands with proper domains
    const trustedDomains = ['google.com', 'amazon.com', 'hdfc.com', 'hdfcbank.com', 'linkedin.com', 'github.com'];
    if (trustedDomains.some(d => from.email.endsWith('@' + d))) {
      score = Math.max(0, score - 30);
    }

    const level = score > 60 ? 'high' : score > 25 ? 'suspicious' : 'safe';
    return {
      level,
      score: Math.min(99, Math.round(score)),
      reasons: reasons.slice(0, 5),
      riskLabel: level === 'high' ? '🔴 High Risk' : level === 'suspicious' ? '🟡 Suspicious' : '🟢 Safe',
      disclaimer: 'AI-assisted security analysis. Not a guaranteed security verdict.',
    };
  };

  // --- Detect Scam ---
  const detectScam = (email) => {
    const phishing = detectPhishing(email);
    const spam = detectSpam(email);
    return {
      isScam: phishing.level === 'high' || spam.level === 'spam',
      riskLevel: phishing.level,
      combinedScore: Math.max(phishing.score, spam.probability),
    };
  };

  // --- Detect Deadline ---
  const detectDeadline = (email) => {
    const dates = extractDates(email.body);
    const times = extractTimes(email.body);
    if (dates.length === 0) return null;

    // Try to pair date with context
    const bodyLines = email.body.split('\n');
    const deadlineLines = bodyLines.filter(l =>
      /deadline|submit|due|by|before|until|confirm|register/i.test(l) &&
      dates.some(d => l.includes(d.replace(/^(?:by|on|before)\s+/i, '')))
    );

    const context = deadlineLines[0]?.trim() || `Deadline: ${dates[0]}`;

    return {
      dates,
      times,
      primaryDate: dates[0],
      primaryTime: times[0] || null,
      context,
      uncertain: !bodyLines.some(l => /deadline|by|before|due/i.test(l) && dates.some(d => l.includes(d.slice(0, 5)))),
    };
  };

  // --- Detect Meeting ---
  const detectMeeting = (email) => {
    return extractMeetingInfo(email.body, email.subject);
  };

  // --- Generate Reply ---
  const generateReply = (email, style = 'professional') => {
    const { from, subject, body } = email;
    const firstName = from.name.split(' ')[0];
    const intent = detectIntent(subject, body);
    const dates = extractDates(body);
    const meeting = extractMeetingInfo(body, subject);
    const lang = I18n.getLang();

    const greetings = {
      professional: `Dear ${firstName},`,
      friendly: `Hi ${firstName}! 😊`,
      formal: `Dear ${firstName},`,
      casual: `Hey ${firstName},`,
      concise: `Hi ${firstName},`,
      detailed: `Dear ${firstName},`,
      positive: `Hi ${firstName}! 😊`,
      apologetic: `Dear ${firstName},`,
    };

    const closings = {
      professional: 'Best regards,\nStudent',
      friendly: 'Cheers! 😊\nStudent',
      formal: 'Yours sincerely,\nStudent',
      casual: 'Thanks!\nStudent',
      concise: 'Thanks,\nStudent',
      detailed: 'With warm regards,\nStudent',
      positive: 'Thanks so much! 😊\nStudent',
      apologetic: 'Sincerely,\nStudent',
    };

    const g = greetings[style] || greetings.professional;
    const c = closings[style] || closings.professional;

    const replies = [];

    // Reply type 1: Acknowledge / Accept
    if (/meeting|interview|call|attend|schedule/i.test(body)) {
      replies.push({
        type: 'Accept / Confirm',
        text: generateAcceptReply(g, c, subject, dates, meeting, style),
      });
    } else if (/deadline|submit|extension|send/i.test(body)) {
      replies.push({
        type: 'Acknowledge',
        text: generateAcknowledgeReply(g, c, subject, style),
      });
    } else {
      replies.push({
        type: 'Positive / Accept',
        text: generatePositiveReply(g, c, subject, style, firstName),
      });
    }

    // Reply type 2: Ask for clarification / Decline
    replies.push({
      type: 'Ask for Clarification',
      text: generateClarificationReply(g, c, subject, style),
    });

    // Reply type 3: Decline / Postpone
    replies.push({
      type: 'Decline / Postpone',
      text: generateDeclineReply(g, c, subject, style),
    });

    return replies;
  };

  const generateAcceptReply = (greeting, closing, subject, dates, meeting, style) => {
    const brief = style === 'concise';
    const dateRef = dates[0] ? ` on ${dates[0]}` : '';
    const meetingRef = meeting ? ` for the ${meeting.title}` : '';

    if (brief) return `${greeting}\n\nConfirmed${dateRef}. I'll be there.\n\n${closing}`;

    return `${greeting}\n\nThank you for reaching out. I am happy to confirm my availability${dateRef}${meetingRef}. I will make sure to be fully prepared.\n\n${dates[0] ? `I have noted the date: ${dates[0]}.` : 'Please let me know if there is anything I should prepare in advance.'}\n\nLooking forward to it!\n\n${closing}`;
  };

  const generateAcknowledgeReply = (greeting, closing, subject, style) => {
    const brief = style === 'concise';
    if (brief) return `${greeting}\n\nAcknowledged. I'll complete this on time.\n\n${closing}`;
    return `${greeting}\n\nThank you for your email regarding "${subject}". I have noted all the requirements and will ensure everything is completed within the specified timeline.\n\nPlease let me know if you need any updates from my side.\n\n${closing}`;
  };

  const generatePositiveReply = (greeting, closing, subject, style, name) => {
    const brief = style === 'concise';
    if (brief) return `${greeting}\n\nThank you! I'll get back to you shortly.\n\n${closing}`;
    if (style === 'apologetic') return `${greeting}\n\nI sincerely apologize for the delayed response. Thank you for your email. I have reviewed the content and will take the necessary action promptly. Please bear with me.\n\n${closing}`;
    return `${greeting}\n\nThank you for your email. I appreciate you reaching out. I have gone through the details and everything looks good from my end.\n\nI will get back to you with a more detailed response shortly.\n\n${closing}`;
  };

  const generateClarificationReply = (greeting, closing, subject, style) => {
    const brief = style === 'concise';
    if (brief) return `${greeting}\n\nCould you clarify a few points before I proceed? Specifically: [your questions here].\n\n${closing}`;
    return `${greeting}\n\nThank you for your email. Before I proceed, I have a few questions I'd like to clarify:\n\n1. Could you provide more details about [specific point]?\n2. Is there a preferred format/method for [requirement]?\n3. Who should I coordinate with if I have further questions?\n\nYour clarification will help me respond more effectively.\n\n${closing}`;
  };

  const generateDeclineReply = (greeting, closing, subject, style) => {
    const brief = style === 'concise';
    if (brief) return `${greeting}\n\nUnfortunately, I'm unable to proceed with this at the current time. I'll reach out when my schedule allows.\n\n${closing}`;
    if (style === 'apologetic') return `${greeting}\n\nI am truly sorry, but I am unable to accommodate this request at this time due to prior commitments. I sincerely apologize for any inconvenience this may cause. I hope we can find an alternative arrangement.\n\n${closing}`;
    return `${greeting}\n\nThank you for thinking of me. Unfortunately, due to existing commitments, I am unable to participate at this time. I apologize for the inconvenience.\n\nI hope we can connect on a future occasion.\n\n${closing}`;
  };

  // --- Generate Follow-up ---
  const generateFollowUp = (email, daysSince = 3) => {
    const { from, subject } = email;
    const firstName = from.name.split(' ')[0];
    return `Dear ${firstName},\n\nI hope you are doing well. I am following up on my previous email regarding "${subject}".\n\nIt has been ${daysSince} day${daysSince !== 1 ? 's' : ''} since my last message, and I wanted to check in to see if you had a chance to review it.\n\nPlease let me know if you need any additional information or if there is anything I can do to assist.\n\nI appreciate your time and look forward to hearing from you.\n\nBest regards,\nStudent`;
  };

  // --- Generate Subject ---
  const generateSubject = (body) => {
    const intent = detectIntent('', body);
    const dates = extractDates(body);
    const dateStr = dates[0] ? ` — ${dates[0]}` : '';

    return [
      `${intent}${dateStr}`,
      `Request: ${body.slice(0, 50).trim().split('\n')[0]}`,
      `Follow-up: ${intent}${dateStr}`,
    ].map(s => s.slice(0, 80));
  };

  // --- Translate / Language handling ---
  const translateEmail = (body, targetLang) => {
    // Demo: return language-tagged note (full translation would need backend API)
    const notes = {
      hi: `[AI Translation — Hindi]\n\n${body}\n\n[नोट: यह एक डेमो अनुवाद है। वास्तविक अनुवाद के लिए बैकएंड AI सेवा की आवश्यकता होगी।]`,
      hinglish: `[AI Translation — Hinglish]\n\n${body}\n\n[Note: Yeh ek demo translation hai. Real translation ke liye backend AI chahiye.]`,
      en: body,
    };
    return notes[targetLang] || body;
  };

  // --- Analyze Tone ---
  const analyzeTone = (text) => {
    const lower = text.toLowerCase();
    if (/please|kindly|appreciate|thank|would|could/i.test(lower)) return 'Polite & Professional';
    if (/immediately|asap|urgent|now|critical/i.test(lower)) return 'Urgent & Direct';
    if (/hello|hi|hey|hope|cheers|enjoy/i.test(lower)) return 'Friendly & Casual';
    if (/hereby|pursuant|regarding|whereas|enclosed/i.test(lower)) return 'Formal & Official';
    return 'Neutral & Informative';
  };

  // --- Analyze Writing ---
  const analyzeWriting = (text) => {
    if (!text || text.trim().length < 10) return null;
    const words = wordCount(text);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 5);
    const avgWordsPerSentence = words / Math.max(sentences.length, 1);

    const grammarScore = Math.min(98, 70 + (words > 20 ? 10 : 0) + (sentences.length > 2 ? 8 : 0) + (avgWordsPerSentence < 30 ? 10 : 0));
    const clarityScore = Math.min(98, 65 + (avgWordsPerSentence < 25 ? 15 : 0) + (words > 30 ? 8 : 0) + (sentences.length > 1 ? 10 : 0));
    const profScore = Math.min(98, 70 + (/dear|regards|sincerely|please|thank/i.test(text) ? 15 : 0) + (words > 50 ? 8 : 0) + (sentences.length > 2 ? 5 : 0));
    const overall = Math.round((grammarScore + clarityScore + profScore) / 3);

    return { grammar: grammarScore, clarity: clarityScore, professionalism: profScore, overall };
  };

  // --- Detect Sensitive Info ---
  const detectSensitiveInfo = (text) => {
    const found = [];
    if (/\b(?:password|passwd|pwd)\s*[:=]\s*\S+/i.test(text)) found.push('Possible password detected');
    if (/\b(?:api[_-]?key|secret[_-]?key|access[_-]?token)\s*[:=]\s*\S+/i.test(text)) found.push('API key or token detected');
    if (/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(text)) found.push('Credit card number pattern detected');
    if (/\b\d{10,12}\b/.test(text)) found.push('Possible account/phone number detected');
    if (/\b(?:aadhar|aadhaar|pan card|ssn|social security)\b/i.test(text)) found.push('Government ID reference detected');
    return found;
  };

  // --- Generate Email (Composer AI) ---
  const generateEmail = ({ to, subject, tone, length, context }) => {
    const toneMap = {
      professional: 'a professional and courteous',
      friendly: 'a warm and friendly',
      formal: 'a formal and official',
      casual: 'a casual and relaxed',
      persuasive: 'a persuasive and compelling',
      apologetic: 'an empathetic and apologetic',
    };

    const lengthMap = {
      short: 'Keep it concise (2-3 sentences).',
      medium: 'Write a balanced email (3-5 sentences).',
      detailed: 'Write a comprehensive email with all necessary details.',
    };

    const toneDesc = toneMap[tone] || 'a professional';
    const lengthDesc = lengthMap[length] || 'Write a balanced email.';

    const recipient = to || 'the recipient';
    const sub = subject || 'the matter';

    return `Dear ${recipient},\n\nI hope this email finds you well. I am writing to you regarding ${sub}.\n\n${context ? context + '\n\n' : ''}I would appreciate your prompt attention to this matter. Please do not hesitate to reach out if you have any questions or require further information.\n\nThank you for your time and consideration.\n\nBest regards,\nStudent`;
  };

  // --- Improve Email ---
  const improveEmail = (text, style = 'professional') => {
    // Demo improvement: add greetings if missing, fix basic structure
    let improved = text.trim();
    if (!improved.match(/^Dear|^Hi|^Hello|^Hey/i)) {
      improved = 'Dear Sir/Madam,\n\n' + improved;
    }
    if (!improved.match(/regards|sincerely|thank you/i)) {
      improved += '\n\nBest regards,\nStudent';
    }
    return improved;
  };

  // --- Voice Summary ---
  const generateVoiceSummary = (email) => {
    const summary = summarizeEmail(email);
    const lang = I18n.getLang();

    if (lang === 'hi') {
      return `यह ईमेल ${email.from.name} की तरफ से है। विषय: ${email.subject}। ${summary.tldr}`;
    } else if (lang === 'hinglish') {
      return `Yeh email ${email.from.name} ki taraf se hai. Subject: ${email.subject}. ${summary.tldr}`;
    }
    return `Email from ${email.from.name}. Subject: ${email.subject}. ${summary.tldr} ${summary.deadlines.length ? 'Deadline: ' + summary.deadlines[0] + '.' : ''} ${summary.actions.length ? 'Action required: ' + summary.actions[0] + '.' : ''}`;
  };

  // --- Ask Inbox ---
  const askInbox = (question, emails) => {
    const q = question.toLowerCase().trim();
    if (!q) return { answer: I18n.t('noDataMsg'), sources: [] };

    // Identify query type
    const isUnread = /unread|haven't read/i.test(q);
    const isUrgent = /urgent|important|high priority|critical/i.test(q);
    const isDeadline = /deadline|due|submit/i.test(q);
    const isMeeting = /meeting|schedule|call|interview/i.test(q);
    const isPendingReply = /reply|respond|pending|unanswered/i.test(q);
    const isSpam = /spam|suspicious|phishing|dangerous/i.test(q);
    const isSummary = /summarize|summary|overview|what do i have/i.test(q);
    const fromMatch = q.match(/from\s+(\w+)/i);

    let answer = '';
    let sources = [];

    if (isSummary) {
      const unread = emails.filter(e => !e.isRead).length;
      const high = emails.filter(e => e.priority === 'high').length;
      const deadlineEmails = emails.filter(e => extractDates(e.body).length > 0);
      answer = `Your inbox has ${emails.length} emails total. ${unread} are unread. ${high} are high priority. ${deadlineEmails.length} emails contain deadlines. ${emails.filter(e => e.spamScore > 0.7).length} spam detected.`;
      sources = emails.filter(e => e.priority === 'high').slice(0, 3);
    } else if (isUnread) {
      const unreadEmails = emails.filter(e => !e.isRead);
      answer = unreadEmails.length > 0
        ? `You have ${unreadEmails.length} unread emails: ${unreadEmails.map(e => `"${e.subject}" from ${e.from.name}`).join('; ')}.`
        : 'You have no unread emails. Your inbox is clear!';
      sources = unreadEmails.slice(0, 5);
    } else if (isUrgent) {
      const urgent = emails.filter(e => e.priority === 'high');
      answer = urgent.length > 0
        ? `${urgent.length} urgent emails found:\n${urgent.map(e => `• "${e.subject}" from ${e.from.name}`).join('\n')}`
        : 'No urgent emails found in your inbox.';
      sources = urgent;
    } else if (isDeadline) {
      const withDeadlines = emails.filter(e => extractDates(e.body).length > 0);
      answer = withDeadlines.length > 0
        ? `Found ${withDeadlines.length} emails with deadlines:\n${withDeadlines.map(e => {
            const d = extractDates(e.body);
            return `• "${e.subject}" — ${d[0]}`;
          }).join('\n')}`
        : 'No specific deadlines found in your inbox.';
      sources = withDeadlines;
    } else if (isMeeting) {
      const meetings = emails.filter(e => /meeting|call|interview|schedule|google meet|zoom/i.test(e.body + e.subject));
      answer = meetings.length > 0
        ? `${meetings.length} emails mention meetings:\n${meetings.map(e => {
            const t = extractTimes(e.body)[0] || '';
            const d = extractDates(e.body)[0] || '';
            return `• "${e.subject}" from ${e.from.name}${d ? ' — ' + d : ''}${t ? ' at ' + t : ''}`;
          }).join('\n')}`
        : 'No meeting-related emails found.';
      sources = meetings;
    } else if (isPendingReply) {
      const pending = emails.filter(e => !e.isRead && e.priority !== 'low');
      answer = pending.length > 0
        ? `${pending.length} emails may need your reply:\n${pending.map(e => `• "${e.subject}" from ${e.from.name}`).join('\n')}`
        : 'No pending replies detected.';
      sources = pending;
    } else if (isSpam) {
      const spam = emails.filter(e => e.spamScore > 0.5 || e.phishingScore > 0.5);
      answer = spam.length > 0
        ? `⚠ Found ${spam.length} suspicious emails:\n${spam.map(e => `• "${e.subject}" from ${e.from.name} — ${e.phishingScore > 0.7 ? '🔴 Phishing Risk' : '🟡 Suspicious'}`).join('\n')}`
        : '🟢 No spam or phishing emails detected.';
      sources = spam;
    } else if (fromMatch) {
      const name = fromMatch[1].toLowerCase();
      const fromEmails = emails.filter(e => e.from.name.toLowerCase().includes(name) || e.from.email.toLowerCase().includes(name));
      answer = fromEmails.length > 0
        ? `Found ${fromEmails.length} email${fromEmails.length > 1 ? 's' : ''} from "${fromMatch[1]}":\n${fromEmails.map(e => `• "${e.subject}" — ${EmailManager.formatTime(e.timestamp)}`).join('\n')}`
        : `${I18n.t('noDataMsg')} No emails from "${fromMatch[1]}" found.`;
      sources = fromEmails;
    } else {
      // Full text search on the question keywords
      const terms = q.split(/\s+/).filter(t => t.length > 3);
      const matched = emails.filter(e => {
        const text = (e.subject + ' ' + e.body + ' ' + e.from.name).toLowerCase();
        return terms.some(t => text.includes(t));
      });
      if (matched.length > 0) {
        answer = `Found ${matched.length} related email${matched.length > 1 ? 's' : ''}:\n${matched.slice(0, 5).map(e => `• "${e.subject}" from ${e.from.name}`).join('\n')}`;
        sources = matched.slice(0, 5);
      } else {
        answer = I18n.t('noDataMsg');
      }
    }

    return { answer, sources };
  };

  return {
    summarizeEmail,
    generateReply,
    generateFollowUp,
    generateSubject,
    translateEmail,
    analyzeTone,
    detectPriority,
    detectSentiment,
    detectSpam,
    detectPhishing,
    detectScam,
    detectDeadline,
    detectMeeting,
    extractActionItems,
    generateVoiceSummary,
    askInbox,
    generateEmail,
    improveEmail,
    analyzeWriting,
    detectSensitiveInfo,
    wordCount,
  };
})();

window.AI = AI;
