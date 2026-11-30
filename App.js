import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, observeDocument, observeList, savePlan, updateCouple, updateProfile } from "./src/store";
import { Brand, Onboarding, Welcome } from "./src/Welcome";
import { Agenda, AgendaLoadState, Avatar, Couple, Home, PlanDetails, Profile, tabs, useLive } from "./src/screens";
import { CoupleEditor, PlanEditor, ProfileFields } from "./src/forms";
import { Button, DialogOpener, ErrorText, LoadState, Sheet, Toast } from "./src/ui";
import { border, colors, fontSize, radius, size, space, weight } from "./src/design";

export default function App() {
  const session = useLive((next) => onAuthStateChanged(auth, next), auth ? "session" : null);
  const user = session.data;
  const [toast, setToast] = useState(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const opener = useRef(null);
  const timer = useRef(null);
  const count = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);
  const notify = useCallback((kind, message) => {
    clearTimeout(timer.current);
    setToast({ kind, message, id: ++count.current });
    timer.current = setTimeout(() => setToast(null), kind === "error" ? 5400 : 3900);
  }, []);

  return <SafeAreaProvider>
    <DialogOpener.Provider value={opener}>
      <SafeAreaView style={styles.page}>
        <StatusBar style="dark" />
        {auth && !session.ready ? <Loading delayed={session.delayed} onRetry={session.retry}
          waiting="Todavía estamos comprobando tu sesión. Seguimos esperando una respuesta." /> : user ?
          <Account key={user.uid} user={user} notify={notify} setFooterHeight={setFooterHeight} /> : <Welcome notify={notify} />}
        <Toast item={toast} dismiss={dismiss} bottom={user ? footerHeight : 0} />
      </SafeAreaView>
    </DialogOpener.Provider>
  </SafeAreaProvider>;
}

function Loading({ delayed, waiting, onRetry }) {
  return <View style={styles.center}>
    <Brand />
    {delayed ? <LoadState waiting={waiting} onRetry={onRetry} /> :
      <ActivityIndicator color={colors.brand} size="large" />}
  </View>;
}

function Account({ user, notify, setFooterHeight }) {
  const profile = useLive((next, fail) => observeDocument(["users", user.uid], next, fail), user.uid);
  if (profile.error) {
    return <View style={styles.center}>
      <ErrorText>No se pudo abrir tu perfil. Revisa tu conexión y la configuración de Firestore.</ErrorText>
      <Button onPress={profile.retry}>Reintentar</Button>
      <Button variant="ghost" onPress={() => signOut(auth).catch(() => notify("error", "No se pudo cerrar sesión."))}>Cerrar sesión</Button>
    </View>;
  }
  if (!profile.data) return profile.ready
    ? <Onboarding user={user} notify={notify} /> : <Loading delayed={profile.delayed} onRetry={profile.retry}
      waiting="Todavía no podemos confirmar tu perfil. Seguimos esperando una respuesta." />;
  return <Dashboard user={user} profile={profile.data} notify={notify} setFooterHeight={setFooterHeight} />;
}

function Dashboard({ user, profile, notify, setFooterHeight }) {
  const [tab, setTab] = useState("home");
  const [planId, setPlanId] = useState(null);
  const [editor, setEditor] = useState(null);
  useEffect(() => () => setFooterHeight(0), [setFooterHeight]);
  const uid = user.uid;
  const link = useLive((next, fail) => observeDocument(["links", uid], next, fail), uid);
  const coupleId = link.data?.coupleId;
  const relation = useLive((next, fail) => observeDocument(["couples", coupleId], next, fail), coupleId);
  const couple = relation.data;
  const partnerId = couple?.members.find((member) => member !== uid);
  const partner = useLive((next, fail) => observeDocument(["users", partnerId], next, fail), partnerId);
  const members = partnerId ? [profile, partner.data || { id: partnerId, name: "Mi pareja" }] : [profile];
  const agenda = useLive((next, fail) => observeList(["plans"], [["coupleId", coupleId]], next, fail), coupleId);
  const selectedPlan = agenda.data?.find((plan) => plan.id === planId);
  const incoming = useLive((next, fail) => observeList(["invitations"], [["to", uid]], next, fail), uid + ":to");
  const outgoing = useLive((next, fail) => observeList(["invitations"], [["from", uid]], next, fail), uid + ":from");
  const relationshipState = !link.ready ? {
    loading: "Comprobando el vínculo de pareja…",
    waiting: link.delayed && "Todavía no podemos confirmar el vínculo de pareja. Seguimos esperando una respuesta.",
    error: link.error && "No se pudo comprobar el vínculo de pareja.",
    onRetry: link.retry,
  } : coupleId && !couple ? {
    loading: "Cargando su panal…",
    waiting: relation.delayed && "Todavía no podemos confirmar su panal. Seguimos esperando una respuesta.",
    error: (relation.error || relation.ready) && "No se pudo cargar su panal.",
    onRetry: relation.retry,
  } : null;
  const partnerState = partnerId && !partner.ready ? {
    loading: "Cargando el perfil de tu pareja…",
    waiting: partner.delayed && "Todavía no podemos confirmar el perfil de tu pareja. Seguimos esperando una respuesta.",
    error: partner.error && "No se pudo cargar el perfil de tu pareja.",
    onRetry: partner.retry,
  } : null;

  useEffect(() => {
    if (!planId || Platform.OS === "web") return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      setPlanId(null);
      return true;
    });
    return () => listener.remove();
  }, [planId]);

  const go = (next) => {
    setPlanId(null);
    setTab(next);
  };
  const close = () => setEditor(null);
  const create = () => setEditor("newPlan");
  const openPlan = (id) => {
    setTab("plans");
    setPlanId(id);
  };
  const planProps = { agenda, couple, relationshipState, onPlan: openPlan, onCreate: create };
  const activeTab = tab === "home" ? <Home {...planProps} profile={profile} onTab={go} /> :
    tab === "couple" ? <Couple profile={profile} couple={couple} members={members} notify={notify}
      relationshipState={relationshipState} partnerState={partnerState}
      onEdit={() => setEditor("couple")} invitations={{ incoming, outgoing }} /> :
    tab === "profile" ? <Profile profile={profile} user={user} onEdit={() => setEditor("profile")} notify={notify} /> :
    <Agenda {...planProps} onCouple={() => go("couple")} />;

  return <>
    <View style={styles.header}>
      <View style={[styles.bar, styles.headerBar]}>
        <Brand />
        <Pressable accessibilityRole="button" accessibilityLabel="Mi perfil" onPress={() => go("profile")} style={styles.profileButton}>
          <Avatar profile={profile} />
        </Pressable>
      </View>
    </View>
    <ScrollView key={planId || tab} automaticallyAdjustKeyboardInsets keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {planId && couple && !relationshipState ? selectedPlan ?
        <PlanDetails plan={selectedPlan} profile={profile} couple={couple} members={members} partnerState={partnerState}
          onBack={() => setPlanId(null)} onEdit={() => setEditor("editPlan")} notify={notify} /> :
        <>
          <Button variant="ghost" onPress={() => setPlanId(null)}>Volver a la agenda</Button>
          {agenda.ready ? <ErrorText>Esta cita ya no está disponible.</ErrorText> : <AgendaLoadState agenda={agenda} />}
        </> : activeTab}
    </ScrollView>
    <View style={styles.footer} onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}>
      <View style={styles.bar} accessibilityRole="tablist">
        {tabs.map(([key, label, Icon]) => <Pressable key={key} accessibilityRole="tab"
          accessibilityState={{ selected: tab === key }} onPress={() => go(key)} style={styles.navButton}>
          <View style={[styles.navIcon, tab === key && styles.navActive]}><Icon size={22} strokeWidth={1.7} color={colors.brand} /></View>
          <Text style={[styles.navText, tab === key && styles.navTextActive]}>{label}</Text>
        </Pressable>)}
      </View>
    </View>
    {editor === "profile" && <ProfileEditor profile={profile} close={close} notify={notify} />}
    {editor === "couple" && couple && <CoupleEditor couple={couple} members={members} onClose={close}
      onSave={async (values) => {
        await updateCouple(couple.id, values);
        close();
        notify("success", "Relación actualizada.");
      }} />}
    {(editor === "newPlan" || (editor === "editPlan" && selectedPlan)) && couple && <PlanEditor
      plan={editor === "editPlan" ? selectedPlan : undefined} onClose={close}
      onSave={async (values) => {
        await savePlan(couple.id, uid, values, editor === "editPlan" ? planId : undefined);
        close();
        if (editor === "newPlan") go("plans");
        notify("success", "Cita guardada.");
      }} />}
  </>;
}

function ProfileEditor({ profile, close, notify }) {
  const [busy, setBusy] = useState(false);
  return <Sheet title="Editar perfil" onClose={close} busy={busy}>
    <ProfileFields initial={profile} onCancel={close} onBusyChange={setBusy} onSave={async (values) => {
      await updateProfile(profile, values);
      close();
      notify("success", "Perfil actualizado.");
    }} />
  </Sheet>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: space[24], gap: space[15] },
  header: { borderBottomWidth: border.thin, borderBottomColor: colors.divider, backgroundColor: colors.surface },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: size.contentWidth, alignSelf: "center", paddingHorizontal: space[16], minHeight: 65, paddingVertical: space[6] },
  headerBar: { gap: space[8] },
  profileButton: { minWidth: size.touch, minHeight: size.touch, alignItems: "center", justifyContent: "center" },
  content: { maxWidth: size.contentWidth, alignSelf: "center", width: "100%", padding: 19, paddingBottom: space[32], gap: space[16] },
  footer: { backgroundColor: colors.surface, borderTopColor: colors.divider, borderTopWidth: border.thin },
  navButton: { flex: 1, alignItems: "center", justifyContent: "center", gap: space[4], minHeight: size.buttonHeight, minWidth: size.touch },
  navIcon: { paddingHorizontal: space[13] - border.thin, paddingVertical: space[4] - border.thin,
    borderWidth: border.thin, borderColor: "transparent", borderRadius: radius.control },
  navActive: { backgroundColor: colors.brandSubtle, borderColor: colors.brand },
  navText: { color: colors.textMuted, fontSize: fontSize.caption, fontWeight: weight.semibold, textAlign: "center", maxWidth: "100%" },
  navTextActive: { color: colors.brand, fontWeight: weight.heavy },
});
