export interface Coupon {
  code: string;
  label: string;
  type: "percent" | "fixed";
  value: number;
  minOrder?: number;
}

export const AVAILABLE_COUPONS: Coupon[] = [
  {
    code: "SUSHI10",
    label: "10% de desconto",
    type: "percent",
    value: 10,
  },
  {
    code: "BEMVINDO",
    label: "R$ 5,00 de desconto",
    type: "fixed",
    value: 5,
  },
  {
    code: "PRIMEIRACOMPRA",
    label: "R$ 15,00 de desconto (pedido mín. R$ 50)",
    type: "fixed",
    value: 15,
    minOrder: 50,
  },
];

export function findCoupon(code: string): Coupon | undefined {
  return AVAILABLE_COUPONS.find(
    (c) => c.code.toUpperCase() === code.trim().toUpperCase(),
  );
}
