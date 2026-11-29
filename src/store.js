import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { initializeApp } from "firebase/app";
import { getAuth, initializeAuth, getReactNativePersistence } from "firebase/auth";
import {
  collection, doc, getDoc, getFirestore, onSnapshot, query, runTransaction,
  serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from "firebase/firestore";

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
};

export const configured = Boolean(config.apiKey && config.projectId && config.appId);
const app = configured ? initializeApp(config) : null;
export const auth = app && (Platform.OS === "web" ? getAuth(app) :
  initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }));
const db = app && getFirestore(app);

const ref = (...parts) => doc(db, ...parts);
const records = (...parts) => collection(db, ...parts);
const stamp = serverTimestamp;
const withId = (snapshot) => snapshot.exists() ? { ...snapshot.data(), id: snapshot.id } : null;

export function observeDocument(path, change, fail) {
  return onSnapshot(ref(...path), { includeMetadataChanges: true }, (snapshot) => {
    // A cache miss does not establish that the document is absent.
    if (snapshot.exists() || !snapshot.metadata.fromCache) change(withId(snapshot));
  }, fail);
}

export function observeList(path, filters, change, fail) {
  const source = query(records(...path), ...filters.map(([field, value]) => where(field, "==", value)));
  return onSnapshot(source, { includeMetadataChanges: true }, (snapshot) => {
    if (!snapshot.empty || !snapshot.metadata.fromCache) change(snapshot.docs.map(withId));
  }, fail);
}

export async function createProfile(user, { name, birthday }) {
  const profile = ref("users", user.uid);
  const code = doc(records("codes"));
  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(profile)).exists()) return;
    transaction.set(profile, { name, birthday, photoURL: "", code: code.id, updatedAt: stamp() });
    transaction.set(code, { uid: user.uid, name });
    transaction.set(ref("links", user.uid), { coupleId: null });
  });
}

export function updateProfile(profile, fields) {
  const batch = writeBatch(db);
  batch.update(ref("users", profile.id), { ...fields, updatedAt: stamp() });
  batch.update(ref("codes", profile.code), { name: fields.name });
  return batch.commit();
}

export async function sendInvitation(user, input) {
  const code = input.trim();
  if (!/^[A-Za-z0-9]{20}$/.test(code)) throw new Error("Introduce el código completo que te compartieron.");
  const recipient = (await getDoc(ref("codes", code))).data();
  const target = recipient?.uid;
  if (!target) throw new Error("Este código no existe. Comprueba que lo copiaste correctamente.");
  if (target === user.uid) throw new Error("Comparte tu código con otra persona o introduce el suyo.");

  const id = [user.uid, target].sort().join("~");
  const invitation = ref("invitations", id);
  await runTransaction(db, async (transaction) => {
    const [previous, from, to, senderCode, recipientCode] = await Promise.all([
      transaction.get(invitation),
      transaction.get(ref("links", user.uid)),
      transaction.get(ref("links", target)),
      transaction.get(ref("codes", user.code)),
      transaction.get(ref("codes", code)),
    ]);
    if (!from.exists() || !to.exists() || from.data().coupleId || to.data().coupleId) {
      throw new Error("Las dos personas deben estar disponibles para formar pareja.");
    }
    if (previous.data()?.status === "pending") {
      throw new Error("Ya hay una invitación pendiente entre ustedes.");
    }
    transaction.set(invitation, {
      from: user.uid, to: target, fromCode: user.code, toCode: code,
      fromName: senderCode.data().name, toName: recipientCode.data().name,
      status: "pending", updatedAt: stamp(),
    });
  });
}

export function resolveInvitation(id, status, uid) {
  const invitation = ref("invitations", id);
  const couple = doc(records("couples"));
  return runTransaction(db, async (transaction) => {
    const data = (await transaction.get(invitation)).data();
    if (data?.status !== "pending" || (status === "cancelled" ? data.from : data.to) !== uid) {
      throw new Error("Esta invitación ya no está disponible.");
    }
    const changes = { status, updatedAt: stamp() };
    if (status === "accepted") {
      const members = [data.from, data.to];
      const links = members.map((member) => ref("links", member));
      const states = await Promise.all(links.map((link) => transaction.get(link)));
      if (states.some((state) => !state.exists() || state.data().coupleId)) {
        throw new Error("Una de las personas ya tiene pareja. Puedes rechazar esta invitación.");
      }
      transaction.set(couple, {
        members, invitationId: id, nickname: "", anniversary: "", nicknames: {},
        updatedAt: stamp(),
      });
      links.forEach((link) => transaction.update(link, { coupleId: couple.id }));
      changes.coupleId = couple.id;
    }
    transaction.update(invitation, changes);
  });
}

export function updateCouple(id, { nickname, anniversary, nicknames }) {
  return updateDoc(ref("couples", id), { nickname, anniversary, nicknames, updatedAt: stamp() });
}

export function savePlan(coupleId, uid, values, id) {
  if (!id) {
    return setDoc(doc(records("plans")), {
      ...values, coupleId, createdBy: uid, status: "pending", completedAt: null,
      updatedAt: stamp(),
    });
  }
  return changePendingPlan(id, values);
}

export function finishPlan(id, status) {
  return changePendingPlan(id, {
    status, completedAt: status === "completed" ? stamp() : null,
  });
}

function changePendingPlan(id, changes) {
  const plan = ref("plans", id);
  return runTransaction(db, async (transaction) => {
    if ((await transaction.get(plan)).data()?.status !== "pending") {
      throw new Error("La cita ya cambió de estado.");
    }
    transaction.update(plan, { ...changes, updatedAt: stamp() });
  });
}

export function saveReview(planId, uid, { comment, rating, media }) {
  return setDoc(ref("plans", planId, "reviews", uid), {
    comment, rating, media, updatedAt: stamp(),
  });
}
