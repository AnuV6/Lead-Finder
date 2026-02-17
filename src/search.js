// search.js — Geoapify Places API integration

import { useSearchCredit, canSearch } from './credits.js';

const GEOAPIFY_BASE = 'https://api.geoapify.com/v2/places';
const GEOCODE_BASE = 'https://api.geoapify.com/v1/geocode/search';

function getApiKey() {
    return localStorage.getItem('leadfinder_geoapify_key') || '';
}

// Geocode a location string to lat/lon
async function geocode(location) {
    const key = getApiKey();
    if (!key) throw new Error('Geoapify API key not set. Click Settings to add it.');

    const url = `${GEOCODE_BASE}?text=${encodeURIComponent(location)}&limit=1&apiKey=${key}`;

    if (!canSearch()) throw new Error('Search credits exhausted. Resets at midnight.');
    useSearchCredit(1);

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Geocoding failed: ${res.status}`);

    const data = await res.json();
    if (!data.features || data.features.length === 0) {
        throw new Error(`Location "${location}" not found. Try a different search term.`);
    }

    const [lon, lat] = data.features[0].geometry.coordinates;
    const fullName = data.features[0].properties.formatted || '';
    const shortName = fullName.split(',')[0].trim();
    return { lat, lon, displayName: shortName };
}

// Search for businesses near a location
export async function searchBusinesses(location, category, radiusMeters = 10000) {
    const key = getApiKey();
    if (!key) throw new Error('Geoapify API key not set. Click Settings to add it.');

    // First geocode the location
    const geo = await geocode(location);

    if (!canSearch()) throw new Error('Search credits exhausted. Resets at midnight.');
    useSearchCredit(1);

    // Exclude government, public service, and financial institution categories
    const excludeCategories = [
        'service.financial',
        'office.government',
        'service.police',
        'service.post_office',
        'amenity.bank',
        'amenity.police',
        'amenity.post_office',
        'building.military',
    ].join(',');

    const url = `${GEOAPIFY_BASE}?categories=${category}&filter=circle:${geo.lon},${geo.lat},${radiusMeters}&limit=40&apiKey=${key}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Search failed: ${res.status}`);

    const data = await res.json();

    // Keywords to filter out from results
    const excludeKeywords = [
        'police', 'bank', 'post office', 'atm', 'government',
        'court', 'prison', 'military', 'embassy', 'municipality',
        'divisional secretariat', 'grama niladhari', 'pradeshiya sabha',
    ];

    const mapped = (data.features || [])
        .filter(f => {
            const p = f.properties;
            const name = (p.name || '').toLowerCase().trim();
            const cats = (p.categories || []).join(' ').toLowerCase();

            if (!p.name || !p.name.trim()) return false;
            if (cats.includes('building') && !cats.includes('commercial') && !cats.includes('service') && !cats.includes('catering') && !cats.includes('shop')) return false;
            if (excludeKeywords.some(kw => name.includes(kw))) return false;
            if (cats.includes('government') || cats.includes('financial') ||
                cats.includes('police') || cats.includes('post_office') ||
                cats.includes('bank')) return false;

            return true;
        })
        .slice(0, 20)
        .map(f => {
            const p = f.properties;
            const raw = p.datasource?.raw || {};
            return {
                id: p.place_id || Math.random().toString(36).slice(2),
                name: p.name || 'Unknown Business',
                category: p.categories ? p.categories[0] : category,
                address: formatAddress(p),
                phone: p.contact?.phone || raw.phone || '',
                website: cleanWebsite(p.website || p.contact?.website || raw.website || ''),
                rating: raw.rating || raw.stars || null,
                reviewCount: raw.review_count || raw.reviews || raw.user_ratings_total || 0,
                openingHours: raw.opening_hours ? true : false,
                lat: p.lat,
                lon: p.lon,
                audit: null,
                score: null,
                scoreLevel: null,
            };
        });

    return { results: mapped, resolvedLocation: geo.displayName };
}

function formatAddress(p) {
    const parts = [p.address_line1, p.address_line2].filter(Boolean);
    return parts.join(', ') || p.formatted || '';
}

function cleanWebsite(url) {
    if (!url) return '';
    url = url.trim();
    if (!url.startsWith('http')) url = 'https://' + url;
    // Remove trailing slash
    return url.replace(/\/+$/, '');
}
