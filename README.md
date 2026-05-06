# Quotes Gallery

A clean, responsive quotes listing interface built with vanilla HTML, CSS, and JavaScript using the [FreeAPI Quotes API](https://api.freeapi.app/api/v1/public/quotes).

## Features

- **Quote Grid** — Browse 300+ quotes across paginated pages (9 per page)
- **Search** — Filter quotes by content or author in real time
- **Tag Filter** — Click any tag on a card to filter by that topic
- **Surprise Me** — Opens a random quote modal; cycle through more with "Next"
- **Copy to Clipboard** — Hover a card and copy the quote instantly
- **Skeleton Loader** — Shimmer placeholders while quotes are fetching
- **Responsive** — Works on mobile, tablet, and desktop

## Tech Stack

- HTML5
- CSS3 (custom) + [Tailwind CSS](https://tailwindcss.com/) via CDN
- Vanilla JavaScript (ES6+)
- [FreeAPI](https://freeapi.app/) — Quotes API

## Project Structure

```
├── index.html   # Markup and layout
├── style.css    # Custom styles
├── app.js       # API calls, rendering, and interactivity
└── README.md
```

## Getting Started

No build step required. Just open `index.html` in a browser:

```bash
open index.html
```

Or serve it with any static file server:

```bash
npx serve .
```

## API Reference

**Endpoint:** `GET https://api.freeapi.app/api/v1/public/quotes`

| Parameter | Type   | Description              |
|-----------|--------|--------------------------|
| `page`    | number | Page number (default: 1) |
| `limit`   | number | Items per page           |