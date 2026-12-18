import type { User } from './common';

export interface VendorProfile {
  userId: string;
  specialties: string[];
  capabilities: string[];
  minOrderQty: number;
  leadTimeRangeDays: [number, number];
  rating: number;
  completedOrdersCount: number;
  responseTimeLabel: string;
  portfolioImages: string[];
}

export interface VendorSummary {
  user: User;
  profile: VendorProfile;
}
