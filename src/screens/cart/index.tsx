import { RootStackParamList } from "@/app";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { useCart } from "@/src/context/CartContext";
import { Address, emptyAddressForm } from "@/src/model/Address";
import { AVAILABLE_COUPONS } from "@/src/model/Coupon";
import { getProductUuid } from "@/src/model/Product";
import { addressService } from "@/src/services/addressService";
import { auth } from "@/src/services/connectionFireBase";
import { fetchAddressByCep, normalizeCep } from "@/src/services/cepService";
import { requestNotificationPermissions, registerFcmTokenWithBackend, showOrderConfirmationNotification } from "@/src/services/notificationService";
import { orderService } from "@/src/services/orderService";
import { shippingService, ShippingQuote } from "@/src/services/shippingService";
import { getProductImage } from "@/src/utils/imageHelper";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { TextInputMask } from "react-native-masked-text";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatAddressShort = (address: Address) =>
  `${address.street}, ${address.number} — ${address.neighborhood}`;

export default function Cart() {
  const navigation = useNavigation<NavigationProps>();
  const insets = useSafeAreaInsets();
  const userId = auth.currentUser?.uid;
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
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [addressForm, setAddressForm] = useState(emptyAddressForm());
  const [shippingQuote, setShippingQuote] = useState<ShippingQuote | null>(
    null,
  );
  const [loadingShipping, setLoadingShipping] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
  const shippingFee = shippingQuote?.fee ?? 0;
  const grandTotal = total + shippingFee;

  const loadAddresses = useCallback(async () => {
    if (!userId) {
      setAddresses([]);
      setSelectedAddressId(null);
      return;
    }
    setLoadingAddresses(true);
    try {
      const data = await addressService.getByUser(userId);
      setAddresses(data);
      setSelectedAddressId((prev) => {
        if (prev && data.some((a) => a.id === prev)) return prev;
        return data[0]?.id ?? null;
      });
    } catch {
      setAddresses([]);
    } finally {
      setLoadingAddresses(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadAddresses();
      registerFcmTokenWithBackend();
      requestNotificationPermissions();
    }, [loadAddresses]),
  );

  useEffect(() => {
    const city = selectedAddress?.city?.trim();
    if (!city) {
      setShippingQuote(null);
      return;
    }

    let cancelled = false;
    setLoadingShipping(true);

    shippingService
      .getQuote(city)
      .then((quote) => {
        if (!cancelled) setShippingQuote(quote);
      })
      .catch(() => {
        if (!cancelled) setShippingQuote(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingShipping(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedAddress?.city, selectedAddressId]);

  useEffect(() => {
    if (!showAddressForm) return;

    const digits = normalizeCep(addressForm.cep);
    if (digits.length !== 8) {
      setCepError(null);
      return;
    }

    let cancelled = false;
    setLoadingCep(true);
    setCepError(null);

    fetchAddressByCep(digits)
      .then((data) => {
        if (cancelled) return;
        if (!data) {
          setCepError("CEP não encontrado.");
          return;
        }
        setAddressForm((prev) => ({
          ...prev,
          street: data.street || prev.street,
          neighborhood: data.neighborhood || prev.neighborhood,
          city: data.city || prev.city,
          state: data.state || prev.state,
        }));
      })
      .catch(() => {
        if (!cancelled) setCepError("Não foi possível buscar o CEP.");
      })
      .finally(() => {
        if (!cancelled) setLoadingCep(false);
      });

    return () => {
      cancelled = true;
    };
  }, [addressForm.cep, showAddressForm]);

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

  const handleSaveAddress = async () => {
    if (!userId) {
      showInfo(
        "Login necessário",
        "Entre na sua conta para cadastrar um endereço.",
      );
      return;
    }

    const { cep, city, neighborhood, number, state, street } = addressForm;
    if (!street.trim() || !number.trim() || !neighborhood.trim()) {
      showInfo("Endereço incompleto", "Preencha rua, número e bairro.");
      return;
    }
    if (!city.trim() || !state.trim() || cep.replace(/\D/g, "").length < 8) {
      showInfo("Endereço incompleto", "Preencha CEP, cidade e estado.");
      return;
    }

    setSavingAddress(true);
    try {
      const created = await addressService.create({
        ...addressForm,
        uuid_user: userId,
      });
      setAddresses((prev) => [...prev, created]);
      setSelectedAddressId(created.id!);
      setAddressForm(emptyAddressForm());
      setShowAddressForm(false);
      showInfo("Endereço salvo", "Seu novo endereço foi cadastrado.");
    } catch {
      showInfo("Erro", "Não foi possível salvar o endereço.");
    } finally {
      setSavingAddress(false);
    }
  };

  const handleClearCart = () => {
    const confirm = () => {
      clearCart();
      setCouponMessage(null);
      setCouponCode("");
    };

    if (Platform.OS === "web") {
      if (window.confirm("Remover todos os itens do carrinho?")) confirm();
      return;
    }

    Alert.alert(
      "Limpar carrinho",
      "Deseja remover todos os itens do carrinho?",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Limpar", style: "destructive", onPress: confirm },
      ],
    );
  };

  const handleCheckout = async () => {
    if (items.length === 0) {
      showInfo("Carrinho vazio", "Adicione itens antes de finalizar a compra.");
      return;
    }

    if (!userId) {
      showInfo(
        "Login necessário",
        "Entre na sua conta para finalizar a compra.",
      );
      return;
    }

    if (!selectedAddressId || !selectedAddress) {
      showInfo(
        "Endereço obrigatório",
        "Selecione ou cadastre um endereço de entrega.",
      );
      return;
    }

    if (!shippingQuote) {
      showInfo(
        "Frete indisponível",
        "Não foi possível calcular o frete para este endereço.",
      );
      return;
    }

    if (appliedCoupon?.minOrder && subtotal < appliedCoupon.minOrder) {
      showInfo(
        "Cupom inválido",
        `O pedido precisa ser de no mínimo ${formatCurrency(appliedCoupon.minOrder)} para usar este cupom.`,
      );
      return;
    }

    setCheckingOut(true);
    try {
      await orderService.createFromCart(
        userId,
        selectedAddressId,
        total,
        items,
        selectedAddress.city,
      );
      const notified = await showOrderConfirmationNotification(grandTotal);
      showInfo(
        "Pedido confirmado!",
        notified
          ? `Total: ${formatCurrency(grandTotal)}\n\nEnviamos uma notificação sobre seu pedido.`
          : `Total: ${formatCurrency(grandTotal)}\n\nAtive as notificações nas configurações do celular para receber avisos de pedidos.`,
      );
      clearCart();
      navigation.navigate("PendingOrders");
    } catch {
      showInfo("Erro", "Não foi possível finalizar o pedido. Tente novamente.");
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Carrinho"
        onBack={() => navigation.goBack()}
      />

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
            {items.map((item) => {
              const productUuid = getProductUuid(item.product)!;
              return (
                <View key={productUuid} style={styles.cartItem}>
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
                          updateQuantity(productUuid, item.quantity - 1)
                        }
                      >
                        <Feather name="minus" size={18} color="#F2EDE5" />
                      </TouchableOpacity>
                      <Text style={styles.quantityText}>{item.quantity}</Text>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() =>
                          updateQuantity(productUuid, item.quantity + 1)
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
                      onPress={() => removeItem(productUuid)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Feather name="trash-2" size={20} color="#FF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            <TouchableOpacity
              style={styles.clearCartRow}
              onPress={handleClearCart}
              activeOpacity={0.7}
            >
              <Feather name="trash-2" size={16} color="#FF8A8A" />
              <Text style={styles.clearCartRowText}>Limpar carrinho</Text>
            </TouchableOpacity>

            <View style={styles.addressSection}>
              <Text style={styles.sectionTitle}>Endereço de entrega</Text>

              <View style={styles.paymentHint}>
                <Feather name="info" size={14} color="#888" />
                <Text style={styles.paymentHintText}>
                  Pagamento apenas na entrega (dinheiro ou cartão ao receber).
                </Text>
              </View>

              {!userId ? (
                <Text style={styles.addressHint}>
                  Faça login para selecionar ou cadastrar um endereço.
                </Text>
              ) : loadingAddresses ? (
                <ActivityIndicator
                  color="#B32121"
                  style={{ marginVertical: 12 }}
                />
              ) : addresses.length > 0 ? (
                addresses.map((address) => {
                  const selected = selectedAddressId === address.id;
                  return (
                    <TouchableOpacity
                      key={address.id}
                      style={[
                        styles.addressCard,
                        selected && styles.addressCardSelected,
                      ]}
                      onPress={() => setSelectedAddressId(address.id!)}
                    >
                      <View
                        style={[
                          styles.radioOuter,
                          selected && styles.radioOuterSelected,
                        ]}
                      >
                        {selected && <View style={styles.radioInner} />}
                      </View>
                      <View style={styles.addressCardContent}>
                        <Text style={styles.addressCardTitle}>
                          {formatAddressShort(address)}
                        </Text>
                        <Text style={styles.addressCardSubtitle}>
                          {address.city}/{address.state} · CEP {address.cep}
                        </Text>
                      </View>
                      <Feather
                        name="map-pin"
                        size={18}
                        color={selected ? "#B32121" : "#555"}
                      />
                    </TouchableOpacity>
                  );
                })
              ) : (
                <Text style={styles.addressHint}>
                  Nenhum endereço cadastrado. Expanda abaixo para adicionar.
                </Text>
              )}

              <TouchableOpacity
                style={styles.expandHeader}
                onPress={() => setShowAddressForm((v) => !v)}
              >
                <Feather
                  name={showAddressForm ? "chevron-up" : "chevron-down"}
                  size={20}
                  color="#B32121"
                />
                <Text style={styles.expandTitle}>
                  {showAddressForm
                    ? "Ocultar cadastro de endereço"
                    : "Cadastrar novo endereço"}
                </Text>
              </TouchableOpacity>

              {showAddressForm && (
                <View style={styles.addressForm}>
                  <Text style={styles.formLabel}>CEP</Text>
                  <View style={styles.cepInputWrapper}>
                    <TextInputMask
                      type="custom"
                      options={{ mask: "99999-999" }}
                      style={[styles.formInput, styles.formInputCep]}
                      placeholder="00000-000"
                      placeholderTextColor="#666"
                      keyboardType="numeric"
                      value={addressForm.cep}
                      onChangeText={(cep) => {
                        setCepError(null);
                        setAddressForm((p) => ({ ...p, cep }));
                      }}
                    />
                    {loadingCep && (
                      <ActivityIndicator
                        color="#B32121"
                        style={styles.cepLoader}
                      />
                    )}
                  </View>
                  {cepError ? (
                    <Text style={styles.cepErrorText}>{cepError}</Text>
                  ) : null}
                  <TextInput
                    style={styles.formInput}
                    placeholder="Rua"
                    placeholderTextColor="#666"
                    value={addressForm.street}
                    onChangeText={(street) =>
                      setAddressForm((p) => ({ ...p, street }))
                    }
                  />
                  <View style={styles.formRow}>
                    <TextInput
                      style={[styles.formInput, styles.formInputHalf]}
                      placeholder="Número"
                      placeholderTextColor="#666"
                      value={addressForm.number}
                      onChangeText={(number) =>
                        setAddressForm((p) => ({ ...p, number }))
                      }
                    />
                    <TextInput
                      style={[styles.formInput, styles.formInputHalf]}
                      placeholder="Bairro"
                      placeholderTextColor="#666"
                      value={addressForm.neighborhood}
                      onChangeText={(neighborhood) =>
                        setAddressForm((p) => ({ ...p, neighborhood }))
                      }
                    />
                  </View>
                  <View style={styles.formRow}>
                    <TextInput
                      style={[styles.formInput, styles.formInputHalf]}
                      placeholder="Cidade"
                      placeholderTextColor="#666"
                      value={addressForm.city}
                      onChangeText={(city) =>
                        setAddressForm((p) => ({ ...p, city }))
                      }
                    />
                    <TextInput
                      style={[styles.formInput, styles.formInputSmall]}
                      placeholder="UF"
                      placeholderTextColor="#666"
                      maxLength={2}
                      autoCapitalize="characters"
                      value={addressForm.state}
                      onChangeText={(state) =>
                        setAddressForm((p) => ({
                          ...p,
                          state: state.toUpperCase(),
                        }))
                      }
                    />
                  </View>
                  <TouchableOpacity
                    style={styles.saveAddressButton}
                    onPress={handleSaveAddress}
                    disabled={savingAddress}
                  >
                    {savingAddress ? (
                      <ActivityIndicator color="#F2EDE5" />
                    ) : (
                      <Text style={styles.saveAddressText}>
                        Salvar endereço
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>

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
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Frete</Text>
                {loadingShipping ? (
                  <ActivityIndicator size="small" color="#B32121" />
                ) : shippingQuote ? (
                  <View style={styles.shippingValueCol}>
                    <Text style={styles.summaryValue}>
                      {formatCurrency(shippingFee)}
                    </Text>
                    <Text style={styles.shippingHint}>
                      {shippingQuote.label}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.shippingHint}>
                    Selecione um endereço
                  </Text>
                )}
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>
                  {formatCurrency(grandTotal)}
                </Text>
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <TouchableOpacity
              style={[
                styles.checkoutButton,
                checkingOut && styles.checkoutButtonDisabled,
              ]}
              onPress={handleCheckout}
              disabled={checkingOut}
            >
              {checkingOut ? (
                <ActivityIndicator color="#F2EDE5" />
              ) : (
                <>
                  <Text style={styles.checkoutText}>Finalizar compra</Text>
                  <Text style={styles.checkoutPrice}>
                    {formatCurrency(grandTotal)}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  clearCartRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 20,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2a2a2a",
    backgroundColor: "#111",
  },
  clearCartRowText: {
    color: "#FF8A8A",
    fontSize: 14,
    fontWeight: "600",
  },
  shippingValueCol: { alignItems: "flex-end" },
  shippingHint: { color: "#888", fontSize: 12, marginTop: 2 },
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
  addressSection: {
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  paymentHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: "#0d0d0d",
    borderRadius: 8,
  },
  paymentHintText: {
    flex: 1,
    color: "#777",
    fontSize: 12,
    lineHeight: 18,
  },
  addressHint: {
    color: "#888",
    fontSize: 14,
    marginBottom: 8,
  },
  addressCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#222",
    gap: 10,
  },
  addressCardSelected: {
    borderColor: "#B32121",
    backgroundColor: "#1f1414",
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#555",
    justifyContent: "center",
    alignItems: "center",
  },
  radioOuterSelected: {
    borderColor: "#B32121",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#B32121",
  },
  addressCardContent: { flex: 1 },
  addressCardTitle: {
    color: "#F2EDE5",
    fontSize: 14,
    fontWeight: "600",
  },
  addressCardSubtitle: {
    color: "#888",
    fontSize: 12,
    marginTop: 2,
  },
  expandHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
    paddingVertical: 8,
  },
  expandTitle: {
    color: "#B32121",
    fontSize: 15,
    fontWeight: "600",
  },
  addressForm: {
    marginTop: 8,
    gap: 10,
    overflow: "hidden",
  },
  formLabel: {
    color: "#888",
    fontSize: 13,
    marginBottom: -4,
  },
  formInput: {
    backgroundColor: "#222",
    color: "#F2EDE5",
    padding: 12,
    borderRadius: 8,
    fontSize: 15,
    minWidth: 0,
  },
  formRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  formInputHalf: { flex: 1, minWidth: 0 },
  formInputSmall: { width: 56, flexShrink: 0 },
  cepInputWrapper: {
    width: 160,
    maxWidth: "55%",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  formInputCep: {
    flex: 1,
    minWidth: 0,
  },
  cepLoader: {
    marginRight: 4,
  },
  cepErrorText: {
    color: "#FF8A8A",
    fontSize: 12,
    marginTop: -4,
  },
  saveAddressButton: {
    backgroundColor: "#333",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 4,
  },
  saveAddressText: {
    color: "#F2EDE5",
    fontWeight: "bold",
    fontSize: 15,
  },
  couponSection: {
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  checkoutButtonDisabled: {
    opacity: 0.7,
    justifyContent: "center",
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
