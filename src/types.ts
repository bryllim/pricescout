import { z } from "zod";

export const OfferSchema = z.object({
  title: z.string(),
  seller: z.string(),
  price: z.number().positive(),
  currency: z.string().length(3),
  availability: z.string(),
  url: z.string().url(),
  confidence: z.number().min(0).max(1),
  evidence: z.string(),
  sourceTool: z.string()
});

export const CompareResultSchema = z.object({
  query: z.string(),
  country: z.string(),
  currency: z.string(),
  checkedAt: z.string(),
  bestOffer: OfferSchema.nullable(),
  offers: z.array(OfferSchema),
  warnings: z.array(z.string())
});

export type Offer = z.infer<typeof OfferSchema>;
export type CompareResult = z.infer<typeof CompareResultSchema>;

export interface CompareOptions {
  query: string;
  country: string;
  currency: string;
  maxResults: number;
}

export interface CandidatePage {
  title: string;
  url: string;
  snippet?: string;
  sourceTool: string;
}

export interface PriceMatch {
  price: number;
  currency: string;
  evidence: string;
  index: number;
}
