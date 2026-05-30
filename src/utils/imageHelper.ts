import { ImageSourcePropType } from "react-native";

export const ProductImages: { [key: string]: any } = {
  "hot-roll.png": require("@/assets/images/products/hot-roll.png"),
  "temaki.png": require("@/assets/images/products/temaki.png"),
  // "sushi-combo.png": require("@/assets/images/products/sushi-combo.png"),
  "placeholder.png": require("@/assets/images/header/header-home.png"),
};

export const getProductImage = (
  path: string | null | undefined,
): ImageSourcePropType => {
  if (!path || path.trim() === "") {
    return ProductImages["placeholder.png"];
  }

  if (
    path.startsWith("http") ||
    path.startsWith("file") ||
    path.startsWith("data:")
  ) {
    return { uri: path };
  }

  if (ProductImages[path]) {
    return ProductImages[path];
  }

  console.warn(`Imagem não encontrada no mapeador: ${path}`);
  return ProductImages["placeholder.png"];
};
