import { BadGatewayException, Injectable } from '@nestjs/common';
import FirecrawlApp from '@mendable/firecrawl-js';

@Injectable()
export class FirecrawlClientService {
  private readonly firecrawl = new FirecrawlApp({
    apiKey: process.env.FIRECRAWL_API_KEY,
  });

  async scrape(url: string, options: Record<string, any>) {
    try {
      const result = await this.firecrawl.scrape(url, options);

      if (!result?.markdown) {
        throw new BadGatewayException(
          'Firecrawl did not return markdown content',
        );
      }

      if (result.markdown.toLowerCase().includes('access denied')) {
        throw new BadGatewayException(
          'Target website blocked the scraping request: Access Denied',
        );
      }

      return result;
    } catch (error) {
      if (error instanceof BadGatewayException) {
        throw error;
      }

      const message =
        error instanceof Error ? error.message : 'Unknown Firecrawl error';

      throw new BadGatewayException(`Firecrawl scraping failed: ${message}`);
    }
  }
}