import { RootStackParamList } from "@/app";
import { useCart } from "@/src/context/CartContext";
import { productService } from "@/src/services/productService";
import { getProductImage } from "@/src/utils/imageHelper";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

export default function ProductDetails() {
  const route = useRoute<any>();
  const navigation = useNavigation<NavigationProps>();
  const insets = useSafeAreaInsets();
  const { product } = route.params;
  const { addItem } = useCart();

  const showAlert = (
    title: string,
    message: string,
    onConfirm?: () => void,
  ) => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(`${title}\n\n${message}`);
      if (confirmed && onConfirm) onConfirm();
    } else {
      Alert.alert(title, message, [
        { text: "Cancelar", style: "cancel" },
        { text: "Confirmar", style: "destructive", onPress: onConfirm },
      ]);
    }
  };

  const showInfo = (message: string) => {
    if (Platform.OS === "web") alert(message);
    else Alert.alert("Aviso", message);
  };

  const handleDelete = () => {
    showAlert(
      "Excluir Produto",
      `Tem certeza que deseja excluir "${product.name}"?`,
      async () => {
        try {
          await productService.delete(product.id);
          showInfo("Produto removido com sucesso.");
          navigation.navigate("Home");
        } catch (error) {
          showInfo("Não foi possível excluir o produto.");
        }
      },
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <View style={styles.imageContainer}>
          <Image
            source={getProductImage(product.image)}
            style={styles.image}
            contentFit="cover"
          />

          <View
            style={[
              styles.headerOverlay,
              { top: insets.top + 8, left: 20, right: 20 },
            ]}
          >
            <TouchableOpacity
              style={styles.roundButton}
              onPress={() => navigation.goBack()}
            >
              <Feather name="chevron-left" size={28} color="#fff" />
            </TouchableOpacity>

            <View style={styles.rightButtons}>
              <TouchableOpacity
                onPress={() => navigation.navigate("SaveProduct", { product })}
                style={[styles.roundButton, { marginRight: 10 }]}
              >
                <Feather name="edit-3" size={20} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleDelete}
                style={styles.roundButton}
              >
                <Feather name="trash-2" size={20} color="#FF4444" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.infoContainer}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{product.type.toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>
            {Number(product.price).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </Text>
          <View style={styles.divider} />
          <Text style={styles.sectionTitle}>Descrição</Text>
          <Text style={styles.description}>{product.description}</Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <TouchableOpacity
          style={styles.cartButton}
          onPress={() => {
            addItem(product);
            showInfo("Adicionado ao carrinho!");
          }}
        >
          <Text style={styles.cartButtonText}>Adicionar ao carrinho</Text>
          <Text style={styles.cartButtonPrice}>
            {Number(product.price).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  imageContainer: { width: "100%", height: 380 },
  image: { width: "100%", height: "100%", backgroundColor: "#111" },
  headerOverlay: {
    position: "absolute",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rightButtons: {
    flexDirection: "row",
  },
  roundButton: {
    backgroundColor: "rgba(0,0,0,0.6)",
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  infoContainer: {
    padding: 25,
    marginTop: -30,
    backgroundColor: "#000",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#B32121",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 10,
  },
  badgeText: { color: "#fff", fontWeight: "bold", fontSize: 10 },
  name: { color: "#fff", fontSize: 32, fontWeight: "bold" },
  price: { color: "#B32121", fontSize: 24, marginTop: 8, fontWeight: "bold" },
  divider: { height: 1, backgroundColor: "#333", marginVertical: 20 },
  sectionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  description: {
    color: "#aaa",
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 120,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    backgroundColor: "#000",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#222",
  },
  cartButton: {
    backgroundColor: "#B32121",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderRadius: 15,
  },
  cartButtonText: { color: "#fff", fontWeight: "bold", fontSize: 18 },
  cartButtonPrice: { color: "#fff", fontWeight: "bold", fontSize: 18 },
});
