import { Module } from '@nestjs/common';
import { ScraperService } from './scraper.service';
import { ScraperController } from './scraper.controller';
import { ProductScrapingChainService } from '../../shared/chains/product-scraping-chain.service';
import { FirecrawlClientService } from '../../shared/scraping/firecrawl/firecrawl-client.service';
import { AmazonScraperStrategy } from '../../shared/scraping/strategies/amazon-scraper.strategy.service';
import { FlipkartScraperStrategy } from '../../shared/scraping/strategies/flipkart-scraper.strategy.service';
import { MeeshoScraperStrategy } from '../../shared/scraping/strategies/meesho-scraper.strategy.service';
import { ScraperStrategyFactoryService } from '../../shared/scraping/scraper-strategy-factory.service';
import { FocusedMarkdownBuilderService } from '../../shared/markdown/focused-markdown-builder.service';
import { ProductExtractionLlmService } from '../../shared/llm/product-extraction-llm.service';
@Module({
  providers: [
    ScraperService,
    ProductScrapingChainService,
    FirecrawlClientService,
    ScraperStrategyFactoryService,
    AmazonScraperStrategy,
    FlipkartScraperStrategy,
    MeeshoScraperStrategy,
    FocusedMarkdownBuilderService,
    ProductExtractionLlmService,
  ],
  controllers: [ScraperController],
})
export class ScraperModule {}
