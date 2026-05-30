import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { CartProvider } from "@/src/context/CartContext";
import { Product } from "@/src/model/Product";
import Cart from "@/src/screens/cart";
import Home from "@/src/screens/home";
import Login from "@/src/screens/login";
import CreateUser from "@/src/screens/login/create-user";
import ProductDetails from "@/src/screens/product";
import SaveProduct from "@/src/screens/product/save-product";
import Profile from "@/src/screens/profile";

export type RootStackParamList = {
  Login: undefined;
  CreateUser: undefined;
  Home: undefined;
  Profile: undefined;
  Cart: undefined;
  ProductDetails: { product: Product };
  SaveProduct: { product?: Product } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function HomeScreen() {
  return (
    <CartProvider>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="CreateUser" component={CreateUser} />
        <Stack.Screen name="Home" component={Home} />
        <Stack.Screen name="SaveProduct" component={SaveProduct} />
        <Stack.Screen name="Profile" component={Profile} />
        <Stack.Screen name="ProductDetails" component={ProductDetails} />
        <Stack.Screen name="Cart" component={Cart} />
      </Stack.Navigator>
    </CartProvider>
  );
}
