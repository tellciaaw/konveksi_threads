import { USERS, VENDOR_PROFILES } from '../../data/mock';
import type { VendorRepository } from '../../shared/api/contracts';
import type { VendorSummary } from '../../types';

export function createMockVendorRepository(): VendorRepository {
  const summaries: VendorSummary[] = USERS.filter((u) => u.role === 'vendor').map((user) => ({
    user: { ...user },
    profile: VENDOR_PROFILES[user.id] ?? {
      userId: user.id,
      specialties: ['Kaos'],
      capabilities: ['Produksi Custom'],
      minOrderQty: 24,
      leadTimeRangeDays: [14, 21],
      rating: 4.7,
      completedOrdersCount: 10,
      responseTimeLabel: '± 30 menit',
      portfolioImages: [],
    },
  }));

  return {
    async listVendors(): Promise<VendorSummary[]> {
      return summaries.map((v) => ({
        user: { ...v.user },
        profile: { ...v.profile, specialties: [...v.profile.specialties], capabilities: [...v.profile.capabilities], portfolioImages: [...v.profile.portfolioImages] },
      }));
    },

    async getVendorById(vendorId: string): Promise<VendorSummary | null> {
      const found = summaries.find((v) => v.user.id === vendorId);
      if (!found) return null;
      return {
        user: { ...found.user },
        profile: { ...found.profile, specialties: [...found.profile.specialties], capabilities: [...found.profile.capabilities], portfolioImages: [...found.profile.portfolioImages] },
      };
    },
  };
}
