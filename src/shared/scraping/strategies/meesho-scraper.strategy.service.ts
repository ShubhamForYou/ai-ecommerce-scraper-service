import { Injectable } from '@nestjs/common';
import { FirecrawlClientService } from '../firecrawl/firecrawl-client.service';
import { ScraperStrategy } from './scraper-strategy.interface';

@Injectable()
export class MeeshoScraperStrategy implements ScraperStrategy {
  platform = 'MEESHO' as const;

  constructor(
    private readonly firecrawlClientService: FirecrawlClientService,
  ) {}

  async scrape(url: string) {
    const cleanUrl = this.cleanMeeshoUrl(url);

    const options = {
      formats: ['markdown', 'links', 'images'],
      onlyMainContent: true,
      removeBase64Images: true,
      blockAds: true,

      // Keep it simple. Do not use actions for Meesho right now.
      actions: [],

      location: {
        country: 'IN',
        languages: ['en-IN'],
      },

      waitFor: 1500,
      timeout: 45000,
    };

    return this.firecrawlClientService.scrape(cleanUrl, options);
  }

  private cleanMeeshoUrl(url: string): string {
    try {
      const parsed = new URL(url);

      if (!parsed.hostname.includes('meesho.com')) {
        return url;
      }

      // Remove tracking params. Keep only product path.
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return url;
    }
  }
}