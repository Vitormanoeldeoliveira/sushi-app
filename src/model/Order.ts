export type OrderStatus = "pending" | "delivered" | "not_received";

export interface Order {
  id?: string;
  uuid?: string;
  status: OrderStatus;
  uuid_address: string;
  uuid_user: string;
  value: number;
  shipping_fee?: number;
  subtotal?: number;
}

export interface OrderItem {
  id?: string;
  quantity: number;
  uuid_order: string;
  uuid_product: string;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Aguardando entrega",
  delivered: "Entregue",
  not_received: "Não recebido",
};
