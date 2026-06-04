import { apiGet } from "./apiClient";

export interface ShippingQuote {
  city: string;
  fee: number;
  isJales: boolean;
  label: string;
}

export const shippingService = {
  async getQuote(city: string): Promise<ShippingQuote> {
    const params = new URLSearchParams({ city: city.trim() });
    return apiGet<ShippingQuote>(`/api/shipping?${params.toString()}`);
  },
};
