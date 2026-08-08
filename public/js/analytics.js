'use strict';

/* ============================================
   ANALYTICS MODULE — Charts & Stats
   ============================================ */
const Analytics = (() => {

  // ---- Draw Bar Chart (pure CSS/HTML) ----
  const drawBarChart = (container, data, options = {}) => {
    if (!container) return;
    const { labels, values, colors } = data;
    const maxVal = Math.max(...values, 1);
    const height = options.height || 160;

    let html = `<div class="bar-chart" style="height:${height}px" role="img" aria-label="Bar chart">`;
    labels.forEach((label, i) => {
      const val = values[i] || 0;
      const barHeight = Math.round((val / maxVal) * (height - 30));
      const color = colors?.[i] || 'linear-gradient(180deg, var(--color-primary), var(--color-primary-dark))';
      html += `
        <div class="bar-item">
          <div class="bar-value">${val}</div>
          <div class="bar-fill" style="height:${barHeight}px;background:${color}" aria-valuenow="${val}"></div>
          <div class="bar-label">${Security.escapeForDisplay(label)}</div>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;
  };

  // ---- Draw Donut Chart (SVG) ----
  const drawDonutChart = (container, data, options = {}) => {
    if (!container) return;
    const { segments } = data;
    const size = options.size || 160;
    const radius = options.radius || 60;
    const strokeWidth = options.strokeWidth || 20;
    const cx = size / 2, cy = size / 2;
    const circumference = 2 * Math.PI * radius;
    const total = segments.reduce((s, d) => s + d.value, 0);

    let offset = 0;
    let paths = '';

    segments.forEach(seg => {
      if (seg.value <= 0) return;
      const fraction = seg.value / Math.max(total, 1);
      const dash = fraction * circumference;
      const gap = circumference - dash;

      paths += `<circle
        cx="${cx}" cy="${cy}" r="${radius}"
        fill="none"
        stroke="${seg.color}"
        stroke-width="${strokeWidth}"
        stroke-dasharray="${dash} ${gap}"
        stroke-dashoffset="${-offset}"
        stroke-linecap="round"
        class="donut-segment"
        aria-label="${Security.escapeForDisplay(seg.label)}: ${seg.value}"
      />`;
      offset += dash;
    });

    const centerLabel = options.centerLabel || '';
    const centerValue = options.centerValue ?? total;

    container.innerHTML = `
      <div class="donut-chart" style="width:${size}px;height:${size}px;position:relative;margin:0 auto;">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">
          <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="var(--bg-surface-3)" stroke-width="${strokeWidth}"/>
          ${paths}
        </svg>
        <div class="donut-center-text">
          <div class="donut-center-value">${centerValue}</div>
          <div class="donut-center-label">${Security.escapeForDisplay(centerLabel)}</div>
        </div>
      </div>`;

    // Legend
    if (options.showLegend) {
      let legend = '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;justify-content:center">';
      segments.forEach(seg => {
        legend += `<div style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-secondary)">
          <div style="width:10px;height:10px;border-radius:50%;background:${seg.color};flex-shrink:0"></div>
          <span>${Security.escapeForDisplay(seg.label)} (${seg.value})</span>
        </div>`;
      });
      legend += '</div>';
      container.innerHTML += legend;
    }
  };

  // ---- Animated counter ----
  const animateCounter = (el, targetVal, duration = 1200, prefix = '', suffix = '') => {
    if (!el) return;
    const startVal = 0;
    const startTime = performance.now();

    const update = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const current = Math.round(startVal + eased * (targetVal - startVal));
      el.textContent = prefix + current.toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  };

  // ---- Animate all counters in container ----
  const animateCounters = (container) => {
    const counters = container?.querySelectorAll('[data-count]');
    if (!counters) return;
    counters.forEach(el => {
      const target = parseInt(el.dataset.count, 10);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      if (!isNaN(target)) animateCounter(el, target, 1200, prefix, suffix);
    });
  };

  // ---- Generate analytics data from emails ----
  const getAnalyticsData = (emails) => {
    const now = new Date();
    const dayMs = 86400000;

    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now - (6 - i) * dayMs);
      return d.toLocaleDateString('en-IN', { weekday: 'short' });
    });

    const emailsPerDay = last7Days.map((day, i) => {
      const date = new Date(now - (6 - i) * dayMs);
      return emails.filter(e => {
        const d = new Date(e.timestamp);
        return d.toDateString() === date.toDateString();
      }).length;
    });

    const categories = {};
    emails.forEach(e => {
      categories[e.category] = (categories[e.category] || 0) + 1;
    });

    const priority = {
      high: emails.filter(e => e.priority === 'high').length,
      medium: emails.filter(e => e.priority === 'medium').length,
      low: emails.filter(e => e.priority === 'low').length,
    };

    const sentiment = {
      positive: emails.filter(e => e.sentiment === 'positive').length,
      neutral: emails.filter(e => e.sentiment === 'neutral').length,
      negative: emails.filter(e => e.sentiment === 'negative').length,
    };

    return {
      last7Days,
      emailsPerDay,
      categories,
      priority,
      sentiment,
      totalEmails: emails.length,
      unread: emails.filter(e => !e.isRead).length,
      starred: emails.filter(e => e.isStarred).length,
      withAttachments: emails.filter(e => e.hasAttachment).length,
      responseRate: Math.round((emails.filter(e => e.category === 'Sent').length / Math.max(emails.length, 1)) * 100),
    };
  };

  return { drawBarChart, drawDonutChart, animateCounter, animateCounters, getAnalyticsData };
})();

window.Analytics = Analytics;
