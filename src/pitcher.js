// pitcher.js — Template-based pitch and email draft generator

function getUserName() {
    return localStorage.getItem('leadfinder_user_name') || '[Your Name]';
}

function getUserEmail() {
    return localStorage.getItem('leadfinder_user_email') || '';
}

function getCategoryLabel(category) {
    const map = {
        'catering.restaurant': 'restaurant',
        'service.beauty': 'beauty & wellness',
        'healthcare.dentist': 'dental',
        'healthcare': 'healthcare',
        'commercial.shopping': 'retail',
        'service.vehicle': 'auto service',
        'commercial.vehicle': 'vehicle sales',
        'education': 'education',
        'accommodation.hotel': 'hospitality',
        'sport.fitness': 'fitness',
        'office.lawyer': 'legal',
        'office.accountant': 'accounting',
        'building.construction': 'construction',
        'commercial.real_estate': 'land sales & real estate',
        'service': 'service',
    };
    return map[category] || 'local';
}

// Generate pitch for a business with no website
function pitchNoWebsite(business) {
    const cat = getCategoryLabel(business.category);
    const name = getUserName();

    return `Hi ${business.name},

I found your business on Google Maps and noticed you have great presence there. However, I also noticed you don't currently have a website, which means potential customers searching online for ${cat} services in your area might be finding your competitors instead.

Here's what you're missing out on:
- 97% of consumers search online before visiting a local business
- Businesses with websites receive 2-3x more inquiries than those without
- A professional website builds trust and credibility with new customers

I specialize in building modern, fast websites specifically for ${cat} businesses. I'd love to show you what a professional web presence could look like for ${business.name}.

Would you be open to a quick 10-minute call to discuss this?

Best regards,
${name}`;
}

// Generate pitch for a WordPress business
function pitchWordPress(business) {
    const a = business.audit;
    const cat = getCategoryLabel(business.category);
    const name = getUserName();

    const problems = [];

    if (a.mobile && a.mobile.score < 50) {
        problems.push(`- Your mobile speed score is ${a.mobile.score}/100. Since over 60% of web traffic is mobile, this means most visitors are having a poor experience.`);
    }

    if (a.plugins >= 5) {
        problems.push(`- Your site appears to use ${a.plugins}+ WordPress plugins. Each plugin is a potential security vulnerability and slows down your site.`);
    }

    if (a.mobile?.lcp) {
        const lcp = parseFloat(a.mobile.lcp);
        if (!isNaN(lcp) && lcp > 3) {
            problems.push(`- Your page takes ${a.mobile.lcp} to show its main content. Studies show 53% of visitors leave if a page takes over 3 seconds.`);
        }
    }

    if (!a.ssl) {
        problems.push(`- Your site doesn't have an SSL certificate (HTTPS). This shows as "Not Secure" in browsers and hurts your Google ranking.`);
    }

    if (a.desktop && a.desktop.score < 60) {
        problems.push(`- Your desktop performance score is ${a.desktop.score}/100, which affects your Google search ranking.`);
    }

    const problemsText = problems.length > 0
        ? `I ran a quick technical audit on your website and found a few issues that might be affecting your business:\n\n${problems.join('\n\n')}`
        : `I took a look at your website and noticed it's running on WordPress, which can present challenges with speed, security, and ongoing maintenance costs.`;

    return `Hi ${business.name},

I came across your business while researching ${cat} businesses in your area.

${problemsText}

WordPress sites require constant updates, plugin maintenance, and are the #1 target for hackers (90,000+ attacks per minute globally). Alternative: a custom-built website loads faster, requires minimal maintenance, and costs less to run long-term.

I build fast, secure, custom-coded websites specifically for ${cat} businesses. I'd be happy to show you a comparison of what your site could look like with modern performance scores.

Would you be open to a quick conversation this week?

Best regards,
${name}`;
}

// Generate pitch for a non-WordPress site with issues
function pitchGenericSite(business) {
    const a = business.audit;
    const cat = getCategoryLabel(business.category);
    const name = getUserName();

    const problems = [];

    if (a.mobile && a.mobile.score < 50) {
        problems.push(`- Mobile speed score: ${a.mobile.score}/100 — most of your visitors are on phones and having a slow experience`);
    }

    if (!a.ssl) {
        problems.push(`- Missing SSL certificate — browsers show your site as "Not Secure"`);
    }

    if (a.desktop && a.desktop.score < 60) {
        problems.push(`- Desktop performance: ${a.desktop.score}/100 — this directly impacts your Google search ranking`);
    }

    if (problems.length === 0) {
        return null; // No issues found, skip this lead
    }

    return `Hi ${business.name},

I was researching ${cat} businesses in your area and came across your website. I ran a quick performance check and noticed a few areas that could be improved:

${problems.join('\n\n')}

Small improvements to your website's performance can significantly impact your Google ranking and customer conversion rate.

I specialize in building high-performance websites for ${cat} businesses. Would you be interested in seeing a free detailed audit of your site?

Best regards,
${name}`;
}

// Main pitch generator
export function generatePitch(business) {
    if (!business.website) {
        return pitchNoWebsite(business);
    }

    if (business.audit?.isWordPress) {
        return pitchWordPress(business);
    }

    if (business.audit) {
        return pitchGenericSite(business) || pitchNoWebsite(business);
    }

    return pitchNoWebsite(business);
}

// Generate mailto link
export function generateEmailDraft(business) {
    const pitch = generatePitch(business);
    const cat = getCategoryLabel(business.category);
    const subject = encodeURIComponent(`Website opportunity for ${business.name}`);
    const body = encodeURIComponent(pitch);
    return `mailto:?subject=${subject}&body=${body}`;
}

// Get pitch subject line
export function getPitchSubject(business) {
    if (!business.website) {
        return `Website opportunity for ${business.name}`;
    }
    return `Website performance insights for ${business.name}`;
}
