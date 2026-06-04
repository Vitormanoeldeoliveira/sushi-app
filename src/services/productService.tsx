import { Product } from "../model/Product";
import { apiDelete, apiGet, apiPatch, apiPost } from "./apiClient";

export const productService = {
  async create(product: Omit<Product, "id" | "uuid">): Promise<Product> {
    return apiPost<Product>("/api/products", product, true);
  },

  async getAll(): Promise<Product[]> {
    return apiGet<Product[]>("/api/products");
  },

  async search(query: string, type?: string): Promise<Product[]> {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (type) params.set("type", type);
    const qs = params.toString();
    return apiGet<Product[]>(
      `/api/products/search${qs ? `?${qs}` : ""}`,
    );
  },

  async update(id: string, product: Partial<Product>) {
    return apiPatch<{ success: boolean }>(
      `/api/products/${id}`,
      product,
      true,
    );
  },

  async delete(id: string) {
    return apiDelete<{ success: boolean }>(`/api/products/${id}`, true);
  },
};
