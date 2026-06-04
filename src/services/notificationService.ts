import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { apiPost } from "./apiClient";
import { auth } from "./connectionFireBase";

const ORDERS_CHANNEL_ID = "orders";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let androidChannelReady = false;

function isExpoGo(): boolean {
  return Constants.appOwnership === "expo";
}

async function ensureAndroidChannel() {
  if (Platform.OS !== "android" || androidChannelReady) return;

  await Notifications.setNotificationChannelAsync(ORDERS_CHANNEL_ID, {
    name: "Pedidos",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#B32121",
    sound: "default",
  });
  androidChannelReady = true;
}

export async function initNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  await ensureAndroidChannel();
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (!Device.isDevice) return false;

  await ensureAndroidChannel();

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;

  const { status } = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });

  return status === "granted";
}

/** Notificação local imediata — funciona no Expo Go e em build nativo. */
export async function showOrderConfirmationNotification(
  orderTotal: number,
): Promise<boolean> {
  if (Platform.OS === "web") return false;

  const granted = await requestNotificationPermissions();
  if (!granted) return false;

  await ensureAndroidChannel();

  const formattedTotal = orderTotal.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Pedido pendente",
      body: `Seu pedido de ${formattedTotal} foi recebido e está aguardando entrega.`,
      sound: "default",
      data: { screen: "PendingOrders" },
      ...(Platform.OS === "android" && { channelId: ORDERS_CHANNEL_ID }),
    },
    trigger: null,
  });

  return true;
}

export async function showOrderStatusNotification(
  status: "delivered" | "not_received",
  orderTotal?: number,
): Promise<boolean> {
  if (Platform.OS === "web") return false;

  const granted = await requestNotificationPermissions();
  if (!granted) return false;

  await ensureAndroidChannel();

  const formattedTotal =
    orderTotal !== undefined
      ? orderTotal.toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        })
      : null;

  const content =
    status === "delivered"
      ? {
          title: "Pedido entregue",
          body: formattedTotal
            ? `Seu pedido de ${formattedTotal} foi marcado como entregue. Bom apetite!`
            : "Seu pedido foi marcado como entregue. Bom apetite!",
        }
      : {
          title: "Pedido não recebido",
          body: formattedTotal
            ? `Seu pedido de ${formattedTotal} foi marcado como não recebido.`
            : "Seu pedido foi marcado como não recebido.",
        };

  await Notifications.scheduleNotificationAsync({
    content: {
      ...content,
      sound: "default",
      data: { screen: "PendingOrders", status },
      ...(Platform.OS === "android" && { channelId: ORDERS_CHANNEL_ID }),
    },
    trigger: null,
  });

  return true;
}

/**
 * Registra token FCM/APNs no backend (push remoto).
 * No Expo Go isso não funciona — use development build + google-services.json.
 */
export async function registerFcmTokenWithBackend(): Promise<void> {
  if (Platform.OS === "web") return;
  if (!auth.currentUser) return;
  if (isExpoGo()) return;

  const granted = await requestNotificationPermissions();
  if (!granted) return;

  try {
    const devicePush = await Notifications.getDevicePushTokenAsync();
    const token = devicePush.data;

    if (!token) return;

    await apiPost("/api/notifications/token", { token }, true);
  } catch (error) {
    console.warn("Falha ao registrar token FCM:", error);
  }
}

export function addNotificationReceivedListener(
  listener: (notification: Notifications.Notification) => void,
) {
  return Notifications.addNotificationReceivedListener(listener);
}

export function addNotificationResponseListener(
  listener: (response: Notifications.NotificationResponse) => void,
) {
  return Notifications.addNotificationResponseReceivedListener(listener);
}
