import { Platform } from '../../utils/detect-platform';

export type FirecrawlScrapeResult = {
  markdown?: string;
  html?: string;
  rawHtml?: string;
  links?: string[];
  images?: string[];
  screenshot?: string;
  metadata?: Record<string, unknown>;
  json?: Record<string, unknown>;
  warning?: string;
};

export interface ScraperStrategy {
  platform: Exclude<Platform, 'UNKNOWN'>;

  scrape(url: string): Promise<FirecrawlScrapeResult>;
}