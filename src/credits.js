// credits.js — API quota tracking with localStorage persistence

const SEARCH_LIMIT = 3000;
const AUDIT_LIMIT = 25000;
const STORAGE_KEY = 'leadfinder_credits';

function getTodayKey() {
    return new Date().toISOString().slice(0, 10);
}

function loadCredits() {
    try {
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (data && data.date === getTodayKey()) {
            return data;
        }
    } catch (e) { /* ignore */ }
    const fresh = { date: getTodayKey(), search: 0, audit: 0 };
    saveCredits(fresh);
    return fresh;
}

function saveCredits(credits) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(credits));
}

export function getCredits() {
    return loadCredits();
}

export function useSearchCredit(count = 1) {
    const credits = loadCredits();
    if (credits.search + count > SEARCH_LIMIT) {
        return false;
    }
    credits.search += count;
    saveCredits(credits);
    updateCreditUI(credits);
    return true;
}

export function useAuditCredit(count = 1) {
    const credits = loadCredits();
    if (credits.audit + count > AUDIT_LIMIT) {
        return false;
    }
    credits.audit += count;
    saveCredits(credits);
    updateCreditUI(credits);
    return true;
}

export function canSearch() {
    return loadCredits().search < SEARCH_LIMIT;
}

export function canAudit() {
    return loadCredits().audit < AUDIT_LIMIT;
}

export function updateCreditUI(credits) {
    if (!credits) credits = loadCredits();

    const searchPct = (credits.search / SEARCH_LIMIT) * 100;
    const auditPct = (credits.audit / AUDIT_LIMIT) * 100;

    const searchFill = document.getElementById('search-credit-fill');
    const auditFill = document.getElementById('audit-credit-fill');
    const searchCount = document.getElementById('search-credit-count');
    const auditCount = document.getElementById('audit-credit-count');

    if (searchFill) {
        searchFill.style.width = searchPct + '%';
        searchFill.className = 'credit-bar-fill' + getBarClass(searchPct);
    }
    if (auditFill) {
        auditFill.style.width = auditPct + '%';
        auditFill.className = 'credit-bar-fill' + getBarClass(auditPct);
    }
    if (searchCount) {
        searchCount.textContent = `${credits.search.toLocaleString()} / ${SEARCH_LIMIT.toLocaleString()}`;
    }
    if (auditCount) {
        auditCount.textContent = `${credits.audit.toLocaleString()} / ${AUDIT_LIMIT.toLocaleString()}`;
    }
}

function getBarClass(pct) {
    if (pct >= 90) return ' danger';
    if (pct >= 70) return ' warning';
    return '';
}
