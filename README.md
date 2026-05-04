# AI-Powered E-Commerce Scraping Microservice

A NestJS-based microservice that extracts structured product data from e-commerce product pages using a **Markdown-first AI extraction pipeline**.

Currently supports:

- Amazon
- Flipkart
- Meesho

---

## Overview

This service accepts a product page URL and returns structured JSON containing product details such as:

- Product title
- Price
- Images
- Ratings
- Reviews
- Specifications
- Availability
- Offers and deals

Instead of depending only on fragile DOM selectors, the system uses **Firecrawl** to convert product pages into clean markdown and then uses an **LLM** to extract structured data.

---

## Tech Stack

- **Backend:** NestJS, TypeScript
- **Scraping / Rendering:** Firecrawl
- **AI Extraction:** Groq + Llama 3.3 70B + Langchain 
- **Validation:** Zod
- **Architecture:** Strategy Pattern

---

## Features

- Platform detection from product URL
- Separate scraping strategy for Amazon, Flipkart, and Meesho
- Markdown-first extraction flow
- Focused markdown cleanup before LLM processing
- LLM-based structured JSON generation
- Zod validation for safer API responses
- Offer extraction support
- Controlled error handling

---

## How It Works

```txt
Product URL
   ↓
Platform Detection
   ↓
Platform Scraping Strategy
   ↓
Firecrawl Markdown Extraction
   ↓
Focused Markdown Builder
   ↓
LLM Structured Extraction
   ↓
Zod Validation
   ↓
JSON Response


API Endpoint
Extract Product Data
POST /scraper/extract
Request Body
{
  "url": "https://www.example.com/product-page-url"
}
Example Response
{
  "success": true,
  "message": "Product extracted successfully",
  "data": {
    "platform": "MEESHO",
    "url": "https://www.example.com/product-page-url",
    "product": {
      "title": "Example Product",
      "brand": null,
      "description": null,
      "category": null,
      "images": [],
      "specifications": {}
    },
    "pricing": {
      "currentPriceText": "₹999",
      "currentPrice": 999,
      "mrpText": "₹1,499",
      "mrp": 1499,
      "discountText": "33% off"
    },
    "rating": {
      "ratingValue": "4.2",
      "ratingCount": "1200",
      "reviewCount": "350"
    },
    "availability": {
      "inStock": true,
      "text": "Available"
    },
    "offers": {
      "coupons": [],
      "bankOffers": [],
      "generalOffers": []
    }
  }
}
Environment Variables

Create a .env file in the root directory:

PORT=3000
FIRECRAWL_API_KEY=your_firecrawl_api_key
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
Run Locally

Install dependencies:

npm install

Start the development server:

npm run start:dev

Test the API using Postman:

```md
POST http://localhost:3000/scraper

Request body:

{
  "url": "https://www.example.com/product-page-url"
}
Project Structure
src/
├── scraper/
│   ├── scraper.controller.ts
│   ├── scraper.service.ts
│   ├── strategies/
│   │   ├── scraper-strategy.interface.ts
│   │   ├── amazon-scraper.strategy.ts
│   │   ├── flipkart-scraper.strategy.ts
│   │   └── meesho-scraper.strategy.ts
│   ├── firecrawl/
│   │   └── firecrawl-client.service.ts
│   ├── llm/
│   │   └── product-extraction-llm.service.ts
│   ├── markdown/
│   │   └── focused-markdown-builder.service.ts
│   ├── schemas/
│   │   └── product-extraction.schema.ts
│   └── utils/
│       └── detect-platform.ts
└── main.ts

## Why This Architecture?

E-commerce websites frequently change their DOM structure, class names, and page layouts.

A traditional selector-based scraper can break quickly when a website changes its HTML structure. To reduce this dependency, this project uses a **Markdown-first AI extraction approach**.

Firecrawl converts the product page into clean markdown, and the LLM extracts structured product data from that markdown.

Platform-specific strategies are used for Amazon, Flipkart, and Meesho so each platform can have its own scraping configuration without making the main service messy.

Zod validation is used because LLM output can be inconsistent. It helps ensure the API returns a predictable and safe response structure.

Final Note

This project focuses on building a clean, modular, AI-assisted scraping pipeline with practical backend engineering decisions.

The current version proves the end-to-end extraction flow while keeping the architecture ready for scaling with queues, caching, persistence, and fallback extraction layers.


## What Each Part Does

### `scraper.controller.ts`

Exposes the API endpoint for product extraction.

It receives the product URL from the request body and passes it to the scraper service.

### `scraper.service.ts`

Handles the main orchestration flow:

- Detects platform from URL
- Selects the correct platform strategy
- Scrapes markdown using Firecrawl
- Builds focused markdown
- Extracts structured product data using the LLM
- Validates the response using Zod
- Returns the final JSON response

### `strategies/`

Contains platform-specific scraping strategies.

Each platform can have its own Firecrawl options, wait time, mobile/desktop configuration, and extraction behavior.

This keeps Amazon, Flipkart, and Meesho logic separate and easier to maintain.

### `firecrawl/`

Contains Firecrawl integration logic.

This service calls Firecrawl and converts e-commerce product pages into markdown.

### `markdown/`

Contains logic for cleaning and reducing noisy markdown.

E-commerce pages usually contain navigation, ads, recommendations, footer links, and unrelated text. The focused markdown builder keeps only useful product-related sections before sending data to the LLM.

### `llm/`

Contains LLM extraction logic.

The LLM receives focused markdown and converts it into structured product JSON.

### `schemas/`

Contains Zod validation schemas.

Zod is used because LLM output can be inconsistent. Validation ensures the final API response follows a predictable structure.

### `utils/`

Contains helper logic such as platform detection from URL.

## Future Improvements

- Add BullMQ + Redis for async scraping jobs
- Add Vision LLM fallback for banner/image-based offers
- Add Redis caching for repeated product URLs
- Add database storage for scrape history
- Add observability for logs, latency, and failure tracking
- Add retry and fallback strategy for failed scrapes
- Add request tracking using scrape job IDs

## Current Limitations

- Some visual/banner-based offers may not appear in markdown.
- Heavy dynamic pages may return incomplete data.
- Async queue processing is not implemented yet.
- Vision-based fallback is planned but not implemented yet.
- Database persistence is not implemented yet.