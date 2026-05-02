import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { BullModule } from '@nestjs/bullmq';
import { ScraperModule } from './modules/scraper/scraper.module';
import { ProductScrapingChainService } from './shared/chains/product-scraping-chain.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST,
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
    }),
    ScraperModule,
  ],
  controllers: [AppController],
  providers: [AppService, ProductScrapingChainService],
})
export class AppModule {}
