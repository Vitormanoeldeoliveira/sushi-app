import { RootStackParamList } from "@/app";
import { useCart } from "@/src/context/CartContext";
import { AVAILABLE_COUPONS } from "@/src/model/Coupon";
import { getProductImage } from "@/src/utils/imageHelper";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import { useState } from "react";
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function Cart() {
  const navigation = useNavigation<NavigationProps>();
  const {
    items,
    appliedCoupon,
    subtotal,
    discount,
    total,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useCart();

  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const showInfo = (title: string, message: string) => {
    if (Platform.OS === "web") alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  };

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) {
      setCouponMessage({ text: "Digite um código de cupom.", isError: true });
      return;
    }

    const result = applyCoupon(couponCode);
    setCouponMessage({ text: result.message, isError: !result.success });

    if (result.success) {
      setCouponCode("");
    }
  };

  const handleRemoveCoupon = () => {
    removeCoupon();
    setCouponMessage(null);
    setCouponCode("");
  };

  const handleCheckout = () => {
    if (items.length === 0) {
      showInfo("Carrinho vazio", "Adicione itens antes de finalizar a compra.");
      return;
    }

    if (appliedCoupon?.minOrder && subtotal < appliedCoupon.minOrder) {
      showInfo(
        "Cupom inválido",
        `O pedido precisa ser de no mínimo ${formatCurrency(appliedCoupon.minOrder)} para usar este cupom.`,
      );
      return;
    }

    showInfo(
      "Pedido confirmado!",
      `Total: ${formatCurrency(total)}\n\nObrigado pela sua compra! Em breve seu pedido estará a caminho.`,
    );
    clearCart();
    navigation.navigate("Home");
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Feather name="chevron-left" size={28} color="#F2EDE5" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Carrinho</Text>
        <View style={styles.backButton} />
      </SafeAreaView>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="shopping-bag" size={64} color="#444" />
          <Text style={styles.emptyTitle}>Seu carrinho está vazio</Text>
          <Text style={styles.emptySubtitle}>
            Explore o cardápio e adicione seus favoritos!
          </Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={() => navigation.navigate("Home")}
          >
            <Text style={styles.emptyButtonText}>Ver cardápio</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {items.map((item) => (
              <View key={item.product.id} style={styles.cartItem}>
                <Image
                  source={getProductImage(item.product.image)}
                  style={styles.itemImage}
                  contentFit="cover"
                />
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  <Text style={styles.itemPrice}>
                    {formatCurrency(Number(item.product.price))}
                  </Text>

                  <View style={styles.quantityRow}>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() =>
                        updateQuantity(item.product.id!, item.quantity - 1)
                      }
                    >
                      <Feather name="minus" size={18} color="#F2EDE5" />
                    </TouchableOpacity>
                    <Text style={styles.quantityText}>{item.quantity}</Text>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() =>
                        updateQuantity(item.product.id!, item.quantity + 1)
                      }
                    >
                      <Feather name="plus" size={18} color="#F2EDE5" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.itemActions}>
                  <Text style={styles.itemTotal}>
                    {formatCurrency(
                      Number(item.product.price) * item.quantity,
                    )}
                  </Text>
                  <TouchableOpacity
                    onPress={() => removeItem(item.product.id!)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather name="trash-2" size={20} color="#FF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            <View style={styles.couponSection}>
              <Text style={styles.sectionTitle}>Cupom de desconto</Text>

              {appliedCoupon ? (
                <View style={styles.appliedCouponBox}>
                  <View>
                    <Text style={styles.appliedCouponCode}>
                      {appliedCoupon.code}
                    </Text>
                    <Text style={styles.appliedCouponLabel}>
                      {appliedCoupon.label}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={handleRemoveCoupon}>
                    <Feather name="x" size={22} color="#F2EDE5" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.couponInputRow}>
                  <TextInput
                    style={styles.couponInput}
                    placeholder="Ex: SUSHI10"
                    placeholderTextColor="#666"
                    value={couponCode}
                    onChangeText={setCouponCode}
                    autoCapitalize="characters"
                  />
                  <TouchableOpacity
                    style={styles.applyButton}
                    onPress={handleApplyCoupon}
                  >
                    <Text style={styles.applyButtonText}>Aplicar</Text>
                  </TouchableOpacity>
                </View>
              )}

              {couponMessage && (
                <Text
                  style={[
                    styles.couponMessage,
                    couponMessage.isError && styles.couponMessageError,
                  ]}
                >
                  {couponMessage.text}
                </Text>
              )}

              <View style={styles.availableCoupons}>
                <Text style={styles.availableTitle}>Cupons disponíveis:</Text>
                {AVAILABLE_COUPONS.map((coupon) => (
                  <TouchableOpacity
                    key={coupon.code}
                    style={styles.couponChip}
                    onPress={() => {
                      setCouponCode(coupon.code);
                      setCouponMessage(null);
                    }}
                  >
                    <Text style={styles.couponChipText}>{coupon.code}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryValue}>
                  {formatCurrency(subtotal)}
                </Text>
              </View>
              {discount > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Desconto</Text>
                  <Text style={styles.discountValue}>
                    - {formatCurrency(discount)}
                  </Text>
                </View>
              )}
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={handleCheckout}
            >
              <Text style={styles.checkoutText}>Finalizar compra</Text>
              <Text style={styles.checkoutPrice}>{formatCurrency(total)}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: "#F2EDE5",
    fontSize: 24,
    fontWeight: "bold",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  emptyTitle: {
    color: "#F2EDE5",
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 20,
  },
  emptySubtitle: {
    color: "#888",
    fontSize: 16,
    textAlign: "center",
    marginTop: 8,
  },
  emptyButton: {
    backgroundColor: "#B32121",
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 24,
  },
  emptyButtonText: {
    color: "#F2EDE5",
    fontSize: 18,
    fontWeight: "bold",
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 140 },
  cartItem: {
    flexDirection: "row",
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
  },
  itemImage: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: "#222",
  },
  itemInfo: { flex: 1, marginLeft: 12 },
  itemName: {
    color: "#F2EDE5",
    fontSize: 16,
    fontWeight: "bold",
  },
  itemPrice: {
    color: "#B32121",
    fontSize: 14,
    marginTop: 4,
    fontWeight: "bold",
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 12,
  },
  quantityButton: {
    backgroundColor: "#222",
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  quantityText: {
    color: "#F2EDE5",
    fontSize: 16,
    fontWeight: "bold",
    minWidth: 24,
    textAlign: "center",
  },
  itemActions: {
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: 72,
    marginLeft: 8,
  },
  itemTotal: {
    color: "#F2EDE5",
    fontSize: 14,
    fontWeight: "bold",
  },
  couponSection: {
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#F2EDE5",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  couponInputRow: {
    flexDirection: "row",
    gap: 10,
  },
  couponInput: {
    flex: 1,
    backgroundColor: "#222",
    color: "#F2EDE5",
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  applyButton: {
    backgroundColor: "#B32121",
    paddingHorizontal: 20,
    borderRadius: 8,
    justifyContent: "center",
  },
  applyButtonText: {
    color: "#F2EDE5",
    fontWeight: "bold",
    fontSize: 16,
  },
  appliedCouponBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1a3d1a",
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2d6a2d",
  },
  appliedCouponCode: {
    color: "#4ade80",
    fontSize: 16,
    fontWeight: "bold",
  },
  appliedCouponLabel: {
    color: "#86efac",
    fontSize: 12,
    marginTop: 2,
  },
  couponMessage: {
    color: "#4ade80",
    fontSize: 13,
    marginTop: 8,
  },
  couponMessageError: {
    color: "#FF4444",
  },
  availableCoupons: {
    marginTop: 14,
  },
  availableTitle: {
    color: "#888",
    fontSize: 13,
    marginBottom: 8,
  },
  couponChip: {
    alignSelf: "flex-start",
    backgroundColor: "#222",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "#333",
  },
  couponChipText: {
    color: "#B32121",
    fontWeight: "bold",
    fontSize: 13,
  },
  summary: {
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 16,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  summaryLabel: { color: "#888", fontSize: 16 },
  summaryValue: { color: "#F2EDE5", fontSize: 16 },
  discountValue: { color: "#4ade80", fontSize: 16, fontWeight: "bold" },
  totalRow: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#333",
    marginBottom: 0,
  },
  totalLabel: {
    color: "#F2EDE5",
    fontSize: 20,
    fontWeight: "bold",
  },
  totalValue: {
    color: "#B32121",
    fontSize: 22,
    fontWeight: "bold",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    backgroundColor: "#000",
    padding: 20,
    paddingBottom: 35,
    borderTopWidth: 1,
    borderTopColor: "#222",
  },
  checkoutButton: {
    backgroundColor: "#B32121",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderRadius: 15,
  },
  checkoutText: { color: "#F2EDE5", fontWeight: "bold", fontSize: 18 },
  checkoutPrice: { color: "#F2EDE5", fontWeight: "bold", fontSize: 18 },
});
