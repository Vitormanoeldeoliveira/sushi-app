export interface Product {
  id?: string;
  uuid?: string;
  name: string;
  price: number;
  description: string;
  image: string;
  type: string;
}

export const getProductUuid = (product: Product): string | undefined =>
  product.uuid ?? product.id;
