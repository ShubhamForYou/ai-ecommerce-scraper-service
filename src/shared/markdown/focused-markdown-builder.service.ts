import { Injectable } from '@nestjs/common';
import { Platform } from '../utils/detect-platform';

type SupportedPlatform = Exclude<Platform, 'UNKNOWN'>;

type MarkdownSections = Record<string, string[]>;

interface FirecrawlMetadata {
  title?: string;
  description?: string;
  sourceURL?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  ogSiteName?: string;
  keywords?: string;
}

interface FirecrawlScrapeInput {
  markdown?: string;
  html?: string;
  rawHtml?: string;
  links?: string[];
  images?: string[];
  screenshot?: string;
  metadata?: FirecrawlMetadata;
  json?: Record<string, unknown>;
  warning?: string;
}

@Injectable()
export class FocusedMarkdownBuilderService {
  build(
    input: string | FirecrawlScrapeInput,
    platform: SupportedPlatform,
  ): string {
    const scrape = this.normalizeFirecrawlInput(input);
    const markdown = scrape.markdown ?? '';
    const sourceUrl = scrape.metadata?.sourceURL ?? '';

    const productId = this.getSourceProductId(sourceUrl, platform);

    const cleanLines = this.getCleanLines(markdown, platform, productId);
    const parsedTableRows = this.parseTableRows(cleanLines);
    const pairedKeyValues = this.pairAdjacentKeyValues(cleanLines);

    const enrichedLines = this.unique([
      ...cleanLines,
      ...parsedTableRows,
      ...pairedKeyValues,
    ]).filter((line) => {
      return (
        !this.isMarketplaceNoise(line) &&
        !this.isOtherProductLine(line, platform, productId)
      );
    });

    const sections: MarkdownSections = {
      PRODUCT_IDENTITY: this.findProductIdentityLines(
        enrichedLines,
        scrape.metadata,
        platform,
        productId,
      ),

      PRICING: this.findPricingLines(enrichedLines),

      OFFERS: this.findLinesByKeywords(enrichedLines, [
        'offer',
        'offers',
        'deal',
        'coupon',
        'bank',
        'card',
        'credit card',
        'debit card',
        'upi',
        'emi',
        'no cost emi',
        'cashback',
        'discount',
        'save',
        'exchange',
        'instant discount',
        'partner offer',
      ]),

      VARIANTS: this.findLinesByKeywords(enrichedLines, [
        'color',
        'colour',
        'size',
        'style',
        'storage',
        'ram',
        'rom',
        'capacity',
        'pack',
        'quantity',
        'pattern',
        'selected',
        'variant',
        'flavour',
        'flavor',
        'shade',
      ]),

      HIGHLIGHTS_OR_DESCRIPTION: this.findHighlightsOrDescriptionLines(
        enrichedLines,
        scrape.metadata,
      ),

      SPECIFICATIONS: this.findSpecificationLines(enrichedLines),

      RATINGS_AND_REVIEWS: this.findRatingAndReviewLines(enrichedLines),

      DELIVERY_AND_AVAILABILITY: this.findLinesByKeywords(enrichedLines, [
        'in stock',
        'out of stock',
        'available',
        'currently unavailable',
        'delivery',
        'delivered',
        'arrives',
        'shipping',
        'dispatch',
        'fulfilled by',
        'free delivery',
        'amazon delivered',
        'cash on delivery',
        'pay on delivery',
        'pincode',
        'serviceable',
      ]),

      RETURNS_AND_WARRANTY: this.findLinesByKeywords(enrichedLines, [
        'return',
        'returns',
        'replacement',
        'refund',
        'warranty',
        'guarantee',
        'service center',
        'service centre',
        'support',
        '10 days',
        '7 days',
      ]),

      SELLER_AND_TRUST: this.findLinesByKeywords(enrichedLines, [
        'seller',
        'sold by',
        'shipper',
        'fulfilled by',
        'assured',
        'bestseller',
        'best seller',
        'top brand',
        'verified',
        'trusted',
        'best sellers rank',
        'retail',
      ]),

      PRODUCT_IMAGE_URLS: this.findBestImageUrls(markdown, scrape, platform),

      EXTRACTION_WARNINGS: this.buildExtractionWarnings(
        platform,
        sourceUrl,
        productId,
      ),
    };

    return this.formatForLlm(sections, platform, scrape, productId);
  }

  private normalizeFirecrawlInput(
    input: string | FirecrawlScrapeInput,
  ): FirecrawlScrapeInput {
    if (typeof input === 'string') {
      return { markdown: input };
    }

    return input;
  }

  private getCleanLines(
    markdown: string,
    platform: SupportedPlatform,
    productId: string | null,
  ): string[] {
    return this.unique(
      markdown
        .split('\n')
        .map((line) => this.normalizeLine(line))
        .filter((line) => line.length > 0)
        .filter((line) => line.length <= 600)
        .filter((line) => !this.isMarkdownImageOnly(line))
        .filter((line) => !this.isGlobalNoise(line))
        .filter((line) => !this.isPlatformNoise(line, platform))
        .filter((line) => !this.isMarketplaceNoise(line))
        .filter((line) => !this.isOtherProductLine(line, platform, productId)),
    );
  }

  private normalizeLine(line: string): string {
    return this.stripMarkdownLinks(line)
      .replace(/!\[[^\]]*]\([^)]+\)/g, '')
      .replace(/\s+/g, ' ')
      .replace(/\u00a0/g, ' ')
      .replace(/\\+/g, '')
      .replace(/^\*\s+/, '')
      .replace(/^-\s+/, '')
      .replace(/^\d+\.\s*/, '')
      .trim();
  }

  private stripMarkdownLinks(line: string): string {
    return line.replace(/\[([^\]]+)]\(([^)]+)\)/g, '$1');
  }

  private isMarkdownImageOnly(line: string): boolean {
    return /^!\[.*?]\(.*?\)$/.test(line.trim());
  }

  private isGlobalNoise(line: string): boolean {
    const lower = line.toLowerCase();

    const noise = [
      'sign in',
      'login',
      'new customer',
      'customer service',
      'gift cards',
      'sell on',
      'footer',
      'privacy notice',
      'terms of use',
      'add to wishlist',
      'add to wish list',
      'wishlist',
      'add to cart',
      'cart',
      'buy now',
      'keyboard shortcut',
      'captions off',
      'descriptions off',
      'tracking',
      'pixel',
      'javascript',
      'cookie',
      'enable cookies',
      'skip to main content',
      'back to top',
      'share this product',
      'follow us',
      'report an issue',
      'image unavailable',
      'image not available',
      'page 1 of',
      'start over',
    ];

    return noise.some((item) => lower.includes(item));
  }

  private isPlatformNoise(
    line: string,
    platform: SupportedPlatform,
  ): boolean {
    const lower = line.toLowerCase();

    const platformNoise: Record<SupportedPlatform, string[]> = {
      AMAZON: [
        'customers who viewed',
        'customers also viewed',
        'related products',
        'sponsored products',
        'compare with similar items',
        'frequently bought together',
        'your browsing history',
        'aax-eu.amazon-adsystem.com',
        'oneassist',
        'amazon pay',
        'select brand',
        'select model',
        'we work hard to protect your security and privacy',
        'payment security system',
      ],

      FLIPKART: [
        'similar products',
        'recommended',
        'sponsored',
        'advertisement',
        'read more',
        'sticky footer',
        'flipkart plus',
        'explore plus',
        'supercoin',
      ],

      MEESHO: [
        'download app',
        'categories',
        'more categories',
        'become a supplier',
        'newsroom',
        'meesho blog',
        'social media',
      ],
    };

    return platformNoise[platform].some((item) => lower.includes(item));
  }

  private isMarketplaceNoise(line: string): boolean {
    const lower = line.toLowerCase();

    const noise = [
      'customers who viewed',
      'customers also viewed',
      'sponsored',
      'advertisement',
      'compare with similar items',
      'related products',
      'frequently bought together',
      'best sellers',
      'recently viewed',
      'you may also like',
      'similar products',
      'add to wish list',
      'wishlist',
      'cart',
      'login',
      'sign in',
      'we work hard to protect your security and privacy',
      'payment security system',
      'privacy',
      'terms',
      'cookie',
      'keyboard shortcut',
      'report an issue',
      'image unavailable',
      'image not available',
      'page 1 of',
      'start over',
      'helpful',
      'see more buying choices',
      'choose a different seller',
      '${cardname}',
      '%cardname%',
    ];

    return noise.some((item) => lower.includes(item));
  }

  private getSourceProductId(
    sourceUrl: string,
    platform: SupportedPlatform,
  ): string | null {
    if (platform === 'AMAZON') {
      return this.extractAmazonAsin(sourceUrl);
    }

    if (platform === 'FLIPKART') {
      return this.extractFlipkartPid(sourceUrl);
    }

    return null;
  }

  private extractAmazonAsin(text: string): string | null {
    const match =
      text.match(/\/dp\/([A-Z0-9]{10})/i) ||
      text.match(/\/gp\/product\/([A-Z0-9]{10})/i) ||
      text.match(/[?&]asin=([A-Z0-9]{10})/i);

    return match?.[1]?.toUpperCase() ?? null;
  }

  private extractFlipkartPid(text: string): string | null {
    try {
      const parsed = new URL(text);
      return parsed.searchParams.get('pid');
    } catch {
      const match = text.match(/[?&]pid=([A-Z0-9]+)/i);
      return match?.[1] ?? null;
    }
  }

  private isOtherProductLine(
    line: string,
    platform: SupportedPlatform,
    sourceProductId: string | null,
  ): boolean {
    if (!sourceProductId) return false;

    if (platform === 'AMAZON') {
      const asins = Array.from(
        line.matchAll(/\/(?:dp|gp\/product|product-reviews)\/([A-Z0-9]{10})/gi),
      ).map((match) => match[1].toUpperCase());

      if (asins.length === 0) return false;

      return asins.some((asin) => asin !== sourceProductId);
    }

    if (platform === 'FLIPKART') {
      const pids = Array.from(line.matchAll(/[?&]pid=([A-Z0-9]+)/gi)).map(
        (match) => match[1],
      );

      if (pids.length === 0) return false;

      return pids.some((pid) => pid !== sourceProductId);
    }

    return false;
  }

  private findProductIdentityLines(
    lines: string[],
    metadata?: FirecrawlMetadata,
    platform?: SupportedPlatform,
    productId?: string | null,
  ): string[] {
    const identity: string[] = [];

    if (metadata?.title) {
      identity.push(`title: ${metadata.title}`);
    }

    if (metadata?.ogTitle && metadata.ogTitle !== metadata.title) {
      identity.push(`ogTitle: ${metadata.ogTitle}`);
    }

    if (metadata?.description && metadata.description !== metadata.title) {
      identity.push(`description: ${metadata.description}`);
    }

    if (platform === 'AMAZON' && productId) {
      identity.push(`asin: ${productId}`);
    }

    if (platform === 'FLIPKART' && productId) {
      identity.push(`pid: ${productId}`);
    }

    const headingTitles = lines
      .filter((line) => /^#{1,3}\s+/.test(line))
      .filter((line) => !this.isMarketplaceNoise(line))
      .map((line) => line.replace(/^#{1,3}\s+/, '').trim())
      .filter((line) => line.length > 5)
      .slice(0, 4);

    return this.unique([...identity, ...headingTitles]);
  }

  private findPricingLines(lines: string[]): string[] {
    return lines
      .filter((line) => {
        const lower = line.toLowerCase();

        if (this.isMarketplaceNoise(line)) return false;

        if (
          lower.includes('delivery') ||
          lower.includes('security') ||
          lower.includes('privacy') ||
          lower.includes('seller') ||
          lower.includes('wishlist')
        ) {
          return false;
        }

        return (
          /₹\s?[\d,]+(?:\.\d{1,2})?/.test(line) ||
          /rs\.?\s?[\d,]+/i.test(line) ||
          /\b\d{1,2}%\s?(off|discount|savings)?\b/i.test(line) ||
          lower.includes('m.r.p') ||
          lower.includes('mrp') ||
          lower.includes('list price') ||
          lower.includes('inclusive of all taxes') ||
          lower.includes('deal price') ||
          lower.includes('emi starts') ||
          lower.includes('no cost emi')
        );
      })
      .filter((line) => !this.looksLikeLargeEmiTableRow(line))
      .slice(0, 20);
  }

  private looksLikeLargeEmiTableRow(line: string): boolean {
    const lower = line.toLowerCase();

    return (
      lower.includes('emi plan') ||
      lower.includes('interest(pa)') ||
      lower.includes('processing fee') ||
      lower.includes('bank will continue to charge interest')
    );
  }

  private findHighlightsOrDescriptionLines(
    lines: string[],
    metadata?: FirecrawlMetadata,
  ): string[] {
    const descriptionLines = [
      metadata?.description ? `description: ${metadata.description}` : '',
    ].filter(Boolean);

    const contextLines = this.extractContextBlock(lines, [
      'about this item',
      'highlights',
      'description',
      'product description',
      'features',
    ]).filter((line) => !this.isMarketplaceNoise(line));

    const featureLines = lines
      .filter((line) => {
        const lower = line.toLowerCase();

        if (this.isMarketplaceNoise(line)) return false;

        return (
          lower.includes('feature') ||
          lower.includes('highlight') ||
          lower.includes('spacious') ||
          lower.includes('durable') ||
          lower.includes('design') ||
          lower.includes('material') ||
          lower.includes('comfortable') ||
          lower.includes('battery') ||
          lower.includes('display') ||
          lower.includes('camera') ||
          lower.includes('fabric') ||
          lower.includes('wood') ||
          lower.includes('metal')
        );
      })
      .slice(0, 15);

    return this.unique([...descriptionLines, ...contextLines, ...featureLines]);
  }

  private findSpecificationLines(lines: string[]): string[] {
    const tableRows = this.parseTableRows(lines);
    const pairedRows = this.pairAdjacentKeyValues(lines);

    const keywordRows = this.findLinesByKeywords(lines, [
      'specification',
      'specifications',
      'details',
      'technical details',
      'product details',
      'brand',
      'model',
      'manufacturer',
      'material',
      'size',
      'color',
      'colour',
      'weight',
      'capacity',
      'warranty',
      'ram',
      'storage',
      'processor',
      'battery',
      'display',
      'camera',
      'fabric',
      'pattern',
      'fit',
      'dimensions',
      'included components',
      'style',
      'finish',
      'type',
      'in the box',
      'country of origin',
    ]);

    return this.unique([...tableRows, ...pairedRows, ...keywordRows]).filter(
      (line) => !this.isMarketplaceNoise(line),
    );
  }

  private findRatingAndReviewLines(lines: string[]): string[] {
    return lines
      .filter((line) => {
        const lower = line.toLowerCase();

        if (this.isMarketplaceNoise(line)) return false;
        if (lower.includes('review-image')) return false;
        if (lower.includes('blobio')) return false;

        return (
          lower.includes('rating') ||
          lower.includes('ratings') ||
          lower.includes('review') ||
          lower.includes('reviews') ||
          lower.includes('stars') ||
          lower.includes('verified purchase') ||
          lower.includes('certified buyer') ||
          /\b\d(\.\d)?\s*out of\s*5\b/i.test(line) ||
          /\b\d(\.\d)?\s*_?\d?\s*out of\s*5 stars\b/i.test(line)
        );
      })
      .slice(0, 20);
  }

  private findLinesByKeywords(lines: string[], keywords: string[]): string[] {
    return lines
      .filter((line) => {
        const lower = line.toLowerCase();

        if (this.isMarketplaceNoise(line)) return false;

        return keywords.some((keyword) => lower.includes(keyword));
      })
      .slice(0, 25);
  }

  private parseTableRows(lines: string[]): string[] {
    const result: string[] = [];

    for (const line of lines) {
      if (!line.includes('|')) continue;

      const cells = line
        .split('|')
        .map((cell) => cell.replace(/<br>/gi, ' ').trim())
        .filter(Boolean);

      if (cells.length < 2) continue;

      if (cells.some((cell) => /^-+$/.test(cell))) continue;

      const key = cells[0];
      const value = cells.slice(1).join(' | ');

      if (!key || !value) continue;
      if (key.length > 80 || value.length > 250) continue;

      result.push(`${key}: ${value}`);
    }

    return result;
  }

  private pairAdjacentKeyValues(lines: string[]): string[] {
    const result: string[] = [];

    const likelyLabels = [
      'colour',
      'color',
      'size',
      'style',
      'brand',
      'model',
      'material',
      'capacity',
      'storage',
      'ram',
      'pattern',
      'fit',
      'warranty',
      'seller',
      'manufacturer',
      'dimensions',
      'weight',
      'finish',
      'type',
      'quantity',
      'pack',
    ];

    for (let i = 0; i < lines.length - 1; i++) {
      const current = lines[i].replace(/:$/, '').trim();
      const next = lines[i + 1].trim();

      const lowerCurrent = current.toLowerCase();

      const isLabel = likelyLabels.some((label) => lowerCurrent === label);

      if (!isLabel) continue;
      if (!next || next.length > 150) continue;
      if (this.isMarketplaceNoise(next)) continue;
      if (/^#{1,3}\s+/.test(next)) continue;

      result.push(`${current}: ${next}`);
    }

    return result;
  }

  private findBestImageUrls(
    markdown: string,
    scrape: FirecrawlScrapeInput,
    platform: SupportedPlatform,
  ): string[] {
    const markdownUrls = this.extractImageUrlsFromMarkdown(markdown);
    const firecrawlImages = scrape.images ?? [];
    const metadataImages = [scrape.metadata?.ogImage].filter(Boolean) as string[];

    return this.unique([...metadataImages, ...firecrawlImages, ...markdownUrls])
      .filter((url) => this.isLikelyProductImage(url, platform))
      .slice(0, 6);
  }

  private extractImageUrlsFromMarkdown(markdown: string): string[] {
    const matches = markdown.match(/https?:\/\/[^\s)\]"']+/g) || [];

    return matches.filter((url) =>
      /\.(jpg|jpeg|png|webp|avif)(\?|$)/i.test(url),
    );
  }

  private isLikelyProductImage(
    url: string,
    platform: SupportedPlatform,
  ): boolean {
    const lower = url.toLowerCase();

    if (!/^https?:\/\//i.test(url)) return false;
    if (!/\.(jpg|jpeg|png|webp|avif)(\?|$)/i.test(url)) return false;

    const globalNoise = [
      'sprite',
      'icon',
      'logo',
      'badge',
      'trust',
      'secure',
      'review',
      'rating',
      'stars',
      'placeholder',
      'transparent',
      'avatar',
      'profile',
      'favicon',
      'thumbnail',
      '.mp4',
      'promos',
      'banner',
    ];

    if (globalNoise.some((item) => lower.includes(item))) {
      return false;
    }

    if (platform === 'AMAZON') {
      const amazonNoise = [
        'images-eu.ssl-images-amazon.com',
        '_ac_ul',
        '_ss64',
        '_ss75',
        '_ss100',
        '_sr100',
        '_sr165',
        '_sr330',
        '/g/31/',
        'iconfarm',
        'sash',
        'aplus-media',
      ];

      if (amazonNoise.some((item) => lower.includes(item))) {
        return false;
      }

      return lower.includes('m.media-amazon.com/images/i/');
    }

    if (platform === 'FLIPKART') {
      const flipkartNoise = [
        '/blobio/',
        '/promos/',
        '/fk-p-flap/',
        '/www/',
        'review-image',
        'supercoin',
      ];

      if (flipkartNoise.some((item) => lower.includes(item))) {
        return false;
      }

      return lower.includes('rukminim2.flixcart.com/image/');
    }

    return true;
  }

  private buildExtractionWarnings(
    platform: SupportedPlatform,
    sourceUrl: string,
    productId: string | null,
  ): string[] {
    return [
      `genericBuilder: true`,
      productId ? `sourceProductId: ${productId}` : `sourceProductId: NOT_FOUND`,
      `otherProductLinesFiltered: true`,
      `marketplaceNoiseFiltered: true`,
      `imageUrlsFiltered: true`,
      platform === 'AMAZON'
        ? 'amazonRecommendationImagesFiltered: true'
        : '',
      platform === 'FLIPKART'
        ? 'flipkartReviewAndPromoImagesFiltered: true'
        : '',
      sourceUrl ? `sourceUrlUsedForIdentity: true` : '',
    ].filter(Boolean);
  }

  private extractContextBlock(
    lines: string[],
    headers: string[],
    maxLines = 14,
  ): string[] {
    const startIndex = lines.findIndex((line) => {
      const lower = line.toLowerCase();
      return headers.some((header) => lower.includes(header));
    });

    if (startIndex === -1) return [];

    const block: string[] = [];

    for (const line of lines.slice(startIndex, startIndex + maxLines)) {
      if (block.length > 0 && /^#{1,3}\s/.test(line)) {
        break;
      }

      if (!this.isMarketplaceNoise(line)) {
        block.push(line);
      }
    }

    return block;
  }

  private formatForLlm(
    sections: MarkdownSections,
    platform: SupportedPlatform,
    scrape: FirecrawlScrapeInput,
    productId: string | null,
  ): string {
    const orderedSections: [string, string[]][] = [
      ['PRODUCT_IDENTITY', sections.PRODUCT_IDENTITY],
      ['PRICING', sections.PRICING],
      ['OFFERS', sections.OFFERS],
      ['VARIANTS', sections.VARIANTS],
      ['HIGHLIGHTS_OR_DESCRIPTION', sections.HIGHLIGHTS_OR_DESCRIPTION],
      ['SPECIFICATIONS', sections.SPECIFICATIONS],
      ['RATINGS_AND_REVIEWS', sections.RATINGS_AND_REVIEWS],
      ['DELIVERY_AND_AVAILABILITY', sections.DELIVERY_AND_AVAILABILITY],
      ['RETURNS_AND_WARRANTY', sections.RETURNS_AND_WARRANTY],
      ['SELLER_AND_TRUST', sections.SELLER_AND_TRUST],
      ['PRODUCT_IMAGE_URLS', sections.PRODUCT_IMAGE_URLS],
      ['EXTRACTION_WARNINGS', sections.EXTRACTION_WARNINGS],
    ];

    const firecrawlInfo = [
      `platform: ${platform}`,
      scrape.metadata?.sourceURL ? `sourceURL: ${scrape.metadata.sourceURL}` : '',
      productId ? `sourceProductId: ${productId}` : '',
      scrape.screenshot ? `screenshot: ${scrape.screenshot}` : '',
      scrape.warning ? `firecrawlWarning: ${scrape.warning}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const formattedSections = orderedSections
      .map(([header, lines]) => {
        const content = this.formatSection(
          lines ?? [],
          this.getSectionLimit(header),
        );
        return `### ${header}\n${content}`;
      })
      .join('\n\n');

    return `### SCRAPE_CONTEXT\n${firecrawlInfo}\n\n${formattedSections}`.trim();
  }

  private getSectionLimit(header: string): number {
    const limits: Record<string, number> = {
      PRODUCT_IDENTITY: 8,
      PRICING: 10,
      OFFERS: 10,
      VARIANTS: 12,
      HIGHLIGHTS_OR_DESCRIPTION: 12,
      SPECIFICATIONS: 20,
      RATINGS_AND_REVIEWS: 12,
      DELIVERY_AND_AVAILABILITY: 10,
      RETURNS_AND_WARRANTY: 10,
      SELLER_AND_TRUST: 8,
      PRODUCT_IMAGE_URLS: 6,
      EXTRACTION_WARNINGS: 8,
    };

    return limits[header] ?? 10;
  }

  private formatSection(lines: string[], limit: number): string {
    const cleaned = this.limitSection(
      this.unique(lines)
        .map((line) => line.trim())
        .filter(Boolean),
      limit,
    );

    if (!cleaned.length) return 'NOT_FOUND';

    return cleaned.map((line, index) => `${index + 1}. ${line}`).join('\n');
  }

  private limitSection(lines: string[], limit: number): string[] {
    return lines.slice(0, limit);
  }

  private unique(values: string[]): string[] {
    return Array.from(
      new Set(values.map((value) => value.trim()).filter(Boolean)),
    );
  }
}