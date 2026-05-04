import { BadGatewayException, HttpException, Injectable } from '@nestjs/common';
import { ZodError } from 'zod';
import { Platform } from '../utils/detect-platform';
import { ProductExtractionSchema } from '../schemas/extraction.schema';
import { ScraperStrategyFactoryService } from '../scraping/scraper-strategy-factory.service';
import { FocusedMarkdownBuilderService } from '../markdown/focused-markdown-builder.service';
import { ProductExtractionLlmService } from '../llm/product-extraction-llm.service';

@Injectable()
export class ProductScrapingChainService {
  constructor(
    private readonly scraperStrategyFactoryService: ScraperStrategyFactoryService,
    private readonly focusedMarkdownBuilderService: FocusedMarkdownBuilderService,
    private readonly productExtractionLlmService: ProductExtractionLlmService,
  ) {}

  async extractProduct(url: string, platform: Exclude<Platform, 'UNKNOWN'>) {
    try {
      const strategy = this.scraperStrategyFactoryService.getStrategy(platform);

      const scrapeResult = await strategy.scrape(url);

      const focusedMarkdown = this.focusedMarkdownBuilderService.build(
        scrapeResult,
        platform,
      );

      const extractedData =
        await this.productExtractionLlmService.extractProductJson(
          focusedMarkdown,
          url,
          platform,
        );

      const validatedData = ProductExtractionSchema.parse(extractedData);

      return {
        platform,
        url,
        markdownLength: scrapeResult.markdown?.length ?? 0,
        focusedMarkdownLength: focusedMarkdown.length,
        extraction: validatedData,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      if (error instanceof ZodError) {
        throw new BadGatewayException({
          message: 'LLM output failed Zod validation',
          issues: error.issues,
        });
      }

      const message =
        error instanceof Error
          ? error.message
          : 'Unknown product extraction error';

      throw new BadGatewayException(`Product extraction failed: ${message}`);
    }
  }
}
