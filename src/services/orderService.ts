import { CartItem } from "../model/CartItem";
import { Order, OrderItem, OrderStatus } from "../model/Order";
import { getProductUuid } from "../model/Product";
import { apiGet, apiPatch, apiPost } from "./apiClient";

export const orderService = {
  async getByUser(_uuidUser: string): Promise<Order[]> {
    return apiGet<Order[]>("/api/orders/me", true);
  },

  async getPendingByUser(uuidUser: string): Promise<Order[]> {
    const orders = await this.getByUser(uuidUser);
    return orders.filter((o) => o.status === "pending");
  },

  async getItemsByOrder(uuidOrder: string): Promise<OrderItem[]> {
    return apiGet<OrderItem[]>(`/api/orders/${uuidOrder}/items`, true);
  },

  async createFromCart(
    _uuidUser: string,
    uuidAddress: string,
    value: number,
    cartItems: CartItem[],
    city: string,
  ): Promise<Order> {
    const items = cartItems.map((item) => ({
      quantity: item.quantity,
      uuid_product: getProductUuid(item.product)!,
    }));

    return apiPost<Order>(
      "/api/orders",
      {
        uuid_address: uuidAddress,
        value,
        city,
        items,
      },
      true,
    );
  },

  async updateStatus(orderId: string, status: OrderStatus): Promise<void> {
    await apiPatch(`/api/orders/${orderId}/status`, { status }, true);
  },
};
