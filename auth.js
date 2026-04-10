import { auth } from "./firebase.js";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "firebase/auth";

export function signup(email, password) {
  createUserWithEmailAndPassword(auth, email, password)
    .then(() => alert("Signup Success ✅"))
    .catch(err => alert(err.message));
}

export function login(email, password) {
  signInWithEmailAndPassword(auth, email, password)
    .then(() => alert("Login Success 🚀"))
    .catch(err => alert(err.message));
}