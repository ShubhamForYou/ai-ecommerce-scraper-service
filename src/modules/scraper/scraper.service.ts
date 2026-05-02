import { BadRequestException, Injectable } from '@nestjs/common';
import { ProductScrapingChainService } from '../../shared/chains/product-scraping-chain.service';
import { detectPlatform } from '../../shared/utils/detect-platform';

@Injectable()
export class ScraperService {
  constructor(
    private readonly productScrapingChainService: ProductScrapingChainService,
  ) {}

  async scrapeProduct(url: string) {
    const platform = detectPlatform(url);

    if (platform === 'UNKNOWN') {
      throw new BadRequestException(
        'Only Amazon, Flipkart, and Meesho URLs are supported',
      );
    }

    const data = await this.productScrapingChainService.extractProduct(
      url,
      platform,
    );

    return {
      success: true,
      message: 'Product extracted successfully',
      data,
    };
  }
}