// firebase-config.js - احفظه محلياً ولا ترفعه للـ GitHub!
const firebaseConfig = {
   apiKey: "AIzaSyD9vKm8pAEV7RijHNxgd5B9dr1kaUS-NxA",
  authDomain: "alaa-moslem.firebaseapp.com",
  databaseURL: "https://alaa-moslem-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "alaa-moslem",
  storageBucket: "alaa-moslem.firebasestorage.app",
  messagingSenderId: "821066430593",
  appId: "1:821066430593:web:aa854258446e57a1ad3580",
  measurementId: "G-62TP2N0NN1"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();