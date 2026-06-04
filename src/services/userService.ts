import { apiGet, apiPatch } from "./apiClient";

export interface UserProfile {
  uid: string;
  nome?: string;
  telefone?: string;
  email?: string;
}

export const userService = {
  async getMe(): Promise<UserProfile> {
    return apiGet<UserProfile>("/api/users/me", true);
  },

  async updateMe(data: {
    nome: string;
    telefone: string;
  }): Promise<void> {
    await apiPatch("/api/users/me", data, true);
  },
};
