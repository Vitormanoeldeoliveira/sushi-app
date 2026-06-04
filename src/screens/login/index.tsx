import { RootStackParamList } from "@/app";
import { auth } from "@/src/services/connectionFireBase";
import { registerFcmTokenWithBackend } from "@/src/services/notificationService";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ImageBackground } from "expo-image";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

export default function Login() {
  const navigation = useNavigation<NavigationProps>();

  const [formValues, setFormValues] = useState({
    email: "",
    senha: "",
  });

  const validateEmail = (email: string) => {
    const regex = /^\S+@\S+\.\S+$/;
    return regex.test(email);
  };

  const returnInfo = (data: string) => {
    if (Platform.OS === "web") alert(data);
    else Alert.alert(data);
  };

  const singIn = async () => {
    const { email, senha } = formValues;

    try {
      await signInWithEmailAndPassword(auth, email, senha);
      await registerFcmTokenWithBackend();
      navigation.navigate("Home");
    } catch (e) {
      returnInfo(`Erro: ${e}`);
    }

    setFormValues({
      email: "",
      senha: "",
    });
  };

  const handleLogin = async () => {
    if (!validateEmail(formValues.email)) {
      returnInfo("Email inválido");
      return;
    }

    if (formValues.senha.length < 6) {
      returnInfo("A senha deve ter no mínimo 6 caracteres");
      return;
    }

    await singIn();
  };

  const handleRegister = () => navigation.navigate("CreateUser");

  return (
    <View style={styles.container}>
      <View style={{ flex: 10 }}>
        <ImageBackground
          source={require("@/assets/images/header/header-login.png")}
          style={{ flex: 4, width: "100%" }}
          resizeMode="cover"
        />
        <View
          style={{
            backgroundColor: "#0B0B0B",
            flex: 7,
            padding: 20,
            justifyContent: "flex-start",
            paddingTop: 100,
          }}
        >
          <Text style={styles.title}>Bem-vindo</Text>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={formValues.email}
            onChangeText={(value) =>
              setFormValues((prev) => ({ ...prev, email: value }))
            }
          />

          <TextInput
            placeholder="senha"
            value={formValues.senha}
            onChangeText={(value) =>
              setFormValues((prev) => ({ ...prev, senha: value }))
            }
            secureTextEntry
            style={styles.input}
          />

          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>Entrar</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Não tem uma conta? {"\n"}
              <Text style={styles.link} onPress={handleRegister}>
                Cadastre-se
              </Text>
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flex: 1,
    justifyContent: "center",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "#0B0B0B",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
    color: "#F2EDE5",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    color: "#F2EDE5",
  },
  button: {
    backgroundColor: "#B32121",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: {
    fontWeight: "bold",
    color: "#F2EDE5",
  },
  footer: {
    marginTop: 20,
    alignItems: "center",
  },
  footerText: {
    color: "#F2EDE5",
    textAlign: "center",
  },
  link: {
    color: "#B32121",
    fontWeight: "bold",
  },
});
