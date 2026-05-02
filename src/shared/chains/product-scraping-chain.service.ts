import { Injectable } from '@nestjs/common';
import { ProductExtractionSchema } from '../schemas/extraction.schema';
import { Platform } from '../utils/detect-platform';

@Injectable()
export class ProductScrapingChainService {
  async extractProduct(url: string, platform: Exclude<Platform, 'UNKNOWN'>) {
    const markdown = await this.loadMarkdownWithFirecrawl(url);

    const extractedData = await this.extractWithLlm(markdown, url, platform);

    const validatedData = ProductExtractionSchema.parse(extractedData);

    return validatedData;
  }

  private async loadMarkdownWithFirecrawl(url: string): Promise<string> {
    // TODO: Replace with LangChain FireCrawlLoader
    return `
      Product markdown from ${url}
      Title: Sample Product
      Brand: Sample Brand
      Price: ₹999
      MRP: ₹1999
      Discount: 50%
      Rating: 4.3
      Reviews: 1234
      Delivery: Free delivery by tomorrow
      Offers: 10% bank offer
      Images: https://example.com/product.jpg
    `;
  }

  private async extractWithLlm(
    markdown: string,
    url: string,
    platform: Exclude<Platform, 'UNKNOWN'>,
  ) {
    // TODO: Replace with LangChain prompt + OpenAI model + parser
    return {
      platform,
      url,
      product: {
        title: 'Sample Product',
        brand: 'Sample Brand',
        description: 'Sample extracted product description',
        category: null,
        images: ['https://example.com/product.jpg'],
        specifications: {
          source: 'placeholder',
        },
      },
      pricing: {
        currentPriceText: '₹999',
        currentPrice: 999,
        originalPriceText: '₹1999',
        originalPrice: 1999,
        discountPercentageText: '50%',
        discountPercentage: 50,
        currency: 'INR',
      },
      offers: {
        coupons: [],
        bankOffers: ['10% instant discount on selected bank cards'],
        generalOffers: [
          {
            title: 'Limited time deal',
            description: 'Sample offer extracted from product page',
            type: 'DEAL',
          },
        ],
      },
      reviews: {
        ratingText: '4.3 out of 5',
        rating: 4.3,
        totalReviewsText: '1,234 ratings',
        totalReviews: 1234,
        reviewSummary: 'Generally positive reviews',
      },
      availability: {
        status: 'In stock',
        deliveryInfo: 'Free delivery by tomorrow',
        stockInfo: null,
      },
      insights: {
        bestFor: 'Users looking for value-for-money product',
        possibleConcerns: ['Verify seller rating before purchase'],
        valueForMoney: 'Good based on current discount and rating',
        isBestSeller: false,
        priceDropAlert: true,
        trustScore: 82,
      },
    };
  }
}