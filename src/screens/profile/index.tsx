import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { TextInputMask } from "react-native-masked-text";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { RootStackParamList } from "@/app";
import { ScreenHeader } from "@/src/components/ScreenHeader";
import { auth } from "@/src/services/connectionFireBase";
import { userService } from "@/src/services/userService";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

export default function Profile() {
  const navigation = useNavigation<NavigationProps>();
  const userId = auth.currentUser?.uid;

  const [formValues, setFormValues] = useState({
    nome: "",
    telefone: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadUserData = useCallback(async () => {
    if (!userId) {
      setFormValues({ nome: "", telefone: "" });
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const profile = await userService.getMe();
      setFormValues({
        nome: profile.nome ?? "",
        telefone: profile.telefone ?? "",
      });
    } catch {
      Alert.alert("Erro", "Não foi possível carregar seus dados.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadUserData();
    }, [loadUserData]),
  );

  async function handleUpdate() {
    if (!userId) {
      Alert.alert("Login necessário", "Entre na sua conta para editar o perfil.");
      return;
    }

    if (!formValues.nome.trim()) {
      Alert.alert("Campo obrigatório", "Informe seu nome.");
      return;
    }

    setSaving(true);
    try {
      await userService.updateMe({
        nome: formValues.nome.trim(),
        telefone: formValues.telefone.trim(),
      });
      Alert.alert("Sucesso", "Dados atualizados!");
    } catch {
      Alert.alert("Erro", "Não foi possível salvar suas alterações.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Perfil" />

      <View style={styles.content}>
        {!userId ? (
          <Text style={styles.hint}>Faça login para ver e editar seu perfil.</Text>
        ) : loading ? (
          <ActivityIndicator size="large" color="#B32121" />
        ) : (
          <>
            <TextInput
              placeholder="Nome"
              placeholderTextColor="#999"
              value={formValues.nome}
              onChangeText={(value) =>
                setFormValues((prev) => ({ ...prev, nome: value }))
              }
              style={styles.input}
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

            <TouchableOpacity
              style={[styles.button, saving && styles.buttonDisabled]}
              onPress={handleUpdate}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Salvar alterações</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.footerItem}
          onPress={() => navigation.navigate("Home")}
        >
          <Text style={styles.footerText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.footerItem}
          onPress={() => navigation.navigate("PendingOrders")}
        >
          <Text style={styles.footerText}>Pedidos</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.footerItem}>
          <Text style={styles.footerText}>Perfil</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 0,
    justifyContent: "flex-start",
  },
  hint: {
    color: "#888",
    fontSize: 16,
    textAlign: "center",
    marginTop: 24,
  },
  footer: {
    height: 80,
    width: "100%",
    flexDirection: "row",
    backgroundColor: "#B32121",
  },
  footerItem: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  footerText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  input: {
    backgroundColor: "#222",
    color: "#fff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  button: {
    backgroundColor: "#B32121",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 10,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
