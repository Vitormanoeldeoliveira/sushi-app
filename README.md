# Sushi App — monorepo

Este repositório contém **dois projetos independentes**:

| Projeto | Pasta | Stack |
|---------|-------|-------|
| **Frontend** | raiz (`/`) | Expo / React Native |
| **Backend** | `/backend` | Node.js + Express + Firebase Admin |

## Início rápido

### 1. Backend

```bash
cd backend
cp .env.example .env
# Baixe serviceAccountKey.json do Firebase Console e coloque em backend/
npm install
npm run dev
```

### 2. Frontend

```bash
# na raiz do repositório
cp .env.example .env
npm install
npx expo start
```

Configure `EXPO_PUBLIC_API_URL` no `.env`:

- **Web / iOS simulador:** `http://localhost:3000`
- **Emulador Android:** `http://10.0.2.2:3000`
- **Celular físico:** IP da sua máquina na rede, ex. `http://192.168.1.10:3000`

### 3. Notificações FCM (Android)

1. No [Firebase Console](https://console.firebase.google.com), baixe `google-services.json` do app Android.
2. Coloque na raiz do frontend: `./google-services.json`
3. Faça login no app para registrar o token FCM no backend.
4. Ao finalizar um pedido, o backend envia a notificação push via FCM.

Para build nativo (não Expo Go), use `npx expo prebuild` ou EAS Build. No `app.json`, adicione em `expo.android`:

```json
"googleServicesFile": "./google-services.json"
```

O FCM **não funciona no Expo Go**; é necessário development build ou APK/IPA.

## Funcionalidades

- Carrinho com **limpar tudo**, cupons e checkout
- **Busca** de produtos na home
- **Frete** calculado pela API (valor menor em Jales, maior em outras cidades)
- **Push notifications** via Firebase Cloud Messaging ao confirmar pedido

## Estrutura do frontend

- `app/` — entrada Expo Router + navegação
- `src/screens/` — telas
- `src/services/` — cliente HTTP (`apiClient`) + Auth Firebase local
- `src/context/CartContext.tsx` — estado do carrinho

O frontend mantém **Firebase Auth** no dispositivo; produtos, pedidos, endereços e frete passam pela API.

## Estrutura do backend

Ver [backend/README.md](./backend/README.md).
