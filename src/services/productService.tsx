import { get, push, ref, remove, update } from "firebase/database";
import { Product } from "../model/Product";
import { database } from "./connectionFireBase";

export const productService = {
  async create(product: Product) {
    const productRef = ref(database, "products");
    await push(productRef, product);
  },

  async getAll(): Promise<Product[]> {
    const snapshot = await get(ref(database, "products"));
    const data = snapshot.val();

    const products: Product[] = [];

    for (let id in data) {
      products.push({
        id,
        ...data[id],
      });
    }

    return products;
  },

  async update(id: string, product: Product) {
    const productRef = ref(database, `products/${id}`);
    await update(productRef, product);
  },

  async delete(id: string) {
    const productRef = ref(database, `products/${id}`);
    await remove(productRef);
  },
};
