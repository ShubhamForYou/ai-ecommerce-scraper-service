import { z } from 'zod';

const BooleanWithNullDefaultFalse = z.preprocess(
  (value) => value ?? false,
  z.boolean(),
);

const GeneralOfferSchema = z.object({
  title: z.string(),
  description: z.string().nullable(),
  type: z.string().nullable(),
});

const OffersSchema = z.object({
  coupons: z.array(z.string()).default([]),
  bankOffers: z.array(z.string()).default([]),
  generalOffers: z.array(GeneralOfferSchema).default([]),
});

export const ProductExtractionSchema = z.object({
  platform: z.enum(['AMAZON', 'FLIPKART', 'MEESHO']),
  url: z.string().url(),

  product: z.object({
    title: z.string(),
    brand: z.string().nullable(),
    description: z.string().nullable(),
    category: z.string().nullable(),
    images: z.array(z.string().url()).default([]),
    specifications: z.record(z.string(), z.string()).default({}),
  }),

  pricing: z.object({
    currentPriceText: z.string().nullable(),
    currentPrice: z.number().nonnegative().nullable(),
    originalPriceText: z.string().nullable(),
    originalPrice: z.number().nonnegative().nullable(),
    discountPercentageText: z.string().nullable(),
    discountPercentage: z.number().min(0).max(100).nullable(),
    currency: z.string().default('INR'),
  }),

  offers: OffersSchema.default({
    coupons: [],
    bankOffers: [],
    generalOffers: [],
  }),

  reviews: z.object({
    ratingText: z.string().nullable(),
    rating: z.number().min(0).max(5).nullable(),
    totalReviewsText: z.string().nullable(),
    totalReviews: z.number().int().nonnegative().nullable(),
    reviewSummary: z.string().nullable(),
  }),

  availability: z.object({
    status: z.string().nullable(),
    deliveryInfo: z.string().nullable(),
    stockInfo: z.string().nullable(),
  }),

  insights: z.object({
    bestFor: z.string().nullable(),
    possibleConcerns: z.array(z.string()).default([]),
    valueForMoney: z.string().nullable(),
    isBestSeller: BooleanWithNullDefaultFalse,
    priceDropAlert: BooleanWithNullDefaultFalse,
    trustScore: z.number().min(0).max(100).nullable(),
  }),
});

export type ProductExtraction = z.infer<typeof ProductExtractionSchema>;