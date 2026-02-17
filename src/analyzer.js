// analyzer.js — Website analysis: WordPress detection + PageSpeed Insights

import { useAuditCredit, canAudit } from './credits.js';

const CORS_PROXY = 'https://api.allorigins.win/raw?url=';
const PSI_BASE = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

function getPsiKey() {
    return localStorage.getItem('leadfinder_psi_key') || '';
}

// Detect CMS by fetching site HTML
async function detectCMS(url) {
    try {
        const proxyUrl = CORS_PROXY + encodeURIComponent(url);
        const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(10000) });
        if (!res.ok) return { cms: null, isWordPress: false, plugins: 0, html: '' };

        const html = await res.text();

        // WordPress
        const wpSignals = [
            /wp-content/i,
            /wp-includes/i,
            /wp-json/i,
            /<meta[^>]*generator[^>]*wordpress/i,
            /wordpress\.org/i,
            /wp-embed\.min\.js/i,
        ];
        if (wpSignals.some(r => r.test(html))) {
            const pluginMatches = html.match(/wp-content\/plugins\/([^\/'\"]+)/g);
            const plugins = pluginMatches
                ? [...new Set(pluginMatches.map(m => m.replace('wp-content/plugins/', '')))].length
                : 0;
            return { cms: 'WordPress', isWordPress: true, plugins, html };
        }

        // Other CMS detection
        const cmsChecks = [
            { name: 'Wix', patterns: [/wix\.com/i, /X-Wix/i, /_wix_/i, /wixsite\.com/i] },
            { name: 'Squarespace', patterns: [/squarespace\.com/i, /sqsp/i, /squarespace-cdn/i] },
            { name: 'Shopify', patterns: [/shopify/i, /cdn\.shopify/i, /myshopify\.com/i] },
            { name: 'Joomla', patterns: [/<meta[^>]*generator[^>]*joomla/i, /\/media\/jui\//i, /com_content/i] },
            { name: 'Drupal', patterns: [/drupal/i, /sites\/default\/files/i, /drupal\.js/i] },
            { name: 'Webflow', patterns: [/webflow/i, /wf-/i, /assets\.website-files\.com/i] },
            { name: 'Weebly', patterns: [/weebly\.com/i, /weeblycloud/i] },
            { name: 'GoDaddy', patterns: [/godaddy/i, /secureserver\.net/i, /wsimg\.com/i] },
            { name: 'Ghost', patterns: [/<meta[^>]*generator[^>]*ghost/i, /ghost-/i] },
            { name: 'HubSpot', patterns: [/hubspot/i, /hs-scripts/i, /hubs\.ly/i] },
            { name: 'BigCommerce', patterns: [/bigcommerce/i, /cdn11\.bigcommerce/i] },
            { name: 'PrestaShop', patterns: [/prestashop/i, /modules\/ps_/i] },
            { name: 'Magento', patterns: [/magento/i, /mage\/cookies/i, /varien\//i] },
            { name: 'Blogger', patterns: [/blogger\.com/i, /blogspot\.com/i, /b:skin/i] },
            { name: 'Duda', patterns: [/duda\.co/i, /dm-root/i] },
        ];

        for (const check of cmsChecks) {
            if (check.patterns.some(r => r.test(html))) {
                return { cms: check.name, isWordPress: false, plugins: 0, html };
            }
        }

        return { cms: null, isWordPress: false, plugins: 0, html };
    } catch (e) {
        return { cms: null, isWordPress: false, plugins: 0, html: '' };
    }
}

// Run PageSpeed Insights audit
async function runPSI(url, strategy = 'mobile') {
    const key = getPsiKey();
    if (!key) return null;

    if (!canAudit()) return null;
    useAuditCredit(1);

    try {
        const params = new URLSearchParams({
            url,
            strategy,
            key,
            category: 'performance',
        });

        const res = await fetch(`${PSI_BASE}?${params}`, { signal: AbortSignal.timeout(30000) });
        if (!res.ok) return null;

        const data = await res.json();
        const lhr = data.lighthouseResult;

        if (!lhr) return null;

        return {
            strategy,
            score: Math.round((lhr.categories?.performance?.score || 0) * 100),
            lcp: lhr.audits?.['largest-contentful-paint']?.displayValue || '-',
            cls: lhr.audits?.['cumulative-layout-shift']?.displayValue || '-',
            fid: lhr.audits?.['max-potential-fid']?.displayValue || lhr.audits?.['total-blocking-time']?.displayValue || '-',
            tbt: lhr.audits?.['total-blocking-time']?.displayValue || '-',
            fcp: lhr.audits?.['first-contentful-paint']?.displayValue || '-',
            speedIndex: lhr.audits?.['speed-index']?.displayValue || '-',
        };
    } catch (e) {
        return null;
    }
}

// Full audit for a single business
export async function auditWebsite(url) {
    if (!url) {
        return {
            hasWebsite: false,
            isWordPress: false,
            plugins: 0,
            ssl: false,
            mobile: null,
            desktop: null,
        };
    }

    const ssl = url.startsWith('https://');

    // Run CMS detection and PSI in parallel
    const [cmsResult, mobile, desktop] = await Promise.all([
        detectCMS(url),
        runPSI(url, 'mobile'),
        runPSI(url, 'desktop'),
    ]);

    return {
        hasWebsite: true,
        cms: cmsResult.cms,
        isWordPress: cmsResult.isWordPress,
        plugins: cmsResult.plugins,
        ssl,
        mobile,
        desktop,
    };
}
