import { Injectable } from '@nestjs/common';
import { FirecrawlClientService } from '../firecrawl/firecrawl-client.service';
import { ScraperStrategy } from './scraper-strategy.interface';

@Injectable()
export class FlipkartScraperStrategy implements ScraperStrategy {
  platform = 'FLIPKART' as const;

  constructor(
    private readonly firecrawlClientService: FirecrawlClientService,
  ) {}

  async scrape(url: string) {
    const cleanUrl = this.cleanFlipkartUrl(url);

    const options = {
      formats: ['markdown', 'links', 'images', 'screenshot'],
      onlyMainContent: true,
      removeBase64Images: true,
      blockAds: true,
      location: {
        country: 'IN',
      },
      actions: [
        { type: 'wait', milliseconds: 1500 },
        { type: 'scroll', direction: 'down', amount: 900 },
        { type: 'wait', milliseconds: 1000 },
      ],
      waitFor: 2500,
      timeout: 60000,
    };

    return this.firecrawlClientService.scrape(cleanUrl, options);
  }

  private cleanFlipkartUrl(url: string): string {
    try {
      const parsed = new URL(url);

      if (!parsed.hostname.includes('flipkart.com')) {
        return url;
      }

      const pid = parsed.searchParams.get('pid');
      const cleanBaseUrl = `${parsed.origin}${parsed.pathname}`;

      return pid ? `${cleanBaseUrl}?pid=${pid}` : cleanBaseUrl;
    } catch {
      return url;
    }
  }
}
