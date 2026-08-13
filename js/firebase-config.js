import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, set, update, remove, get } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyByQuQIExoEZ7Mo76wLU0oDGUk4zvL_Swc",
  authDomain: "filimknk-62e62.firebaseapp.com",
  databaseURL: "https://filimknk-62e62-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "filimknk-62e62",
  storageBucket: "filimknk-62e62.firebasestorage.app",
  messagingSenderId: "758673333944",
  appId: "1:758673333944:web:92a9bc576e1e1b5ad35e4d"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export { db, ref, onValue, set, update, remove, get };
