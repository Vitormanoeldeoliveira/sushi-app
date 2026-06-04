import { RootStackParamList } from "@/app";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { Address } from "@/src/model/Address";
import { ORDER_STATUS_LABELS, Order, OrderItem } from "@/src/model/Order";
import { Product } from "@/src/model/Product";
import { addressService } from "@/src/services/addressService";
import { auth } from "@/src/services/connectionFireBase";
import { orderService } from "@/src/services/orderService";
import { productService } from "@/src/services/productService";
import { showOrderStatusNotification } from "@/src/services/notificationService";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

type OrderItemWithProduct = OrderItem & { product?: Product };

const formatCurrency = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatAddressLine = (address?: Address) => {
  if (!address) return "Endereço não encontrado";
  return `${address.street}, ${address.number} — ${address.neighborhood}, ${address.city}/${address.state}`;
};

const statusBadgeStyle = (status: Order["status"]) => {
  switch (status) {
    case "delivered":
      return { bg: "#1a3d2e", color: "#86efac" };
    case "not_received":
      return { bg: "#3d1a1a", color: "#fca5a5" };
    default:
      return { bg: "#2a2218", color: "#d4a574" };
  }
};

export default function PendingOrders() {
  const navigation = useNavigation<NavigationProps>();
  const userId = auth.currentUser?.uid;

  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Record<string, Address>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [orderItemsCache, setOrderItemsCache] = useState<
    Record<string, OrderItemWithProduct[]>
  >({});
  const [loadingItemsId, setLoadingItemsId] = useState<string | null>(null);

  const { pendingOrders, completedOrders } = useMemo(() => {
    const pending = orders.filter((o) => o.status === "pending");
    const completed = orders.filter((o) => o.status !== "pending");
    return { pendingOrders: pending, completedOrders: completed };
  }, [orders]);

  const showInfo = (title: string, message: string) => {
    if (Platform.OS === "web") alert(`${title}\n\n${message}`);
    else Alert.alert(title, message);
  };

  const loadOrders = useCallback(
    async (silent = false) => {
      if (!userId) {
        setOrders([]);
        if (!silent) setLoading(false);
        return;
      }

      try {
        const [userOrders, userAddresses] = await Promise.all([
          orderService.getByUser(userId),
          addressService.getByUser(userId),
        ]);

        const addressMap: Record<string, Address> = {};
        userAddresses.forEach((addr) => {
          if (addr.id) addressMap[addr.id] = addr;
        });

        setOrders(userOrders);
        setAddresses(addressMap);
      } catch {
        showInfo("Erro", "Não foi possível carregar seus pedidos.");
      } finally {
        if (!silent) setLoading(false);
        setRefreshing(false);
      }
    },
    [userId],
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadOrders();
    }, [loadOrders]),
  );

  const loadOrderItems = async (orderId: string) => {
    if (orderItemsCache[orderId]) return;

    setLoadingItemsId(orderId);
    try {
      const [items, products] = await Promise.all([
        orderService.getItemsByOrder(orderId),
        productService.getAll(),
      ]);

      const productByUuid = new Map<string, Product>();
      products.forEach((p) => {
        const key = p.uuid ?? p.id;
        if (key) productByUuid.set(key, p);
      });

      const enriched: OrderItemWithProduct[] = items.map((item) => ({
        ...item,
        product: productByUuid.get(item.uuid_product),
      }));

      setOrderItemsCache((prev) => ({ ...prev, [orderId]: enriched }));
    } catch {
      showInfo("Erro", "Não foi possível carregar os itens do pedido.");
    } finally {
      setLoadingItemsId(null);
    }
  };

  const toggleExpand = async (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }
    setExpandedOrderId(orderId);
    await loadOrderItems(orderId);
  };

  const handleStatusUpdate = async (
    orderId: string,
    status: "delivered" | "not_received",
  ) => {
    const order = orders.find((o) => o.id === orderId);
    setUpdatingId(orderId);
    try {
      await orderService.updateStatus(orderId, status);
      await showOrderStatusNotification(status, order?.value);
      setExpandedOrderId(null);
      await loadOrders(true);
      showInfo(
        "Pedido atualizado",
        status === "delivered"
          ? "Obrigado por confirmar a entrega!"
          : "Registramos que você não recebeu o pedido. Entre em contato conosco se precisar.",
      );
    } catch {
      showInfo("Erro", "Não foi possível atualizar o pedido.");
    } finally {
      setUpdatingId(null);
    }
  };

  const renderOrderItems = (orderId: string) => {
    if (loadingItemsId === orderId) {
      return (
        <ActivityIndicator
          color="#B32121"
          style={styles.itemsLoading}
        />
      );
    }

    const items = orderItemsCache[orderId];
    if (!items?.length) {
      return <Text style={styles.itemsEmpty}>Nenhum item encontrado.</Text>;
    }

    return items.map((item) => {
      const name = item.product?.name ?? "Produto";
      const unitPrice = Number(item.product?.price ?? 0);
      const lineTotal = unitPrice * item.quantity;

      return (
        <View key={item.id} style={styles.orderItemRow}>
          <Text style={styles.orderItemName}>
            {item.quantity}x {name}
          </Text>
          <Text style={styles.orderItemPrice}>
            {formatCurrency(lineTotal)}
          </Text>
        </View>
      );
    });
  };

  const renderOrderCard = (order: Order, showConfirmActions: boolean) => {
    const address = addresses[order.uuid_address];
    const isUpdating = updatingId === order.id;
    const isExpanded = expandedOrderId === order.id;
    const badge = statusBadgeStyle(order.status);

    return (
      <View key={order.id} style={styles.orderCard}>
        <TouchableOpacity
          style={styles.orderHeaderTouchable}
          onPress={() => order.id && toggleExpand(order.id)}
          activeOpacity={0.8}
        >
          <View style={styles.orderHeader}>
            <View style={styles.orderHeaderLeft}>
              <Text style={styles.orderValue}>
                {formatCurrency(order.value)}
              </Text>
              <Text style={styles.orderIdHint}>
                Pedido #{order.uuid?.slice(-6) ?? order.id?.slice(-6)}
              </Text>
            </View>
            <View style={styles.orderHeaderRight}>
              <View
                style={[styles.statusBadge, { backgroundColor: badge.bg }]}
              >
                <Text style={[styles.statusText, { color: badge.color }]}>
                  {ORDER_STATUS_LABELS[order.status]}
                </Text>
              </View>
              <Feather
                name={isExpanded ? "chevron-up" : "chevron-down"}
                size={22}
                color="#888"
              />
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.addressRow}>
          <Feather name="map-pin" size={16} color="#888" />
          <Text style={styles.addressText} numberOfLines={2}>
            {formatAddressLine(address)}
          </Text>
        </View>

        {isExpanded && (
          <View style={styles.itemsSection}>
            <Text style={styles.itemsSectionTitle}>Itens do pedido</Text>
            {order.id && renderOrderItems(order.id)}
          </View>
        )}

        {showConfirmActions && (
          <>
            <Text style={styles.confirmHint}>
              O pedido chegou até você?
            </Text>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[styles.actionButton, styles.receivedButton]}
                disabled={isUpdating}
                onPress={() =>
                  order.id && handleStatusUpdate(order.id, "delivered")
                }
              >
                <Feather name="check-circle" size={18} color="#F2EDE5" />
                <Text style={styles.actionButtonText}>Recebi</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.notReceivedButton]}
                disabled={isUpdating}
                onPress={() =>
                  order.id && handleStatusUpdate(order.id, "not_received")
                }
              >
                <Feather name="x-circle" size={18} color="#F2EDE5" />
                <Text style={styles.actionButtonText}>Não recebi</Text>
              </TouchableOpacity>
            </View>
            {isUpdating && (
              <ActivityIndicator
                style={{ marginTop: 8 }}
                color="#B32121"
              />
            )}
          </>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Meus pedidos"
        onBack={() => navigation.goBack()}
      />

      {!userId ? (
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Faça login para ver seus pedidos</Text>
        </View>
      ) : loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#B32121" />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.center}>
          <Feather name="package" size={56} color="#444" />
          <Text style={styles.emptyTitle}>Nenhum pedido ainda</Text>
          <Text style={styles.emptySubtitle}>
            Finalize uma compra no carrinho para acompanhar seus pedidos aqui.
          </Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={() => navigation.navigate("Home")}
          >
            <Text style={styles.emptyButtonText}>Ver cardápio</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadOrders(true);
              }}
              tintColor="#B32121"
            />
          }
        >
          {pendingOrders.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Pendentes</Text>
              {pendingOrders.map((order) => renderOrderCard(order, true))}
            </>
          )}

          {completedOrders.length > 0 && (
            <>
              <Text
                style={[
                  styles.sectionTitle,
                  pendingOrders.length > 0 && styles.sectionTitleSpaced,
                ]}
              >
                Histórico
              </Text>
              {completedOrders.map((order) => renderOrderCard(order, false))}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  emptyTitle: {
    color: "#F2EDE5",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 16,
    textAlign: "center",
  },
  emptySubtitle: {
    color: "#888",
    fontSize: 15,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 22,
  },
  emptyButton: {
    backgroundColor: "#B32121",
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
  },
  emptyButtonText: {
    color: "#F2EDE5",
    fontWeight: "bold",
    fontSize: 16,
  },
  scrollContent: { padding: 20, paddingBottom: 40 },
  sectionTitle: {
    color: "#F2EDE5",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  sectionTitleSpaced: {
    marginTop: 8,
  },
  orderCard: {
    backgroundColor: "#111",
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
  },
  orderHeaderTouchable: {
    marginBottom: 12,
  },
  orderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderHeaderLeft: {
    flex: 1,
  },
  orderHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  orderValue: {
    color: "#B32121",
    fontSize: 22,
    fontWeight: "bold",
  },
  orderIdHint: {
    color: "#666",
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  addressRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    marginBottom: 4,
  },
  addressText: {
    flex: 1,
    color: "#aaa",
    fontSize: 14,
    lineHeight: 20,
  },
  itemsSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#222",
  },
  itemsSectionTitle: {
    color: "#888",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  orderItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
  },
  orderItemName: {
    color: "#F2EDE5",
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  orderItemPrice: {
    color: "#B32121",
    fontSize: 14,
    fontWeight: "600",
  },
  itemsLoading: {
    marginVertical: 12,
  },
  itemsEmpty: {
    color: "#666",
    fontSize: 14,
    fontStyle: "italic",
  },
  confirmHint: {
    color: "#F2EDE5",
    fontSize: 15,
    marginTop: 14,
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 8,
  },
  receivedButton: { backgroundColor: "#1a4d2e" },
  notReceivedButton: { backgroundColor: "#4d1a1a" },
  actionButtonText: {
    color: "#F2EDE5",
    fontWeight: "bold",
    fontSize: 14,
  },
});
