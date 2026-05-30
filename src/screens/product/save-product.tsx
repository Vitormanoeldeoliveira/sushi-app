import { RootStackParamList } from "@/app";
import { productService } from "@/src/services/productService";
import { Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { TextInputMask } from "react-native-masked-text";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

export default function SaveProduct() {
  const navigation = useNavigation<NavigationProps>();
  const route = useRoute<any>();
  const productToEdit = route.params?.product;

  const [loading, setLoading] = useState(false);
  const [formValues, setFormValues] = useState({
    name: "",
    description: "",
    price: "",
    type: "sushi",
    image: "",
  });

  useEffect(() => {
    if (productToEdit) {
      setFormValues({
        name: productToEdit.name,
        description: productToEdit.description,
        price: productToEdit.price.toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
        }),
        type: productToEdit.type,
        image: productToEdit.image,
      });
    }
  }, [productToEdit]);

  const handleSave = async () => {
    if (!formValues.name || !formValues.price || !formValues.description) {
      Alert.alert("Erro", "Campos obrigatórios vazios.");
      return;
    }
    try {
      setLoading(true);
      const cleanPrice = Number(
        formValues.price.replace("R$", "").replace(".", "").replace(",", "."),
      );
      const payload = {
        ...formValues,
        price: cleanPrice,
        image: formValues.image || "placeholder.png",
      };

      if (productToEdit) {
        await productService.update(productToEdit.id, payload);
        Alert.alert("Sucesso", "Produto atualizado!");
      } else {
        await productService.create(payload);
        Alert.alert("Sucesso", "Produto cadastrado!");
      }
      navigation.navigate("Home");
    } catch (error) {
      Alert.alert("Erro", "Não foi possível salvar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.navigate("Home")}
        >
          <Feather name="chevron-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {productToEdit ? "Editar" : "Novo"} Produto
        </Text>
        <View style={{ width: 44 }} />
      </SafeAreaView>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 25 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.label}>Nome</Text>
        <TextInput
          placeholder="Ex: Hot Roll Salmão"
          placeholderTextColor="#666"
          value={formValues.name}
          onChangeText={(v) => setFormValues((p) => ({ ...p, name: v }))}
          style={styles.input}
        />

        <Text style={styles.label}>Descrição</Text>
        <TextInput
          placeholder="Descreva os ingredientes..."
          placeholderTextColor="#666"
          multiline
          value={formValues.description}
          onChangeText={(v) => setFormValues((p) => ({ ...p, description: v }))}
          style={[styles.input, { height: 80, textAlignVertical: "top" }]}
        />

        <Text style={styles.label}>Preço</Text>
        <TextInputMask
          type={"money"}
          options={{
            precision: 2,
            separator: ",",
            delimiter: ".",
            unit: "R$ ",
            suffixUnit: "",
          }}
          value={formValues.price}
          onChangeText={(v) => setFormValues((p) => ({ ...p, price: v }))}
          style={styles.input}
        />

        <Text style={styles.label}>Caminho da Imagem (Assets ou URL)</Text>
        <TextInput
          placeholder="Ex: hot-roll.png ou http://..."
          placeholderTextColor="#666"
          value={formValues.image}
          onChangeText={(v) => setFormValues((p) => ({ ...p, image: v }))}
          style={styles.input}
        />

        <Text style={styles.label}>Categoria</Text>
        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              formValues.type === "sushi" && styles.typeButtonSelected,
            ]}
            onPress={() => setFormValues((p) => ({ ...p, type: "sushi" }))}
          >
            <Text style={styles.typeButtonText}>Sushi</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeButton,
              formValues.type === "bebidas" && styles.typeButtonSelected,
            ]}
            onPress={() => setFormValues((p) => ({ ...p, type: "bebidas" }))}
          >
            <Text style={styles.typeButtonText}>Bebida</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, loading && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={loading}
        >
          <Text style={styles.saveButtonText}>
            {loading ? "Processando..." : "Salvar Produto"}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 50 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 25,
    marginTop: 10,
    marginBottom: 10,
  },
  backButton: {
    backgroundColor: "#222",
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  label: {
    color: "#B32121",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 8,
    marginTop: 10,
  },
  input: {
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "#333",
    color: "#fff",
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    fontSize: 16,
  },
  typeContainer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 25,
  },
  typeButton: {
    flex: 1,
    backgroundColor: "#222",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#333",
  },
  typeButtonSelected: {
    backgroundColor: "#B32121",
    borderColor: "#B32121",
  },
  typeButtonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  saveButton: {
    backgroundColor: "#B32121",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#B32121",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  saveButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
});
