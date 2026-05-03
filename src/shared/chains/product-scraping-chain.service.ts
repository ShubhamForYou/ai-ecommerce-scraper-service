import {
  BadGatewayException,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { Platform } from '../utils/detect-platform';
import { ScraperStrategyFactoryService } from '../scraping/scraper-strategy-factory.service';
import { FocusedMarkdownBuilderService } from '../markdown/focused-markdown-builder.service';

@Injectable()
export class ProductScrapingChainService {
  constructor(
    private readonly scraperStrategyFactoryService: ScraperStrategyFactoryService,
    private readonly focusedMarkdownBuilderService: FocusedMarkdownBuilderService,
  ) {}

  async extractProduct(url: string, platform: Exclude<Platform, 'UNKNOWN'>) {
    try {
      const strategy = this.scraperStrategyFactoryService.getStrategy(platform);

      const scrapeResult = await strategy.scrape(url);

      const focusedMarkdown = this.focusedMarkdownBuilderService.build(
        scrapeResult,
        platform,
      );

      return {
        platform,
        url,
        markdownLength: scrapeResult.markdown?.length ?? 0,
        focusedMarkdownLength: focusedMarkdown.length,
        focusedMarkdown,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const message =
        error instanceof Error
          ? error.message
          : 'Unknown markdown extraction error';

      throw new BadGatewayException(`Markdown extraction failed: ${message}`);
    }
  }
}