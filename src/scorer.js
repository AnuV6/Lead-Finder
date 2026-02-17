// scorer.js — Lead scoring algorithm

export function scoreLead(business) {
    let score = 0;
    const reasons = [];

    // No website = hottest lead
    if (!business.website) {
        score += 40;
        reasons.push('No website — missing online presence entirely');
    }

    if (business.audit) {
        const a = business.audit;

        // WordPress detected
        if (a.isWordPress) {
            score += 20;
            reasons.push('Running WordPress — security & performance concerns');
            if (a.plugins >= 10) {
                score += 5;
                reasons.push(`${a.plugins}+ plugins detected — bloat and maintenance risk`);
            }
        }

        // Speed scores
        const mobileScore = a.mobile?.score ?? null;
        const desktopScore = a.desktop?.score ?? null;

        if (mobileScore !== null && mobileScore < 50) {
            score += 15;
            reasons.push(`Mobile speed score: ${mobileScore}/100 — very slow`);
        } else if (mobileScore !== null && mobileScore < 70) {
            score += 8;
            reasons.push(`Mobile speed score: ${mobileScore}/100 — needs improvement`);
        }

        if (desktopScore !== null && desktopScore < 50) {
            score += 5;
            reasons.push(`Desktop speed score: ${desktopScore}/100 — slow`);
        }

        // SSL check
        if (!a.ssl) {
            score += 10;
            reasons.push('No SSL certificate — site is not secure (HTTP)');
        }

        // Poor mobile
        if (mobileScore !== null && mobileScore < 40) {
            score += 10;
            reasons.push('Very poor mobile experience — losing mobile visitors');
        }

        // Core Web Vitals
        if (a.mobile?.lcp) {
            const lcpSeconds = parseFloat(a.mobile.lcp);
            if (!isNaN(lcpSeconds) && lcpSeconds > 4) {
                score += 5;
                reasons.push(`LCP: ${a.mobile.lcp} — slow content loading`);
            }
        }

        if (a.mobile?.cls) {
            const clsVal = parseFloat(a.mobile.cls);
            if (!isNaN(clsVal) && clsVal > 0.25) {
                score += 5;
                reasons.push(`CLS: ${a.mobile.cls} — layout instability`);
            }
        }
    }

    // ===== Business viability signals =====
    const reviews = business.reviewCount || 0;
    const rating = business.rating || 0;

    // High reviews = established, profitable business
    if (reviews >= 50) {
        score += 10;
        reasons.push(`${reviews} reviews — high-traffic, established business`);
    } else if (reviews >= 10) {
        score += 5;
        reasons.push(`${reviews} reviews — active business with customer base`);
    } else if (reviews === 0 && !business.website) {
        // Low likelihood — may not afford a site
        score -= 10;
        reasons.push('No reviews or online presence — may be very small operation');
    }

    // Good rating = well-regarded
    if (rating >= 4 && reviews >= 5) {
        score += 5;
        reasons.push(`${rating}-star rating — reputable business, good ROI for a website`);
    }

    // Has phone = contactable
    if (business.phone) {
        score += 3;
        reasons.push('Phone listed — contactable lead');
    }

    // Has opening hours listed = serious about their presence
    if (business.openingHours) {
        score += 2;
        reasons.push('Opening hours listed — invested in visibility');
    }

    // Cap at 100
    score = Math.min(score, 100);

    // Determine level
    let scoreLevel;
    if (score >= 60) scoreLevel = 'hot';
    else if (score >= 30) scoreLevel = 'warm';
    else scoreLevel = 'cold';

    return { score, scoreLevel, reasons };
}
