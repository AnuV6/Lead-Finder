// ui.js — DOM rendering helpers

export function renderLeadRow(lead) {
  const tr = document.createElement('tr');
  tr.dataset.id = lead.id;
  tr.dataset.level = lead.scoreLevel || 'unknown';
  tr.dataset.hasWebsite = lead.website ? 'yes' : 'no';
  tr.dataset.isWordpress = lead.audit?.isWordPress ? 'yes' : 'no';

  // Score badge
  const scoreBadgeClass = lead.scoreLevel === 'hot' ? 'score-hot' :
    lead.scoreLevel === 'warm' ? 'score-warm' : 'score-cold';

  // CMS badge
  let cmsHtml = '';
  if (!lead.website) {
    cmsHtml = '<span class="cms-badge cms-none">No Site</span>';
  } else if (lead.audit?.cms) {
    const cmsClass = lead.audit.isWordPress ? 'cms-wordpress' : 'cms-detected';
    cmsHtml = `<span class="cms-badge ${cmsClass}">${lead.audit.cms}</span>`;
  } else if (lead.audit) {
    cmsHtml = '<span class="cms-badge cms-custom">Custom</span>';
  } else {
    cmsHtml = '<span class="cms-badge" style="opacity:0.5">-</span>';
  }

  // Speed
  let speedHtml = '-';
  if (lead.audit?.mobile) {
    const s = lead.audit.mobile.score;
    const dotClass = s >= 70 ? 'speed-good' : s >= 40 ? 'speed-avg' : 'speed-bad';
    speedHtml = `<div class="speed-indicator"><span class="speed-dot ${dotClass}"></span>${s}/100</div>`;
  }

  // Reviews display
  let reviewsHtml = '<span style="opacity:0.4">-</span>';
  const rc = lead.reviewCount || 0;
  const rt = lead.rating || 0;
  if (rc > 0 || rt > 0) {
    const starHtml = rt ? `<span style="color:#f5c518">${rt}</span> ` : '';
    const viability = rc >= 50 ? 'color:var(--accent)' : rc >= 10 ? 'color:var(--warning)' : 'opacity:0.7';
    reviewsHtml = `<span style="${viability}">${starHtml}(${rc})</span>`;
  }

  // Website display
  let websiteHtml = '<span style="color:var(--hot)">None</span>';
  if (lead.website) {
    const shortUrl = lead.website.replace(/https?:\/\/(www\.)?/, '').slice(0, 30);
    websiteHtml = `<a class="website-link" href="${lead.website}" target="_blank">${shortUrl}</a>`;
  }

  tr.innerHTML = `
    <td><div class="score-badge ${scoreBadgeClass}">${lead.score ?? '-'}</div></td>
    <td>
      <div class="business-info">
        <span class="business-name">${escapeHtml(lead.name)}</span>
        <span class="business-address">${escapeHtml(lead.address)}</span>
        ${lead.phone ? `<span class="business-address">${escapeHtml(lead.phone)}</span>` : ''}
      </div>
    </td>
    <td>${formatCategory(lead.category)}</td>
    <td>${websiteHtml}</td>
    <td>${cmsHtml}</td>
    <td>${speedHtml}</td>
    <td>
      <div class="actions-cell">
        <a class="btn btn-sm btn-secondary" href="${getGoogleMapsUrl(lead)}" target="_blank" title="Open in Google Maps">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5.4 8 12 8 12s8-6.6 8-12a8 8 0 0 0-8-8z"/></svg>
          Map
        </a>
        ${lead.website ? `<button class="btn btn-sm btn-secondary audit-btn" data-id="${lead.id}" title="Run Audit">Audit</button>` : ''}
        <button class="btn btn-sm btn-primary pitch-btn" data-id="${lead.id}" title="Generate Pitch">Pitch</button>
      </div>
    </td>
  `;

  return tr;
}

export function renderAuditDetail(lead) {
  const a = lead.audit;
  if (!a) return '<p>No audit data available. Click "Audit" to analyze this site.</p>';

  let html = '<div class="audit-grid">';

  // Mobile score
  if (a.mobile) {
    const cls = a.mobile.score >= 70 ? 'good' : a.mobile.score >= 40 ? 'avg' : 'bad';
    html += `<div class="audit-metric">
      <div class="audit-metric-label">Mobile Speed</div>
      <div class="audit-metric-value ${cls}">${a.mobile.score}/100</div>
    </div>`;
  }

  // Desktop score
  if (a.desktop) {
    const cls = a.desktop.score >= 70 ? 'good' : a.desktop.score >= 40 ? 'avg' : 'bad';
    html += `<div class="audit-metric">
      <div class="audit-metric-label">Desktop Speed</div>
      <div class="audit-metric-value ${cls}">${a.desktop.score}/100</div>
    </div>`;
  }

  // SSL
  html += `<div class="audit-metric">
    <div class="audit-metric-label">SSL (HTTPS)</div>
    <div class="audit-metric-value ${a.ssl ? 'good' : 'bad'}">${a.ssl ? 'Secure' : 'Not Secure'}</div>
  </div>`;

  // CMS
  html += `<div class="audit-metric">
    <div class="audit-metric-label">CMS Detected</div>
    <div class="audit-metric-value ${a.isWordPress ? 'avg' : 'good'}">${a.isWordPress ? `WordPress (${a.plugins} plugins)` : 'Custom / Other'}</div>
  </div>`;

  // Core Web Vitals
  if (a.mobile) {
    html += `<div class="audit-metric">
      <div class="audit-metric-label">LCP (Largest Paint)</div>
      <div class="audit-metric-value">${a.mobile.lcp}</div>
    </div>`;
    html += `<div class="audit-metric">
      <div class="audit-metric-label">CLS (Layout Shift)</div>
      <div class="audit-metric-value">${a.mobile.cls}</div>
    </div>`;
    html += `<div class="audit-metric">
      <div class="audit-metric-label">FCP (First Paint)</div>
      <div class="audit-metric-value">${a.mobile.fcp}</div>
    </div>`;
    html += `<div class="audit-metric">
      <div class="audit-metric-label">TBT (Blocking Time)</div>
      <div class="audit-metric-value">${a.mobile.tbt}</div>
    </div>`;
  }

  html += '</div>';

  // Issues list
  if (lead.reasons && lead.reasons.length > 0) {
    html += '<div class="audit-issues"><h3>Issues Found</h3>';
    lead.reasons.forEach(reason => {
      const color = reason.includes('security') || reason.includes('Not Secure') || reason.includes('No website')
        ? 'var(--danger)' : 'var(--warning)';
      html += `<div class="issue-item"><span class="issue-icon" style="background:${color}"></span>${escapeHtml(reason)}</div>`;
    });
    html += '</div>';
  }

  return html;
}

export function updateStats(leads) {
  document.getElementById('stat-total').textContent = leads.length;
  document.getElementById('stat-no-site').textContent = leads.filter(l => !l.website).length;
  document.getElementById('stat-wordpress').textContent = leads.filter(l => l.audit?.isWordPress).length;
  document.getElementById('stat-hot').textContent = leads.filter(l => l.scoreLevel === 'hot').length;
}

export function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function formatCategory(cat) {
  if (!cat) return '-';
  return cat.split('.').pop().replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function getGoogleMapsUrl(lead) {
  if (lead.lat && lead.lon) {
    const q = encodeURIComponent(lead.name || '');
    return `https://www.google.com/maps/search/${q}/@${lead.lat},${lead.lon},17z`;
  }
  const query = encodeURIComponent(`${lead.name} ${lead.address}`);
  return `https://www.google.com/maps/search/${query}`;
}

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
