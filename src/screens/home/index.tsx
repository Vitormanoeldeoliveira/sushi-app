import { RootStackParamList } from "@/app";
import { useCart } from "@/src/context/CartContext";
import { Product } from "@/src/model/Product";
import { productService } from "@/src/services/productService";
import { getProductImage } from "@/src/utils/imageHelper";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

export default function Home() {
  const navigation = useNavigation<NavigationProps>();
  const insets = useSafeAreaInsets();
  const { itemCount } = useCart();
  const [selectedMenu, setSelectedMenu] = useState("sushi");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchProducts = async (query = searchQuery) => {
    try {
      setLoading(true);
      const data = query.trim()
        ? await productService.search(query, selectedMenu)
        : await productService.getAll();
      setProducts(data);
    } catch (error) {
      console.error("Erro ao buscar produtos:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      fetchProducts();
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchProducts(searchQuery);
    }, 350);
    return () => clearTimeout(timeout);
  }, [searchQuery, selectedMenu]);

  const filteredData = searchQuery.trim()
    ? products
    : products.filter((item) => item.type === selectedMenu);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={{ flex: 1 }}>
        <View style={styles.header}>
          <ImageBackground
            source={require("@/assets/images/header/header-home.png")}
            style={styles.headerImage}
            resizeMode="cover"
          />
        </View>

        <View style={styles.content}>
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.navigate("SaveProduct")}
          >
            <Text style={styles.buttonText}>Criar produto</Text>
          </TouchableOpacity>

          <TextInput
            style={styles.searchInput}
            placeholder="Buscar produto..."
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          <View style={styles.menuOptions}>
            <Text
              onPress={() => setSelectedMenu("sushi")}
              style={[
                styles.option,
                selectedMenu === "sushi" && styles.selectedOption,
              ]}
            >
              Sushi
            </Text>
            <Text
              onPress={() => setSelectedMenu("bebidas")}
              style={[
                styles.option,
                selectedMenu === "bebidas" && styles.selectedOption,
              ]}
            >
              Bebidas
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color="#B32121" />
              <Text style={styles.emptyText}>Carregando cardápio...</Text>
            </View>
          ) : filteredData.length > 0 ? (
            <ScrollView
              contentContainerStyle={styles.productScroll}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              bounces={false}
              style={{ width: "100%" }}
            >
              <View style={styles.productContainer}>
                {filteredData.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.product}
                    onPress={() =>
                      navigation.navigate("ProductDetails", { product: item })
                    }
                  >
                    <Image
                      source={getProductImage(item.image)}
                      style={styles.productImage}
                      contentFit="cover"
                      transition={500}
                    />
                    <Text style={styles.titleProduct}>{item.name}</Text>
                    <Text style={styles.subtitleProduct} numberOfLines={2}>
                      {item.description}
                    </Text>
                    <Text style={styles.priceProduct}>
                      {Number(item.price).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          ) : (
            <View style={styles.centerContainer}>
              <Text style={styles.emptyText}>Ops! Nenhum item disponível.</Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.shopping}
            onPress={() => navigation.navigate("Cart")}
          >
            <Image
              source={require("@/assets/images/icons/carrinho.png")}
              style={{ height: 54, width: 54 }}
            />
            {itemCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {itemCount > 99 ? "99+" : itemCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.footerItem}>
          <Text style={styles.footerText}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.footerItem}
          onPress={() => navigation.navigate("PendingOrders")}
        >
          <Text style={styles.footerText}>Pedidos</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.footerItem}
          onPress={() => navigation.navigate("Profile")}
        >
          <Text style={styles.footerText}>Perfil</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  header: { height: 350, width: "100%" },
  headerImage: { width: "100%", height: "100%" },
  content: { flex: 1, backgroundColor: "black", alignItems: "center" },
  button: {
    backgroundColor: "#B32121",
    padding: 15,
    borderRadius: 8,
    width: 268,
    marginTop: 20,
  },
  buttonText: {
    fontWeight: "bold",
    color: "#F2EDE5",
    fontSize: 24,
    textAlign: "center",
  },
  searchInput: {
    width: "90%",
    maxWidth: 400,
    backgroundColor: "#1a1a1a",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: "#F2EDE5",
    fontSize: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#333",
  },
  menuOptions: { flexDirection: "row", gap: 18, marginVertical: 20 },
  option: { color: "gray", fontSize: 32, fontWeight: "bold" },
  selectedOption: { color: "#F2EDE5" },
  productScroll: { paddingBottom: 120 },
  productContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  product: { width: "45%", margin: 8, alignItems: "center" },
  productImage: {
    width: 160,
    height: 125,
    borderRadius: 8,
    backgroundColor: "#111",
  },
  titleProduct: {
    fontSize: 20,
    marginTop: 8,
    color: "#F2EDE5",
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitleProduct: {
    fontSize: 12,
    marginTop: 4,
    color: "#CCC",
    textAlign: "center",
  },
  priceProduct: {
    fontSize: 16,
    marginTop: 4,
    color: "#F2EDE5",
    fontWeight: "bold",
  },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyText: { color: "#F2EDE5", fontSize: 18, marginTop: 10, opacity: 0.7 },
  shopping: {
    borderRadius: 180,
    backgroundColor: "#B32121",
    padding: 16,
    position: "absolute",
    bottom: 20,
    right: 20,
  },
  badge: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "#F2EDE5",
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#B32121",
    fontSize: 12,
    fontWeight: "bold",
  },
  footer: {
    height: 80,
    width: "100%",
    flexDirection: "row",
    backgroundColor: "#B32121",
  },
  footerItem: { flex: 1, justifyContent: "center", alignItems: "center" },
  footerText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
});
