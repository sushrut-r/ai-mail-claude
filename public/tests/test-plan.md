# InboxAI — Test Plan

## 1. Functional Testing

### Email Management
| Test | Expected | Status |
|------|----------|--------|
| Load demo emails | 21 emails appear in inbox | ✓ |
| Filter by category (Work/College/Personal/Finance) | Correct emails shown | ✓ |
| Filter unread | Only unread emails shown | ✓ |
| Star/unstar email | Star toggle updates correctly | ✓ |
| Delete email | Email removed from list | ✓ |
| Mark email as spam | Email moves to Spam category | ✓ |
| Open email | Email reader appears with full content | ✓ |

### Compose
| Test | Expected | Status |
|------|----------|--------|
| Open composer | Composer modal opens | ✓ |
| Validate email address | Invalid email shows error | ✓ |
| Save draft | Draft saved to localStorage | ✓ |
| Send email | Shows demo notice, no real send | ✓ |
| Sensitive info detection | Warning shown for passwords/keys | ✓ |

### Search
| Test | Expected | Status |
|------|----------|--------|
| Basic text search | Matching emails shown | ✓ |
| from:name operator | Emails from matching sender | ✓ |
| subject:word operator | Matching subject emails | ✓ |
| is:unread operator | Unread emails only | ✓ |
| is:starred operator | Starred emails only | ✓ |
| has:attachment operator | Emails with attachments | ✓ |
| Empty search | No results state shown | ✓ |

---

## 2. AI Feature Testing

### Summarization
| Test | Expected |
|------|----------|
| Summarize email_001 (Prof Sharma) | TL;DR about deadline extension |
| Summarize email_006 (Phishing) | Urgent account suspend |
| Word count accuracy | Summary words < original words |
| Time saved calculation | Positive number shown |

### Priority Detection
| Test | Expected |
|------|----------|
| email_001 (URGENT deadline) | HIGH priority |
| email_008 (Medium digest) | LOW priority |
| email_018 (Placement drive) | HIGH priority |
| Confidence shown | 60-99% range |

### Sentiment Analysis
| Test | Expected |
|------|----------|
| email_003 (Angry teammate) | Negative, Urgent |
| email_020 (Coursera congratulations) | Positive, Excited |
| email_004 (Bank transaction) | Neutral |

### Phishing Detection
| Test | Expected |
|------|----------|
| email_006 (SBI phishing) | High Risk |
| email_001 (Prof Sharma) | Safe |
| email_004 (HDFC real) | Low risk (domain verified) |
| Disclaimer shown | Always present |

### Spam Detection
| Test | Expected |
|------|----------|
| email_013 (Flipkart sale) | Possibly Promotional |
| email_006 (Fake SBI) | Likely Spam |
| email_001 (College email) | Not Spam |

### Task Extraction
| Test | Expected |
|------|----------|
| email_001 | Submit progress update, Attend meeting |
| email_018 | Register by August 10 |
| email_016 | Upload documents |

### Deadline Extraction
| Test | Expected |
|------|----------|
| email_001 | August 11, 2026 |
| email_016 | August 12, 2026 |
| email_018 | August 10, 2026 |

### Meeting Extraction
| Test | Expected |
|------|----------|
| email_001 | Saturday, 3:00 PM, Google Meet |
| email_002 | August 13, 2:00 PM, Video call |

### Smart Reply Generation
| Test | Expected |
|------|----------|
| Generate for email_001 | 3 reply options |
| Change style to Friendly | Reply tone changes |
| Use Reply button | Opens composer with reply |
| Copy button | Copies to clipboard |

### Ask My Inbox
| Test | Expected |
|------|----------|
| "Which emails are unread?" | Lists unread count and subjects |
| "What are my deadlines?" | Lists emails with dates |
| "Are there suspicious emails?" | Lists high-risk emails |
| "Show emails from Rahul" | Shows email_003, email_007 |
| Unknown query | "I couldn't find that information" |

### Voice Summary
| Test | Expected |
|------|----------|
| Click Play on supported browser | Speech starts |
| Click Pause | Speech pauses |
| Click Stop | Speech stops |
| Select Slow speed | Rate = 0.75 |
| Select Fast speed | Rate = 1.5 |
| Unsupported browser | Fallback message shown |

---

## 3. Security Testing

### XSS Prevention
| Test | Expected |
|------|----------|
| Email body with `<script>alert(1)</script>` | Rendered as text, not executed |
| Search query with HTML | Escaped in results |
| Composer input with tags | Treated as text |
| Sender name with event handler | Not executed |

### Input Validation
| Test | Expected |
|------|----------|
| Login with invalid email | Error shown |
| Empty send | Validation error |
| Mobile number validation | 10-digit check |
| OTP non-digits | Validation fails |

### LocalStorage Safety
| Test | Expected |
|------|----------|
| Corrupt localStorage JSON | App recovers gracefully |
| Missing keys | Fallback values used |
| Overflow storage | Error handled silently |

### Attachment Security
| Test | Expected |
|------|----------|
| .exe attachment display | "🔴 Dangerous" badge |
| .pdf attachment display | "🟢 Safe" badge |
| .zip attachment display | "🟡 Caution" badge |
| No auto-execute | Files never opened/executed |

### Link Safety
| Test | Expected |
|------|----------|
| Suspicious domain links | Flagged in security analysis |
| Trusted domain links | Marked safe |
| Links in phishing email | All flagged |

---

## 4. Accessibility Testing

### Keyboard Navigation
| Test | Expected |
|------|----------|
| Tab through inbox | All items focusable |
| Enter on email item | Opens email |
| Escape closes modals | Modal closes |
| Ctrl+K command palette | Opens and closes |
| Arrow keys in command palette | Navigate options |

### Focus Management
| Test | Expected |
|------|----------|
| Modal opens | Focus moves to first element |
| Modal closes | Focus returns to trigger |
| Toast notification | Announced to screen readers |

### ARIA
| Test | Expected |
|------|----------|
| Nav items have roles | role="button" present |
| Email list has list role | role="list" |
| Live regions update | aria-live announces updates |
| Images have alt text | Or aria-hidden |

### Reduced Motion
| Test | Expected |
|------|----------|
| Enable prefers-reduced-motion | Animations disabled |
| Scroll reveal works | Content visible without animation |
| Voice features work | Not affected by motion settings |

### Contrast
| Test | Expected |
|------|----------|
| Primary text on dark bg | WCAG AA compliant |
| Badge text | Sufficient contrast |
| Muted text | Readable |

---

## 5. Performance Testing

| Test | Expected |
|------|----------|
| Initial load time | < 2s |
| Email list render (21 emails) | < 100ms |
| AI analysis (demo) | < 2s including delay |
| Search debounce | No lag > 300ms |
| No memory leaks | Removed event listeners |
| Intersection Observer | Smooth scroll reveal |

---

## 6. Responsive Testing

| Breakpoint | Test |
|------------|------|
| Desktop 1440px | Full layout, sidebar visible |
| Laptop 1024px | Sidebar condensed |
| Tablet 768px | Single column layout |
| Mobile 375px | Drawer sidebar, stacked cards |
| Touch device | Tilt disabled, large tap targets |

---

## 7. Browser Compatibility

| Browser | Expected |
|---------|----------|
| Chrome 120+ | Full feature support |
| Firefox 120+ | Full feature support |
| Safari 17+ | Full support, voice may vary |
| Edge 120+ | Full feature support |
| Mobile Chrome | Responsive, voice supported |
| Mobile Safari | Responsive, voice may be limited |
