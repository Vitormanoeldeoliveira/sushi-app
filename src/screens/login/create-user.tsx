import { RootStackParamList } from "@/app";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import {
    Alert,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { TextInputMask } from "react-native-masked-text";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { auth, database } from "@/src/services/connectionFireBase";
import { registerFcmTokenWithBackend } from "@/src/services/notificationService";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { ref, set } from "firebase/database";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

export default function CreateUser() {
  const navigation = useNavigation<NavigationProps>();
  const insets = useSafeAreaInsets();

  const [booleans, setBooleans] = useState({
    passScreen: false,
  });

  const [formValues, setFormValues] = useState({
    nome: "",
    email: "",
    senha: "",
    telefone: "",
  });

  const validateEmail = (email: string) => {
    const regex = /^\S+@\S+\.\S+$/;
    return regex.test(email);
  };

  const returnInfo = (data: string) => {
    if (Platform.OS === "web") alert(data);
    else Alert.alert(data);
  };

  const createUser = async () => {
    const { email, senha, nome, telefone } = formValues;

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        senha,
      );

      const user = userCredential.user;

      if (user) {
        await set(ref(database, `users/${user.uid}`), {
          uid: user.uid,
          nome,
          telefone,
          email,
        });

        await registerFcmTokenWithBackend();
      }

      returnInfo("Usuário Cadastrado com sucesso");

      setFormValues({
        nome: "",
        email: "",
        senha: "",
        telefone: "",
      });

      setBooleans((booleans) => ({ ...booleans, passScreen: true }));
    } catch {
      returnInfo("Erro ao cadastrar usuário");
    }
  };

  const onSubmit = async () => {
    if (!formValues.nome.trim()) {
      returnInfo("Campo nome é obrigatório");
      return;
    }

    if (!validateEmail(formValues.email)) {
      returnInfo("Email inválido");
      return;
    }

    if (!formValues.telefone.length) {
      returnInfo("Campo telefone é obrigatório");
      return;
    }

    if (formValues.senha.length < 6) {
      returnInfo("A senha deve ter no mínimo 6 caracteres");
      return;
    }

    await createUser();
    // setTimeout(() =>
    //     navigation.navigate("Login"), 3000
    // )
  };

  const handleLogin = () => navigation.navigate("Login");

  useEffect(() => {
    if (booleans.passScreen) navigation.navigate("Home");
  }, [booleans.passScreen, navigation]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <Text style={styles.title}>Cadastro</Text>

      <TextInput
        style={styles.input}
        placeholder="Nome"
        value={formValues.nome}
        onChangeText={(value) =>
          setFormValues((prev) => ({ ...prev, nome: value }))
        }
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={formValues.email}
        autoCapitalize="none"
        keyboardType="email-address"
        onChangeText={(value) =>
          setFormValues((prev) => ({ ...prev, email: value }))
        }
      />
      <TextInput
        style={styles.input}
        placeholder="Senha"
        value={formValues.senha}
        secureTextEntry
        onChangeText={(value) =>
          setFormValues((prev) => ({ ...prev, senha: value }))
        }
      />
      <TextInputMask
        type="cel-phone"
        options={{
          maskType: "BRL",
          withDDD: true,
          dddMask: "(99) ",
        }}
        keyboardType="phone-pad"
        style={styles.input}
        placeholder="Telefone"
        value={formValues.telefone}
        onChangeText={(value) =>
          setFormValues((prev) => ({ ...prev, telefone: value }))
        }
      />

      <TouchableOpacity style={styles.button} onPress={onSubmit}>
        <Text style={styles.buttonText}>Cadastrar</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Já tem uma conta? {"\n"}
          <Text style={styles.link} onPress={handleLogin}>
            Entrar
          </Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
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
