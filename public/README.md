# 🤖 InboxAI — AI-Powered Email Assistant

> **Hackathon Submission** | HTML5 + CSS3 + Vanilla JavaScript | GitHub Pages Ready

## 🚀 Live Demo
Deploy to GitHub Pages — works as a fully static application.

---

## 📋 Problem Statement

Professionals and students receive a large number of emails daily. Manually reading, understanding, organizing and responding to every email results in:

- ❌ Missed important messages
- ❌ Delayed responses  
- ❌ Missed deadlines
- ❌ Forgotten tasks
- ❌ Inbox overload
- ❌ Security risks from phishing

**InboxAI solves this by intelligently analyzing emails and providing actionable insights.**

---

## ✨ Core Features

| Feature | Description |
|---------|-------------|
| 🧠 **AI Summarization** | TL;DR, key points, intent, people mentioned, time saved |
| ↩️ **Smart Replies** | 3 context-aware replies with 8 tone styles |
| ⚡ **Priority Detection** | High/Medium/Low with confidence % and reasoning |
| ✅ **Task Extraction** | Auto-extract action items and deadlines |
| 📅 **Deadline Detection** | Detect and create calendar reminders |
| 🛡 **Phishing Detection** | Analyze links, sender, urgency, impersonation |
| 🚫 **Spam Detection** | Classify and filter spam emails |
| 💭 **Sentiment Analysis** | Positive/Negative/Neutral with emotion detection |
| 🗓 **Meeting Extraction** | Extract title, date, time, link from emails |

## 🌟 Bonus Features

| Feature | Description |
|---------|-------------|
| 🌐 **Multilingual** | English, Hindi (हिन्दी), Hinglish |
| 🔊 **Voice Summary** | Web Speech API with speed control |
| 🤖 **Ask My Inbox** | Natural language inbox queries |
| 📊 **Analytics** | Charts for email patterns, sentiment, priority |
| 📅 **Calendar** | Event management with email extraction |
| ✏️ **AI Composer** | Generate, improve, analyze emails |
| 📝 **Writing Analysis** | Grammar, clarity, professionalism scores |
| 🔐 **Security Center** | Inbox security score, threat dashboard |
| ⌨️ **Command Palette** | Ctrl+K for rapid navigation |
| 👥 **Contacts** | Auto-extracted from emails |
| 🔔 **Notifications** | Smart notification center |
| 📱 **Responsive** | Mobile-friendly with drawer navigation |

---

## 🏗 Architecture

```
InboxAI (Static Web App)
│
├── Frontend (Pure HTML/CSS/JS)
│   ├── index.html          ← Single page application
│   ├── css/
│   │   ├── style.css       ← Design system & base
│   │   ├── components.css  ← UI components
│   │   ├── animations.css  ← Motion system
│   │   └── responsive.css  ← Responsive breakpoints
│   │
│   ├── js/
│   │   ├── app.js          ← Main controller
│   │   ├── ai.js           ← Demo AI engine
│   │   ├── email.js        ← Email management
│   │   ├── ui.js           ← DOM utilities
│   │   ├── storage.js      ← LocalStorage wrapper
│   │   ├── i18n.js         ← Internationalization
│   │   ├── security.js     ← Frontend security
│   │   ├── analytics.js    ← Charts & stats
│   │   ├── calendar.js     ← Calendar events
│   │   ├── search.js       ← Search & highlight
│   │   └── voice.js        ← Web Speech API
│   │
│   └── data/
│       └── demo-emails.json ← 21 realistic demo emails
│
└── (Future) Backend
    ├── API Gateway
    ├── AI Service Layer (OpenAI / Gemini)
    └── Email Provider Integration
```

---

## 🔧 Tech Stack

- **HTML5** — Semantic markup, ARIA roles, accessible forms
- **CSS3** — Custom properties, Grid, Flexbox, animations, responsive
- **Vanilla JavaScript ES6+** — Modules, async/await, Intersection Observer, Web Speech API

**Zero dependencies.** No frameworks, no libraries, no build tools.

---

## 🚀 Deployment (GitHub Pages)

```bash
# 1. Fork/clone the repository
git clone https://github.com/USERNAME/inboxai.git

# 2. Push to GitHub
git push origin main

# 3. Enable GitHub Pages
# Go to Settings → Pages → Source: main branch → /root
# Your app will be live at: https://USERNAME.github.io/inboxai/
```

> All paths are relative (./css/, ./js/, ./data/) — works from any subdirectory.

---

## 🔬 Demo Mode

The app works entirely in **Demo Mode** without any backend or API keys.

**What works in Demo Mode:**
- ✅ All 21 realistic demo emails
- ✅ AI summarization (pattern-based)
- ✅ Priority detection
- ✅ Sentiment analysis
- ✅ Phishing/spam detection
- ✅ Task & deadline extraction
- ✅ Smart reply generation
- ✅ Voice summaries
- ✅ Ask My Inbox queries
- ✅ All UI features

**Demo Login:** Any email + any password, or click "Try Demo"

---

## 🔒 Security Architecture

### Demo Mode (Current)
```
User → Browser → Demo AI Engine (local) → No external calls
```

### Future Production Architecture
```
User → Frontend (No API Keys)
     ↓
     API Gateway (HTTPS)
     ↓
     Secure Backend (Node.js/Python)
     ↓
     AI Service Layer
     ├── OpenAI GPT-4o API (OPENAI_API_KEY in .env)
     ├── Google Gemini API (GEMINI_API_KEY in .env)
     └── Email Provider (Gmail API, OAuth2)
```

**Never expose API keys in frontend JavaScript.**

### Security Practices
- ✅ XSS prevention: `textContent` for user data, `escapeForDisplay()` for HTML
- ✅ No innerHTML with untrusted content
- ✅ Input validation on all forms
- ✅ No API keys in source code
- ✅ No real passwords stored
- ✅ Safe attachment display (no execution)
- ✅ Link safety analysis

---

## 🌐 AI Integration Guide (Future)

### OpenAI Integration
```javascript
// BACKEND ONLY — Never in frontend
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post('/api/summarize', async (req, res) => {
  const { emailBody } = req.body;
  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: `Summarize: ${emailBody}` }]
  });
  res.json({ summary: response.choices[0].message.content });
});
```

### Frontend API Call
```javascript
// Frontend calls YOUR backend, not OpenAI directly
const response = await fetch('/api/summarize', {
  method: 'POST',
  body: JSON.stringify({ emailBody: email.body })
});
```

---

## ♿ Accessibility

- Semantic HTML5 (nav, main, section, article, aside)
- ARIA roles and labels
- Keyboard navigation throughout
- Focus management in modals
- `aria-live` regions for dynamic updates
- Sufficient color contrast
- `prefers-reduced-motion` support
- Touch-friendly 44px tap targets

---

## 📊 Performance

- No JavaScript frameworks = smaller bundle
- Event delegation for email lists
- Debounced search (300ms)
- Intersection Observer for scroll animations
- CSS transforms for animations (no layout thrashing)
- Lazy rendering with setTimeout simulation
- Efficient localStorage with error handling

---

## 🧪 Testing

See `tests/test-plan.md` for complete testing strategy covering:
- Functional testing (20+ test cases)
- AI feature testing (15+ scenarios)
- Security testing (XSS, validation, localStorage)
- Accessibility testing (keyboard, ARIA, contrast)
- Responsive testing (4 breakpoints)

---

## 🛡 Privacy

- ✅ No real emails collected
- ✅ Demo data stored only in browser localStorage
- ✅ No tracking, analytics, or telemetry
- ✅ No cookies
- ✅ No external API calls in demo mode
- ✅ Clear all data option in Settings

---

## 📱 Browser Support

| Browser | Version | Support |
|---------|---------|---------|
| Chrome | 90+ | ✅ Full |
| Firefox | 90+ | ✅ Full |
| Safari | 14+ | ✅ Full |
| Edge | 90+ | ✅ Full |

Voice synthesis requires browser support for Web Speech API (Chrome, Edge, Safari).

---

## 🚧 Known Limitations

1. **Demo AI** — Uses pattern matching, not a real LLM. Accuracy is limited.
2. **Voice API** — Not available in all browsers (Firefox limited).
3. **No real email** — Cannot connect to Gmail/Outlook without a backend.
4. **localStorage size** — ~5MB limit; large email volumes may not persist.

---

## 🔮 Future Improvements

1. Backend API with OpenAI/Gemini integration
2. Gmail OAuth2 integration for real emails
3. PWA with offline support and push notifications
4. Email thread summarization
5. Smart scheduling with Google Calendar API
6. Multi-account support
7. Export to PDF/CSV
8. Team collaboration features
9. Custom AI model fine-tuning
10. End-to-end encryption

---

Built with ❤️ using HTML5 + CSS3 + Vanilla JavaScript ES6+
