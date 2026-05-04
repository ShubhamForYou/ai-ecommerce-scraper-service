import { BadGatewayException, Injectable } from '@nestjs/common';
import { ChatGroq } from '@langchain/groq';
import { Platform } from '../utils/detect-platform';

@Injectable()
export class ProductExtractionLlmService {
  async extractProductJson(
    focusedMarkdown: string,
    url: string,
    platform: Exclude<Platform, 'UNKNOWN'>,
  ) {
    try {
      const model = new ChatGroq({
        apiKey: process.env.GROQ_API_KEY,
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        temperature: 0,
      });

      const prompt = `
You are an ecommerce product extraction engine.

Extract structured product data from the focused markdown.

STRICT RULES:
- Return ONLY valid JSON.
- Do not include markdown.
- Do not include explanation.
- Do not wrap JSON in triple backticks.
- Use null when a field is missing.
- Use [] when list data is missing.
- Do not guess missing values.
- Prefer PRODUCT_IDENTITY over related/recommended product lines.
- Prefer source product data over similar products.
- For Flipkart, prefer lines matching the source PID when available.
- For Amazon, prefer clean /dp/ product pages only.
- Ignore marketplace noise, recommendations, sponsored products, related products, and category navigation.
- Currency should be INR for Indian ecommerce pages.
- Product images should be actual product images only.

Return JSON in exactly this shape:

{
  "platform": "${platform}",
  "url": "${url}",
  "product": {
    "title": string,
    "brand": string | null,
    "description": string | null,
    "category": string | null,
    "images": string[],
    "specifications": {}
  },
  "pricing": {
    "currentPriceText": string | null,
    "currentPrice": number | null,
    "originalPriceText": string | null,
    "originalPrice": number | null,
    "discountPercentageText": string | null,
    "discountPercentage": number | null,
    "currency": "INR"
  },
  "offers": {
    "coupons": string[],
    "bankOffers": string[],
    "generalOffers": [
      {
        "title": string,
        "description": string | null,
        "type": string | null
      }
    ]
  },
  "reviews": {
    "ratingText": string | null,
    "rating": number | null,
    "totalReviewsText": string | null,
    "totalReviews": number | null,
    "reviewSummary": string | null
  },
  "availability": {
    "status": string | null,
    "deliveryInfo": string | null,
    "stockInfo": string | null
  },
  "insights": {
    "bestFor": string | null,
    "possibleConcerns": string[],
    "valueForMoney": string | null,
    "isBestSeller": boolean,
    "priceDropAlert": boolean,
    "trustScore": number | null
  }
}

Focused markdown:
${focusedMarkdown}
`;

      const response = await model.invoke(prompt);

      const rawContent =
        typeof response.content === 'string'
          ? response.content
          : JSON.stringify(response.content);

      const cleanedJson = this.extractJsonFromModelResponse(rawContent);

      return JSON.parse(cleanedJson);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown LLM extraction error';

      throw new BadGatewayException(`LLM extraction failed: ${message}`);
    }
  }

  private extractJsonFromModelResponse(content: string): string {
    const withoutCodeBlock = content
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    const firstBraceIndex = withoutCodeBlock.indexOf('{');
    const lastBraceIndex = withoutCodeBlock.lastIndexOf('}');

    if (firstBraceIndex === -1 || lastBraceIndex === -1) {
      throw new BadGatewayException(
        'LLM response does not contain a valid JSON object',
      );
    }

    return withoutCodeBlock.slice(firstBraceIndex, lastBraceIndex + 1);
  }
}
