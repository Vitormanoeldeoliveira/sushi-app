import { useEffect, useState } from 'react';
import {
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

import { RootStackParamList } from '@/app';
import { auth, database } from '@/src/services/connectionFireBase';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from 'expo-router';
import { child, get, ref, update } from 'firebase/database';
import { TextInputMask } from 'react-native-masked-text';

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

export default function Profile() {
    const user = auth.currentUser;
    const navigation = useNavigation<NavigationProps>();

    const [formValues, setFormValues] = useState({
        nome: "",
        telefone: ""
    })

    useEffect(() => {
        if (user) loadUserData();
    }, []);

    const loadUserData = async () => {
        if (!user?.uid) return

        try {
            const db = ref(database)
            const snapShot = await get(child(db, "users" + user.uid))

            if (snapShot.exists()) {
                console.log("TESTE4");
                const data = snapShot.val();
                setFormValues(prev => ({
                    ...prev,
                    nome: data.nome,
                    telefone: data.telefone,
                }));
            }
        } catch (error) {
            console.log(error);
        }
    }

    async function handleUpdate() {
        try {
            if (!user?.uid) return;

            await update(ref(database, 'users' + user.uid), {
                nome: formValues.nome,
                telefone: formValues.telefone,
            });

            console.log("atualizou");

            Alert.alert('Sucesso', 'Dados atualizados!');
        } catch (error: any) {
            console.log(error);

            if (error.code === 'auth/requires-recent-login') {
                Alert.alert(
                    'Segurança',
                    'Faça login novamente para alterar email ou senha.'
                );
            } else {
                Alert.alert('Erro', error.message);
            }
        }
    }

    return (
        <View style={styles.container}>
            <View style={{ flex: 9, padding: 20 }}>
                <Text style={styles.title}>Perfil</Text>

                <TextInput
                    placeholder="Nome"
                    placeholderTextColor="#999"
                    value={formValues.nome}
                    onChangeText={(value) => setFormValues((prev) => ({ ...prev, nome: value }))}
                    style={styles.input}
                />

                <TextInputMask
                    type="cel-phone"
                    options={{
                        maskType: 'BRL',
                        withDDD: true,
                        dddMask: '(99) '
                    }}
                    keyboardType="phone-pad"
                    style={styles.input}
                    placeholder="Telefone"
                    value={formValues.telefone}
                    onChangeText={(value) => setFormValues((prev) => ({ ...prev, telefone: value }))}
                />

                <TouchableOpacity style={styles.button} onPress={handleUpdate}>
                    <Text style={styles.buttonText}>Salvar alterações</Text>
                </TouchableOpacity>
            </View>
            <View style={styles.footer}>
                <TouchableOpacity style={styles.footerItem}
                    onPress={() => navigation.navigate("Home")}>
                    <Text style={[styles.footerText]}>Home</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.footerItem}
                >
                    <Text style={styles.footerText}>Perfil</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 10,
        backgroundColor: "#000",
        justifyContent: 'center'
    },
    title: {
        color: "#fff",
        fontSize: 28,
        marginBottom: 20,
        textAlign: 'center'
    },
    footer: {
        height: '10%',
        width: '100%',
        flexDirection: 'row',
        backgroundColor: '#B32121'
    },

    footerItem: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },

    footerText: {
        color: '#fff',
        fontSize: 24
    },
    input: {
        backgroundColor: "#222",
        color: "#fff",
        padding: 12,
        borderRadius: 8,
        marginBottom: 12
    },
    button: {
        backgroundColor: "#B32121",
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 10
    },
    buttonText: {
        color: "#fff",
        fontWeight: 'bold'
    }
});