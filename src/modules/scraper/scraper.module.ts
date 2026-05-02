import { Module } from '@nestjs/common';
import { ScraperService } from './scraper.service';
import { ScraperController } from './scraper.controller';
import { ProductScrapingChainService } from '../../shared/chains/product-scraping-chain.service';

@Module({
  providers: [ScraperService, ProductScrapingChainService],
  controllers: [ScraperController]
})
export class ScraperModule {}
