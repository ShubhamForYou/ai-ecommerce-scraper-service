# AI-Powered E-Commerce Scraping Microservice

A NestJS-based microservice that extracts structured product data and offer-related information from e-commerce product pages using a Markdown-first AI extraction pipeline.

Currently supports:

- Amazon
- Flipkart
- Meesho

---

## Project Overview

This project is built as a backend-focused scraping microservice for e-commerce product pages.

The service accepts a product page URL and returns structured JSON containing product information such as title, price, images, ratings, reviews, specifications, availability, and available offers or deals.

Instead of depending only on fragile DOM selectors, this project uses a Markdown-first AI extraction approach:

1. Detect the platform from the product URL.
2. Select the correct platform-specific scraping strategy.
3. Use Firecrawl to scrape and convert the product page into markdown.
4. Build a focused markdown version from the raw scraped content.
5. Send the focused markdown to an LLM for structured extraction.
6. Validate the extracted response using Zod.
7. Return a predictable JSON response from the API.

This approach is useful because e-commerce websites frequently change their DOM structure, class names, content layout, offer sections, and dynamically loaded page blocks.

---

## Core Tech Stack

| Area | Technology |
|---|---|
| Backend Framework | NestJS |
| Language | TypeScript |
| Scraping / Rendering | Firecrawl |
| AI Extraction | LangChain + Groq |
| LLM Model | Llama 3.3 70B |
| Validation | Zod |
| Architecture Pattern | Strategy Pattern |
| API Testing | Postman |
| Environment Config | dotenv / Nest Config |

---

## Features

- Platform detection from product URL
- Separate scraping strategies for Amazon, Flipkart, and Meesho
- Firecrawl-based markdown extraction
- Focused markdown cleanup before LLM processing
- LLM-based structured product extraction
- Zod validation for predictable API responses
- Offer and deal extraction support
- Controlled error handling
- Modular NestJS structure
- Future-ready architecture for queues, caching, persistence, and fallback extraction

---

## Supported Platforms

| Platform | Status |
|---|---|
| Amazon | Supported |
| Flipkart | Supported |
| Meesho | Supported |

Unsupported platforms are rejected with a controlled error response.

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
```

---

## API Endpoint

### Extract Product Data

```http
POST /scraper
```

### Request Body

```json
{
  "url": "https://www.example.com/product-page-url"
}
```

### Example Success Response

```json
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
```

### Example Error Response

```json
{
  "success": false,
  "message": "Failed to extract product data",
  "error": "Bad Gateway"
}
```

---

## Environment Variables

Create a `.env` file in the root directory:

```env
PORT=3000

FIRECRAWL_API_KEY=your_firecrawl_api_key
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
```

---

## How to Run Locally

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Development Server

```bash
npm run start:dev
```

### 3. Test the API Using Postman

```http
POST http://localhost:3000/scraper
```

Request body:

```json
{
  "url": "https://www.example.com/product-page-url"
}
```

---

## Project Structure

```txt
src/
├── app.module.ts
├── main.ts
│
└── scraper/
    ├── scraper.module.ts
    ├── scraper.controller.ts
    ├── scraper.service.ts
    │
    ├── strategies/
    │   ├── scraper-strategy.interface.ts
    │   ├── amazon-scraper.strategy.ts
    │   ├── flipkart-scraper.strategy.ts
    │   └── meesho-scraper.strategy.ts
    │
    ├── firecrawl/
    │   └── firecrawl-client.service.ts
    │
    ├── markdown/
    │   └── focused-markdown-builder.service.ts
    │
    ├── llm/
    │   └── product-extraction-llm.service.ts
    │
    ├── schemas/
    │   └── product-extraction.schema.ts
    │
    └── utils/
        └── detect-platform.ts
```

---

## What Each Part Does

### `scraper.controller.ts`

Exposes the API endpoint for product extraction.

It receives the product URL from the request body and passes it to the scraper service.

---

### `scraper.service.ts`

Main orchestration layer for the scraping pipeline.

Responsibilities:

- Detect platform from URL
- Select the correct platform strategy
- Trigger scraping through Firecrawl
- Build focused markdown from raw markdown
- Send focused markdown to the LLM
- Validate extracted response using Zod
- Return the final structured JSON response

---

### `strategies/`

Contains platform-specific scraping strategies.

Each platform can have its own Firecrawl options, wait time, mobile/desktop configuration, and scraping behavior.

This keeps Amazon, Flipkart, and Meesho logic separate instead of putting all platform-specific logic inside one large service.

---

### `scraper-strategy.interface.ts`

Defines the common contract that every platform scraping strategy must follow.

This makes it easier to add more platforms in the future.

---

### `amazon-scraper.strategy.ts`

Contains Amazon-specific scraping logic and Firecrawl configuration.

Amazon pages may need different wait time, anti-bot handling, and page extraction behavior compared to other platforms.

---

### `flipkart-scraper.strategy.ts`

Contains Flipkart-specific scraping logic and Firecrawl configuration.

This strategy focuses on Flipkart product data such as price, ratings, reviews, delivery information, and offer sections.

---

### `meesho-scraper.strategy.ts`

Contains Meesho-specific scraping logic and Firecrawl configuration.

Meesho pages can behave differently across mobile and desktop layouts, so keeping this logic separate makes the system easier to tune.

---

### `firecrawl-client.service.ts`

Wraps the Firecrawl API integration.

This service is responsible for calling Firecrawl and getting markdown content from the product page.

Keeping this logic separate avoids coupling third-party scraping infrastructure directly with business logic.

---

### `focused-markdown-builder.service.ts`

Cleans and reduces noisy markdown before sending it to the LLM.

E-commerce pages often contain navigation links, ads, recommendations, footer content, unrelated products, and repeated text.

The focused markdown builder keeps only product-relevant sections such as:

- Product title
- Pricing
- Offers
- Ratings and reviews
- Images
- Product details
- Specifications
- Availability

This helps reduce token usage and improves extraction quality.

---

### `product-extraction-llm.service.ts`

Handles LLM-based product extraction.

Responsibilities:

- Build the extraction prompt
- Send focused markdown to the Groq LLM
- Ask the model to return structured JSON
- Parse the model response
- Handle malformed or incomplete LLM output safely

---

### `product-extraction.schema.ts`

Contains the Zod schema for validating extracted product data.

Zod is used because LLM output can be inconsistent. Validation ensures that the final API response follows a predictable structure.

---

### `detect-platform.ts`

Contains helper logic to detect the platform from the input URL.

Example detected platforms:

```txt
AMAZON
FLIPKART
MEESHO
UNKNOWN
```

---

## Why This Architecture?

E-commerce websites frequently change their DOM structure, class names, page layouts, and offer sections.

A traditional selector-based scraper can break quickly when:

- HTML class names change
- Product detail sections move
- Offers are shown in different blocks
- Some content is dynamically rendered
- Different product categories have different layouts

To reduce dependency on brittle selectors, this project uses a Markdown-first AI extraction approach.

Firecrawl converts the product page into markdown, and the LLM extracts structured product data from that markdown.

Platform-specific strategies are used so each platform can have its own scraping configuration without making the main service messy.

Zod validation is used because LLM output can be inconsistent. It helps ensure that the API returns a predictable response structure.

---

## Engineering Trade-Offs

### Markdown Extraction vs Selector-Based Scraping

Traditional selector-based scraping can be very accurate when the DOM is stable, but e-commerce pages change frequently.

Markdown-first extraction is more flexible because it focuses on page content instead of depending only on CSS selectors.

---

### Markdown Extraction vs Vision Extraction

Vision-based extraction can capture visual/banner-based offers, but it is slower and more expensive.

For the current version, markdown/text extraction is used as the primary layer because it is faster, cheaper, and easier to validate.

Vision fallback is planned as a future improvement.

---

### Sync API vs Async Queue

The current implementation returns extraction results directly from the API request.

This is simple for demo, local testing, and proving the end-to-end flow.

For production scale, scraping should be moved to BullMQ + Redis so jobs can run asynchronously with retries, status tracking, and concurrency control.

---

### LLM Flexibility vs Deterministic Validation

LLMs are useful for flexible extraction from inconsistent page structures.

However, LLM output can sometimes miss fields or return inconsistent shapes.

Zod is used after LLM extraction to enforce a safe and predictable API contract.

---

## Current Limitations

- Some visual or banner-based offers may not appear in markdown.
- Heavy dynamic pages may return incomplete markdown.
- Anti-bot systems may block or limit some pages.
- LLM extraction depends on the quality of scraped markdown.
- Async queue processing is not implemented yet.
- Vision-based fallback is planned but not implemented yet.
- Database persistence is not implemented yet.
- Redis caching is not implemented yet.

---

## Future Improvements

### BullMQ + Redis Queue

Add async job processing for scraping requests.

Benefits:

- Handle high-concurrency scraping jobs
- Retry failed jobs
- Avoid long request timeouts
- Track job status
- Run multi-step extraction pipelines

---

### Vision LLM Fallback

Add screenshot-based extraction when important fields are missing from markdown.

Useful for:

- Banner-based offers
- Image-only discounts
- Coupon badges
- Visual deal sections

---

### Redis Caching

Cache repeated product URL results to reduce repeated scraping cost and improve response time.

---

### Database Persistence

Add a database to store:

- Scrape history
- Extracted products
- Failed attempts
- Job status
- Platform-wise success/failure logs

Possible database:

```txt
PostgreSQL
```

---



Future versions can support category-specific schemas and extraction rules.

---

### Observability

Add production-level monitoring and logging:

- Request logs
- Scraping latency
- LLM token usage
- Platform-wise failure rate
- Error tracking
- Retry tracking

---

## Thoughtful Addition Beyond the Problem Statement

The project does not only scrape product pages. It also introduces a more maintainable extraction pipeline:

```txt
Raw Product Page
   ↓
Markdown Extraction
   ↓
Focused Markdown Cleanup
   ↓
LLM Extraction
   ↓
Zod Validation
   ↓
Structured API Response
```

This gives the system a practical path toward production-level reliability.

The architecture is also ready for future layers such as queue processing, caching, database persistence, and vision fallback.

---

## Demo Flow

A good demo flow for reviewing this project:

1. Start the NestJS server.
2. Open Postman.
3. Send a product URL to the extraction endpoint.
4. Show platform detection.
5. Show raw markdown length and focused markdown length if logged.
6. Show the final structured JSON response.
7. Explain why focused markdown improves extraction quality.
8. Explain why Zod validation is used after LLM extraction.
9. Explain how platform strategies make the system easier to extend.
10. Explain that BullMQ, Redis, caching, and vision fallback are planned next phases.

---

## Final Note

This project focuses on building a clean, modular, AI-assisted scraping pipeline with practical backend engineering decisions.

The current version proves the end-to-end extraction flow while keeping the architecture ready for scaling with queues, caching, persistence, and fallback extraction layers.

The goal of this version is to prove that product data and offer-related information can be extracted from multiple e-commerce platforms using a flexible, maintainable, and validated backend pipeline.
