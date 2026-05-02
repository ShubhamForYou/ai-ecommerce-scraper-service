import { Injectable } from '@nestjs/common';
import FirecrawlApp from '@mendable/firecrawl-js';
import { Platform } from '../utils/detect-platform';

@Injectable()
export class ProductScrapingChainService {
  async extractProduct(url: string, platform: Exclude<Platform, 'UNKNOWN'>) {
    const markdown = await this.loadMarkdownWithFirecrawl(url, platform);

    const focusedMarkdown = this.buildProductFocusedMarkdown(markdown);

    return {
      success: true,
      platform,
      url,
      rawMarkdownLength: markdown.length,
      focusedMarkdownLength: focusedMarkdown.length,
      focusedMarkdown,
    };
  }

  private async loadMarkdownWithFirecrawl(
    url: string,
    platform: Exclude<Platform, 'UNKNOWN'>,
  ): Promise<string> {
    const firecrawl = new FirecrawlApp({
      apiKey: process.env.FIRECRAWL_API_KEY,
    });

    const options: any = {
      formats: ['markdown'],
      actions: [
        { type: 'wait', milliseconds: 2000 },
        { type: 'scroll', direction: 'down', amount: 500 },
        { type: 'wait', milliseconds: 1000 },
      ],
      waitFor: 3000,
      timeout: 60000,
    };

    if (platform === 'MEESHO') {
      options.mobile = true;
      options.location = {
        country: 'IN',
      };
    }

    const result = await firecrawl.scrape(url, options);

    if (!result.markdown) {
      throw new Error('Firecrawl did not return markdown');
    }

    if (result.markdown.toLowerCase().includes('access denied')) {
      throw new Error(`Firecrawl blocked by ${platform}: Access Denied`);
    }

    return result.markdown;
  }

  private buildProductFocusedMarkdown(markdown: string): string {
    const sections = {
      productTitles: this.findTitleLikeLines(markdown),

      brandLines: this.findLinesByKeywords(markdown, [
        'brand',
        'sold by',
        'seller',
        'fulfilled by',
      ]),

      categoryLines: this.findCategoryLines(markdown),

      priceLines: this.findPriceLines(markdown),

      discountLines: this.findLinesByKeywords(markdown, [
        'discount',
        'off',
        'save',
        'deal',
        'mrp',
        'm.r.p',
        'list price',
        'original price',
      ]),

      couponLines: this.findLinesByKeywords(markdown, ['coupon']),

      bankOfferLines: this.findLinesByKeywords(markdown, [
        'bank',
        'card',
        'emi',
        'instant discount',
        'no cost emi',
        'cashback',
      ]),

      generalOfferLines: this.findLinesByKeywords(markdown, [
        'offer',
        'deal',
        'save',
        'cashback',
        'combo',
        'buy at',
        'limited time',
      ]),

      exchangeOfferLines: this.findLinesByKeywords(markdown, [
        'exchange offer',
        'exchange',
      ]),

      ratingLines: this.findRatingLines(markdown),

      ratingBreakdownLines: this.findLinesByKeywords(markdown, [
        'camera',
        'battery',
        'display',
        'performance',
        'build quality',
        'based on',
        'ratings by',
        'ratings and reviews',
      ]),

      reviewLines: this.findLinesByKeywords(markdown, [
        'review',
        'reviews',
        'rating',
        'ratings',
        'stars',
        'customer',
      ]),

      reviewTitleLines: this.findLinesByKeywords(markdown, [
        'read more',
        'certified buyer',
        'verified purchase',
        'helpful',
        'excellent',
        'good',
        'bad',
        'poor',
        'worth',
        'awesome',
        'terrible',
        'mind-blowing',
        'must buy',
        'highly recommended',
        'delightful',
        'classy product',
      ]),

      reviewImageUrls: this.findReviewImageUrls(markdown),

      availabilityLines: this.findLinesByKeywords(markdown, [
        'in stock',
        'out of stock',
        'available',
        'currently unavailable',
      ]),

      deliveryLines: this.findDeliveryLines(markdown),

      stockLines: this.findLinesByKeywords(markdown, [
        'stock',
        'available',
        'unavailable',
        'only',
        'left in stock',
      ]),

      descriptionLines: this.findLinesByKeywords(markdown, [
        'description',
        'about this item',
        'highlights',
        'key highlights',
        'features',
        'product description',
      ]),

      specificationLines: this.findLinesByKeywords(markdown, [
        'specification',
        'specifications',
        'details',
        'all details',
        'material',
        'size',
        'color',
        'weight',
        'model',
        'capacity',
        'type',
        'warranty',
        'dimensions',
        'ram',
        'storage',
        'processor',
        'battery',
        'display',
        'camera',
      ]),

      variantLines: this.findLinesByKeywords(markdown, [
        'selected color',
        'color:',
        'size:',
        'ram',
        'storage',
        'gb',
        'variant',
        'capacity',
        'selected size',
        'selected variant',
      ]),

      sellerLines: this.findLinesByKeywords(markdown, [
        'seller',
        'sold by',
        'fulfilled by',
      ]),

      returnPolicyLines: this.findLinesByKeywords(markdown, [
        'return',
        'replacement',
        'refund',
      ]),

      warrantyLines: this.findLinesByKeywords(markdown, [
        'warranty',
        'guarantee',
      ]),

      trustSignalLines: this.findLinesByKeywords(markdown, [
        'bestseller',
        'best seller',
        'top brand',
        'fulfilled by',
        'amazon delivered',
        'certified',
        'assured',
        'flipkart assured',
      ]),

      imageUrls: this.findImageUrls(markdown),
    };

    return `
PRODUCT TITLES:
${this.formatSection(sections.productTitles)}

BRAND / SELLER CLUES:
${this.formatSection(sections.brandLines)}

CATEGORY / BREADCRUMB CLUES:
${this.formatSection(sections.categoryLines)}

PRICE LINES:
${this.formatSection(sections.priceLines)}

DISCOUNT / MRP LINES:
${this.formatSection(sections.discountLines)}

COUPON LINES:
${this.formatSection(sections.couponLines)}

BANK / EMI / CASHBACK OFFER LINES:
${this.formatSection(sections.bankOfferLines)}

GENERAL OFFER LINES:
${this.formatSection(sections.generalOfferLines)}

EXCHANGE OFFER LINES:
${this.formatSection(sections.exchangeOfferLines)}

RATING LINES:
${this.formatSection(sections.ratingLines)}

RATING BREAKDOWN LINES:
${this.formatSection(sections.ratingBreakdownLines)}

REVIEW LINES:
${this.formatSection(sections.reviewLines)}

REVIEW TITLE / TEXT LINES:
${this.formatSection(sections.reviewTitleLines)}

REVIEW IMAGE URLS:
${this.formatSection(sections.reviewImageUrls, 10)}

AVAILABILITY LINES:
${this.formatSection(sections.availabilityLines)}

DELIVERY LINES:
${this.formatSection(sections.deliveryLines)}

STOCK LINES:
${this.formatSection(sections.stockLines)}

DESCRIPTION / HIGHLIGHT LINES:
${this.formatSection(sections.descriptionLines)}

SPECIFICATION LINES:
${this.formatSection(sections.specificationLines)}

VARIANT / COLOR / SIZE / STORAGE LINES:
${this.formatSection(sections.variantLines)}

SELLER LINES:
${this.formatSection(sections.sellerLines)}

RETURN / REPLACEMENT / REFUND LINES:
${this.formatSection(sections.returnPolicyLines)}

WARRANTY / GUARANTEE LINES:
${this.formatSection(sections.warrantyLines)}

TRUST SIGNAL LINES:
${this.formatSection(sections.trustSignalLines)}

IMAGE URLS:
${this.formatSection(sections.imageUrls, 12)}
`.trim();
  }

  private formatSection(lines: string[], limit = 8): string {
    if (!lines.length) {
      return 'NOT_FOUND';
    }

    return lines
      .slice(0, limit)
      .map((line, index) => `${index + 1}. ${line}`)
      .join('\n');
  }

  private getCleanLines(markdown: string): string[] {
    return markdown
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .filter((line) => line.length <= 500)
      .filter((line) => !this.isVeryNoisyLine(line));
  }

  private isVeryNoisyLine(line: string): boolean {
    const lowerLine = line.toLowerCase();

    const noisyParts = [
      'aax-eu.amazon-adsystem.com',
      'is blocked',
      '${cardname}',
      '%cardname%',
      'descriptions off',
      'captions off',
      'keyboard shortcut',
      'an error occurred when processing your request',
      'try again',
      'add to wish list',
      'helpful](https://',
      'sign in',
      'new customer?',
      'start here',
      'returns centre',
      'customer-preferences',
      'footer',
    ];

    return noisyParts.some((noise) => lowerLine.includes(noise));
  }

  private findLinesByKeywords(
    markdown: string,
    keywords: string[],
    limit = 30,
  ): string[] {
    const lines = this.getCleanLines(markdown);

    return lines
      .filter((line) =>
        keywords.some((keyword) =>
          line.toLowerCase().includes(keyword.toLowerCase()),
        ),
      )
      .slice(0, limit);
  }

  private findTitleLikeLines(markdown: string): string[] {
    return this.getCleanLines(markdown)
      .filter((line) => {
        if (!line.startsWith('# ')) return false;

        const lowerLine = line.toLowerCase();

        const noisyTitles = [
          'add to your order',
          'standard plans',
          'product summary presents',
          'customers who viewed',
          'related products',
          'sponsored',
          'replacement instructions',
          'replacement verification',
          'about this item',
          'product information',
        ];

        return !noisyTitles.some((noise) => lowerLine.includes(noise));
      })
      .slice(0, 10);
  }

  private findCategoryLines(markdown: string): string[] {
    return this.getCleanLines(markdown)
      .filter((line) => {
        const lowerLine = line.toLowerCase();

        return (
          line.startsWith('[') &&
          line.includes('http') &&
          !lowerLine.includes('image') &&
          !lowerLine.includes('review') &&
          !lowerLine.includes('rating') &&
          !lowerLine.includes('₹') &&
          !lowerLine.includes('similar products') &&
          !lowerLine.includes('wishlist') &&
          !lowerLine.includes('seller') &&
          !lowerLine.includes('learn more')
        );
      })
      .slice(0, 12);
  }

  private findPriceLines(markdown: string): string[] {
    return this.getCleanLines(markdown)
      .filter((line) => /₹\s?[\d,]+/.test(line))
      .filter((line) => {
        const lowerLine = line.toLowerCase();

        const noisyPriceLines = [
          'emi plan',
          'processing fee',
          'interest',
          'total cost',
          'coupon',
          'extended warranty',
          'oneassist',
          'care plan',
        ];

        return !noisyPriceLines.some((noise) => lowerLine.includes(noise));
      })
      .slice(0, 20);
  }

  private findRatingLines(markdown: string): string[] {
    return this.getCleanLines(markdown)
      .filter((line) =>
        /rating|ratings|reviews|stars|out of 5|\d+(\.\d+)?\s*\|/i.test(line),
      )
      .filter((line) => {
        const lowerLine = line.toLowerCase();

        const noisyRatingLines = [
          'emi plan',
          'interest',
          'total cost',
          'oneassist',
          'care plan',
          'delivery',
          'security and privacy',
        ];

        return !noisyRatingLines.some((noise) => lowerLine.includes(noise));
      })
      .slice(0, 25);
  }

  private findDeliveryLines(markdown: string): string[] {
    return this.getCleanLines(markdown)
      .filter((line) =>
        /delivery|delivered|shipping|dispatch|arrives|arrival/i.test(line),
      )
      .filter((line) => {
        const lowerLine = line.toLowerCase();

        const noisyDeliveryLines = ['oneassist', 'care plan', 'review'];

        return !noisyDeliveryLines.some((noise) => lowerLine.includes(noise));
      })
      .slice(0, 20);
  }

  private findImageUrls(markdown: string): string[] {
    const matches = markdown.match(/https?:\/\/[^\s)]+/g) || [];

    return Array.from(new Set(matches))
      .filter((url) => /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url))
      .filter((url) => {
        const lowerUrl = url.toLowerCase();

        const noisyImageParts = [
          'sprite',
          'icon',
          'logo',
          'fls-',
          'trust',
          'secure',
          'badge',
          'blobio',
          'review',
          'imr',
        ];

        return !noisyImageParts.some((noise) => lowerUrl.includes(noise));
      })
      .slice(0, 40);
  }

  private findReviewImageUrls(markdown: string): string[] {
    const matches = markdown.match(/https?:\/\/[^\s)]+/g) || [];

    return Array.from(new Set(matches))
      .filter((url) => {
        const lowerUrl = url.toLowerCase();

        return (
          lowerUrl.includes('review') ||
          lowerUrl.includes('blobio') ||
          lowerUrl.includes('imr')
        );
      })
      .filter((url) => /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url))
      .slice(0, 20);
  }
}
