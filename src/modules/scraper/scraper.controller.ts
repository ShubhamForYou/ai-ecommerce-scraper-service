import { Body, Controller, Post } from '@nestjs/common';
import { ScraperService } from './scraper.service';
import { ScrapeRequestDto } from './dto/scrape-request.dto';

@Controller('scrape')
export class ScraperController {
  constructor(private readonly scraperService: ScraperService) {}

  @Post()
  async scrape(@Body() scrapeRequestDto: ScrapeRequestDto) {
    return this.scraperService.scrapeProduct(scrapeRequestDto.url);
  }
}