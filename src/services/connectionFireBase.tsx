import { initializeApp } from "firebase/app";

import { getAuth } from "firebase/auth"
import { getDatabase } from "firebase/database"

const firebaseConfig = {
  apiKey: "AIzaSyBl_b24eBhJJrQU_BLdx4WY7QJAgQsvydI",
  authDomain: "sushiapp-9ff97.firebaseapp.com",
  databaseURL: "https://sushiapp-9ff97-default-rtdb.firebaseio.com",
  projectId: "sushiapp-9ff97",
  storageBucket: "sushiapp-9ff97.firebasestorage.app",
  messagingSenderId: "1093586222076",
  appId: "1:1093586222076:web:ebbd522b30c285e5acd079",
  measurementId: "G-3Z7ZF180FK"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app)
export const database = getDatabase(app)

export default app