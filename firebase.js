import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDysTd9Z3oyr-HtPcGykZ0gNQ7rZdbtwSQ",
  authDomain: "incident-cfde0.firebaseapp.com",
  projectId: "incident-cfde0",
  storageBucket: "incident-cfde0.firebasestorage.app",
  messagingSenderId: "196443349610",
  appId: "1:196443349610:web:b5f9f48aae2e8eba74a013"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export { auth };