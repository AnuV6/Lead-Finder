// main.js — Application controller

import './index.css';
import { updateCreditUI } from './credits.js';
import { searchBusinesses } from './search.js';
import { auditWebsite } from './analyzer.js';
import { scoreLead } from './scorer.js';
import { generatePitch, generateEmailDraft } from './pitcher.js';
import { exportCSV, copyToClipboard } from './export.js';
import { renderLeadRow, renderAuditDetail, updateStats, showToast } from './ui.js';

// ===================== State =====================
let leads = [];
let currentFilter = 'all';
let sortBy = 'score';
let sortAsc = false;

// ===================== Init =====================
function init() {
  updateCreditUI();
  loadSettings();
  bindEvents();

  // Check if API keys are set
  const geoKey = localStorage.getItem('leadfinder_geoapify_key');
  const psiKey = localStorage.getItem('leadfinder_psi_key');
  if (!geoKey || !psiKey) {
    showSettingsModal();
  }
}

// ===================== Settings =====================
function loadSettings() {
  const fields = {
    'geoapify-key': 'leadfinder_geoapify_key',
    'psi-key': 'leadfinder_psi_key',
    'user-name': 'leadfinder_user_name',
    'user-email': 'leadfinder_user_email',
  };
  Object.entries(fields).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) el.value = localStorage.getItem(key) || '';
  });
}

function saveSettings() {
  const fields = {
    'geoapify-key': 'leadfinder_geoapify_key',
    'psi-key': 'leadfinder_psi_key',
    'user-name': 'leadfinder_user_name',
    'user-email': 'leadfinder_user_email',
  };
  Object.entries(fields).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) localStorage.setItem(key, el.value.trim());
  });
  hideModal('settings-modal');
  showToast('Settings saved');
}

// ===================== Modal helpers =====================
function showSettingsModal() {
  loadSettings();
  document.getElementById('settings-modal').classList.remove('hidden');
}

function showModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function hideModal(id) {
  document.getElementById(id).classList.add('hidden');
}

// ===================== Search =====================
async function handleSearch() {
  const location = document.getElementById('search-location').value.trim();
  const category = document.getElementById('search-category').value;
  const radius = document.getElementById('search-radius').value;

  if (!location) {
    showToast('Enter a location to search');
    return;
  }

  const searchBtn = document.getElementById('search-btn');
  const loadingEl = document.getElementById('loading-indicator');
  const loadingText = document.getElementById('loading-text');
  const resultsSection = document.getElementById('results-section');

  searchBtn.disabled = true;
  resultsSection.classList.remove('hidden');
  loadingEl.classList.remove('hidden');
  loadingText.textContent = 'Searching businesses...';
  document.getElementById('leads-tbody').innerHTML = '';

  try {
    const { results, resolvedLocation } = await searchBusinesses(location, category, parseInt(radius));
    leads = results;

    // Auto-score leads without website
    leads.forEach(lead => {
      if (!lead.website) {
        const { score, scoreLevel, reasons } = scoreLead(lead);
        lead.score = score;
        lead.scoreLevel = scoreLevel;
        lead.reasons = reasons;
      }
    });

    // Sort by score descending
    sortLeads();
    renderTable();
    updateStats(leads);

    loadingEl.classList.add('hidden');
    document.getElementById('results-title').textContent = `${leads.length} businesses found near ${resolvedLocation}`;
    showToast(`Found ${leads.length} businesses`);
  } catch (err) {
    loadingEl.classList.add('hidden');
    showToast(err.message);
  }

  searchBtn.disabled = false;
}

// ===================== Audit =====================
async function handleAudit(leadId) {
  const lead = leads.find(l => l.id === leadId);
  if (!lead || !lead.website) return;

  const btn = document.querySelector(`.audit-btn[data-id="${leadId}"]`);
  if (btn) {
    btn.disabled = true;
    btn.textContent = '...';
  }

  try {
    lead.audit = await auditWebsite(lead.website);
    const { score, scoreLevel, reasons } = scoreLead(lead);
    lead.score = score;
    lead.scoreLevel = scoreLevel;
    lead.reasons = reasons;

    renderTable();
    updateStats(leads);
    showToast(`Audited: ${lead.name}`);
  } catch (err) {
    showToast(`Audit failed: ${err.message}`);
  }

  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Audit';
  }
}

async function handleAuditAll() {
  const withSites = leads.filter(l => l.website && !l.audit);
  if (withSites.length === 0) {
    showToast('No unaudited sites found');
    return;
  }

  const loadingEl = document.getElementById('loading-indicator');
  const loadingText = document.getElementById('loading-text');
  loadingEl.classList.remove('hidden');

  const auditBtn = document.getElementById('audit-all-btn');
  auditBtn.disabled = true;

  for (let i = 0; i < withSites.length; i++) {
    const lead = withSites[i];
    loadingText.textContent = `Auditing ${i + 1}/${withSites.length}: ${lead.name}...`;

    try {
      lead.audit = await auditWebsite(lead.website);
      const { score, scoreLevel, reasons } = scoreLead(lead);
      lead.score = score;
      lead.scoreLevel = scoreLevel;
      lead.reasons = reasons;
      renderTable();
      updateStats(leads);
    } catch (err) {
      // Skip failed audits
    }

    // Small delay to avoid rate limiting
    if (i < withSites.length - 1) {
      await new Promise(r => setTimeout(r, 1500));
    }
  }

  loadingEl.classList.add('hidden');
  auditBtn.disabled = false;
  showToast(`Audited ${withSites.length} sites`);
}

// ===================== Pitch =====================
function handlePitch(leadId) {
  const lead = leads.find(l => l.id === leadId);
  if (!lead) return;

  const pitch = generatePitch(lead);
  document.getElementById('pitch-title').textContent = `Pitch for ${lead.name}`;
  document.getElementById('pitch-content').textContent = pitch;

  // Store current lead for email action
  document.getElementById('pitch-modal').dataset.leadId = leadId;
  showModal('pitch-modal');
}

function handleAuditDetail(leadId) {
  const lead = leads.find(l => l.id === leadId);
  if (!lead) return;

  document.getElementById('audit-title').textContent = `Audit: ${lead.name}`;
  document.getElementById('audit-body').innerHTML = renderAuditDetail(lead);
  showModal('audit-modal');
}

// ===================== Sorting & Filtering =====================
function sortLeads() {
  leads.sort((a, b) => {
    let aVal, bVal;
    switch (sortBy) {
      case 'score':
        aVal = a.score ?? -1;
        bVal = b.score ?? -1;
        break;
      case 'name':
        aVal = (a.name || '').toLowerCase();
        bVal = (b.name || '').toLowerCase();
        return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      case 'speed':
        aVal = a.audit?.mobile?.score ?? -1;
        bVal = b.audit?.mobile?.score ?? -1;
        break;
      case 'website':
        aVal = a.website ? 1 : 0;
        bVal = b.website ? 1 : 0;
        break;
      case 'reviews':
        aVal = a.reviewCount ?? 0;
        bVal = b.reviewCount ?? 0;
        break;
      default:
        aVal = a.score ?? -1;
        bVal = b.score ?? -1;
    }
    return sortAsc ? aVal - bVal : bVal - aVal;
  });
}

function filterLeads() {
  const highReviews = document.getElementById('filter-high-reviews')?.checked;
  return leads.filter(lead => {
    // Apply high reviews filter
    if (highReviews && (lead.reviewCount || 0) < 1000) return false;

    switch (currentFilter) {
      case 'hot': return lead.scoreLevel === 'hot';
      case 'warm': return lead.scoreLevel === 'warm';
      case 'cold': return lead.scoreLevel === 'cold';
      case 'no-website': return !lead.website;
      case 'wordpress': return lead.audit?.isWordPress;
      default: return true;
    }
  });
}

// ===================== Render =====================
function renderTable() {
  const tbody = document.getElementById('leads-tbody');
  tbody.innerHTML = '';
  const filtered = filterLeads();
  filtered.forEach(lead => {
    tbody.appendChild(renderLeadRow(lead));
  });
}

// ===================== Events =====================
function bindEvents() {
  // Search
  document.getElementById('search-btn').addEventListener('click', handleSearch);
  document.getElementById('search-location').addEventListener('keydown', e => {
    if (e.key === 'Enter') handleSearch();
  });

  // Settings
  document.getElementById('settings-btn').addEventListener('click', showSettingsModal);
  document.getElementById('save-settings').addEventListener('click', saveSettings);
  document.getElementById('settings-close').addEventListener('click', () => hideModal('settings-modal'));

  // Modal overlays
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', () => {
      overlay.closest('.modal').classList.add('hidden');
    });
  });

  // Pitch modal
  document.getElementById('pitch-close').addEventListener('click', () => hideModal('pitch-modal'));
  document.getElementById('copy-pitch').addEventListener('click', async () => {
    const text = document.getElementById('pitch-content').textContent;
    const ok = await copyToClipboard(text);
    showToast(ok ? 'Pitch copied to clipboard' : 'Failed to copy');
  });
  document.getElementById('send-email').addEventListener('click', () => {
    const leadId = document.getElementById('pitch-modal').dataset.leadId;
    const lead = leads.find(l => l.id === leadId);
    if (lead) {
      const mailto = generateEmailDraft(lead);
      window.open(mailto, '_blank');
    }
  });

  // Audit modal
  document.getElementById('audit-close').addEventListener('click', () => hideModal('audit-modal'));

  // Audit all
  document.getElementById('audit-all-btn').addEventListener('click', handleAuditAll);

  // Export CSV
  document.getElementById('export-csv-btn').addEventListener('click', () => {
    if (leads.length === 0) {
      showToast('No leads to export');
      return;
    }
    exportCSV(leads);
    showToast('CSV exported');
  });

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderTable();
    });
  });

  // High reviews checkbox
  document.getElementById('filter-high-reviews')?.addEventListener('change', () => renderTable());

  // Sortable columns
  document.querySelectorAll('th.sortable').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.sort;
      if (sortBy === col) {
        sortAsc = !sortAsc;
      } else {
        sortBy = col;
        sortAsc = false;
      }
      sortLeads();
      renderTable();
    });
  });

  // Delegated events for table buttons
  document.getElementById('leads-tbody').addEventListener('click', e => {
    const auditBtn = e.target.closest('.audit-btn');
    const pitchBtn = e.target.closest('.pitch-btn');
    const scoreBadge = e.target.closest('.score-badge');

    if (auditBtn) handleAudit(auditBtn.dataset.id);
    if (pitchBtn) handlePitch(pitchBtn.dataset.id);
    if (scoreBadge) {
      const tr = scoreBadge.closest('tr');
      const id = tr?.dataset?.id;
      if (id) {
        const lead = leads.find(l => l.id === id);
        if (lead?.audit) handleAuditDetail(id);
      }
    }
  });
}

// ===================== Start =====================
document.addEventListener('DOMContentLoaded', init);
