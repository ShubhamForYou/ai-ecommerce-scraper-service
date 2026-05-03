import { Injectable } from '@nestjs/common';
import { Platform } from '../utils/detect-platform';
import { ScraperStrategy } from './strategies/scraper-strategy.interface';
import { AmazonScraperStrategy } from './strategies/amazon-scraper.strategy.service';
import { FlipkartScraperStrategy } from './strategies/flipkart-scraper.strategy.service';
import { MeeshoScraperStrategy } from './strategies/meesho-scraper.strategy.service';

@Injectable()
export class ScraperStrategyFactoryService {
  constructor(
    private readonly amazonScraperStrategy: AmazonScraperStrategy,
    private readonly flipkartScraperStrategy: FlipkartScraperStrategy,
    private readonly meeshoScraperStrategy: MeeshoScraperStrategy,
  ) {}

  getStrategy(platform: Exclude<Platform, 'UNKNOWN'>): ScraperStrategy {
    switch (platform) {
      case 'AMAZON':
        return this.amazonScraperStrategy;

      case 'FLIPKART':
        return this.flipkartScraperStrategy;

      case 'MEESHO':
        return this.meeshoScraperStrategy;

      default:
        throw new Error(`No scraper strategy found for platform: ${platform}`);
    }
  }
}