import { Injectable } from '@nestjs/common';
import { FirecrawlClientService } from '../firecrawl/firecrawl-client.service';
import { ScraperStrategy } from './scraper-strategy.interface';

@Injectable()
export class AmazonScraperStrategy implements ScraperStrategy {
  platform = 'AMAZON' as const;

  constructor(
    private readonly firecrawlClientService: FirecrawlClientService,
  ) {}

  async scrape(url: string) {
    const cleanUrl = this.cleanAmazonUrl(url);

    const options = {
      formats: ['markdown', 'links', 'images'],
      onlyMainContent: true,
      removeBase64Images: true,
      blockAds: true,
      location: {
        country: 'IN',
        languages: ['en-IN'],
      },
      headers: {
        'Accept-Language': 'en-IN,en-US;q=0.9,en;q=0.8',
      },
      actions: [
        { type: 'wait', milliseconds: 1500 },
        { type: 'scroll', direction: 'down', amount: 1200 },
        { type: 'wait', milliseconds: 1000 },
      ],
      waitFor: 2500,
      timeout: 60000,
    };

    return this.firecrawlClientService.scrape(cleanUrl, options);
  }

  private cleanAmazonUrl(url: string): string {
    const dpMatch = url.match(/\/dp\/([A-Z0-9]{10})/i);
    const gpMatch = url.match(/\/gp\/product\/([A-Z0-9]{10})/i);

    const asin = dpMatch?.[1] || gpMatch?.[1];

    if (!asin) {
      return url;
    }

    return `https://www.amazon.in/dp/${asin}`;
  }
}