import { Address } from "../model/Address";
import { apiGet, apiPost } from "./apiClient";

export const addressService = {
  async getByUser(_uuidUser: string): Promise<Address[]> {
    return apiGet<Address[]>("/api/addresses/me", true);
  },

  async create(address: Omit<Address, "id">): Promise<Address> {
    return apiPost<Address>("/api/addresses", address, true);
  },
};
