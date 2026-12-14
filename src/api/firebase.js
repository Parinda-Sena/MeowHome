import { initializeApp } from 'firebase/app';
import {createUserWithEmailAndPassword,getAuth,onAuthStateChanged,signInWithEmailAndPassword,
        signOut,} from 'firebase/auth';
import {addDoc,collection,deleteDoc,doc,getDoc,getDocs,getFirestore,orderBy,query,serverTimestamp,
        setDoc,updateDoc,where,} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyClpvbZIFnGwGRJb2RsN3s51kWxqYcDxGE",
  authDomain: "meow-home-project.firebaseapp.com",
  projectId: "meow-home-project",
  storageBucket: "meow-home-project.firebasestorage.app",
  messagingSenderId: "763291834927",
  appId: "1:763291834927:web:89f149eff8615d250dc4da",
  measurementId: "G-WM8VQE6NR2"
};

//1.AUTH & ROLE (สมัครสมาชิก / ล็อกอิน / เช็กสิทธิ์แอดมิน)

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export async function registerUser(email, password, extraData = {}) {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const user = credential.user;

  const userProfile = {
    uid: user.uid,
    email: user.email,
    role: 'user',
    createdAt: serverTimestamp(),
    ...extraData,
  };

  await setDoc(doc(db, 'users', user.uid), userProfile);
  return userProfile;
}

export async function loginAndGetRole(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const user = credential.user;

  const userSnap = await getDoc(doc(db, 'users', user.uid));
  const role = userSnap.exists() ? userSnap.data().role || 'user' : 'user';

  return {
    user,
    role,
    isAdmin: role === 'admin',
  };
}

export async function logoutUser() {
  await signOut(auth);
}

export function subscribeAuthState(callback) {
  return onAuthStateChanged(auth, callback);
}


// 2. USERS / PROFILE (อ่านและอัปเดตข้อมูลผู้ใช้)

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function updateUserProfile(uid, data) {
  await updateDoc(doc(db, 'users', uid), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

// 3. CATS / POSTS CRUD 

const ITEMS_COLLECTION = 'cats'; // 

export async function getAllItems() {
  const q = query(collection(db, ITEMS_COLLECTION), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getItemById(id) {
  const snap = await getDoc(doc(db, ITEMS_COLLECTION, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function getItemsByField(fieldName, value) {
  const q = query(collection(db, ITEMS_COLLECTION), where(fieldName, '==', value));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createItem(data) {
  const docRef = await addDoc(collection(db, ITEMS_COLLECTION), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateItem(id, data) {
  await updateDoc(doc(db, ITEMS_COLLECTION, id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteItem(id) {
  await deleteDoc(doc(db, ITEMS_COLLECTION, id));
}