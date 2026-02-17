# Lead Finder

A web-based lead generation tool for freelance web developers. Search for local businesses, audit their websites, score them as potential leads, and generate personalized sales pitches.

**Live:** [lead-finder-allens-projects-d8d0535d.vercel.app](https://lead-finder-allens-projects-d8d0535d.vercel.app)

## Features

- **Business Search** — Search by location, category (restaurants, salons, fitness, real estate, vehicle sales, etc.) and radius using the Geoapify Places API
- **CMS Detection** — Identifies 15+ platforms: WordPress, Wix, Squarespace, Shopify, Joomla, Drupal, Webflow, and more
- **Site Audit** — PageSpeed Insights integration for mobile/desktop performance, Core Web Vitals (LCP, CLS, TBT), SSL check, and WordPress plugin count
- **Lead Scoring** — Automated scoring (0-100) based on: missing website, slow performance, no SSL, WordPress bloat, review count, rating, and contact availability
- **Pitch Generator** — Auto-generates personalized cold outreach emails tailored to the business category and audit findings
- **Filters** — Filter by score level (Hot/Warm/Cold), no website, WordPress, or 1000+ reviews
- **Google Maps** — Open any business directly in Google Maps
- **CSV Export** — Export all leads with scores and audit data
- **Credit Tracking** — Visual tracker for API usage (Search: 3,000/day, Audit: 25,000/day)

## Tech Stack

- **Vite** — Build tool
- **Vanilla JS** — No framework dependencies
- **Geoapify API** — Business/place search
- **Google PageSpeed Insights API** — Website performance auditing

## Setup

```bash
npm install
npm run dev
```

On first launch, enter your API keys in Settings:

1. **Geoapify** — Free at [geoapify.com](https://geoapify.com)
2. **PageSpeed Insights** — Free at [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (enable "PageSpeed Insights API")

## Deploy

```bash
npx vercel --yes
```

## Project Structure

```
src/
  main.js       — App initialization, event binding, table rendering
  search.js     — Geoapify Places API integration
  analyzer.js   — CMS detection (15+ platforms) + PageSpeed audit
  scorer.js     — Lead scoring algorithm
  pitcher.js    — Cold pitch email generator
  ui.js         — DOM rendering helpers
  credits.js    — API credit tracking
  export.js     — CSV export
  index.css     — Full design system
index.html      — Single-page app markup
```
