import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import IconArrowRight from "@tabler/icons-react-native/IconArrowRight";
import IconCalendarHeart from "@tabler/icons-react-native/IconCalendarHeart";
import IconHeart from "@tabler/icons-react-native/IconHeart";
import IconHexagon from "@tabler/icons-react-native/IconHexagon";
import IconLock from "@tabler/icons-react-native/IconLock";
import IconSparkles from "@tabler/icons-react-native/IconSparkles";
import { auth, configured, createProfile } from "./store";
import { ProfileFields, useSubmission } from "./forms";
import { Button, ErrorText, Field, Hexes, Sheet, announceValidation, styles as ui } from "./ui";
import { border, colors, displayFont, fontSize, radius, size, space, weight } from "./design";

function Bee({ style, small }) {
  return <View accessible={false} style={[styles.bee, small && { width: 120, height: 97 }, style]}>
    <View style={[styles.wing, styles.leftWing]} />
    <View style={[styles.wing, styles.rightWing]} />
    <View style={styles.feeler} />
    <View style={styles.beeBody}>
      <View style={styles.stripe} />
      <View style={[styles.stripe, { left: "44%" }]} />
      <View style={styles.eye} />
    </View>
  </View>;
}

export function Brand({ light = false }) {
  return <View style={styles.brand}>
    <View style={[styles.brandIcon, light && { backgroundColor: colors.accent }]}>
      <IconHexagon size={27} color={light ? colors.brand : colors.surface} strokeWidth={1.6} />
      <IconHeart size={13} color={light ? colors.brand : colors.accent} style={StyleSheet.absoluteFillObject} />
    </View>
    <Text style={[styles.brandName, light && { color: colors.surface }]}>Panal<Text style={{ color: light ? colors.accent : colors.brand }}>.</Text></Text>
  </View>;
}

export function Welcome({ notify }) {
  const [mode, setMode] = useState(null);
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= size.contentWidth && width / fontScale >= 560;


  return <>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
      <View style={styles.top}>
        <Brand />
        <Button opensDialog variant="soft" icon={IconLock} onPress={() => setMode("login")}>Iniciar sesión</Button>
      </View>
      <View style={[styles.layout, wide && styles.wide]}>
        <View style={[styles.art, wide && { flex: 1.1, minHeight: 474 }]}>
          <Hexes />
          <View style={styles.orbit} />
          <View style={styles.orbitInner} />
          <View style={styles.artTop}><IconSparkles color={colors.accent} size={20} /><Text style={styles.lilac}>SU ESPACIO EN PAREJA</Text></View>
          <View pointerEvents="none" style={styles.bees} accessible={false}>
            <IconHeart size={39} strokeWidth={1.4} color={colors.accent} style={styles.flyingHeart} />
            <Bee style={{ left: "6%", top: "28%", transform: [{ rotate: "-21deg" }] }} />
            <Bee small style={{ right: "5%", top: "40%", transform: [{ rotate: "21deg" }, { scaleX: -1 }] }} />
          </View>
          <View style={styles.artBottom}><IconCalendarHeart size={20} color={colors.accent} /><Text style={styles.artCaption}>Citas, fotos y recuerdos compartidos</Text></View>
        </View>
        <View style={[styles.intro, wide && { flex: 1, padding: 28 }]}>
          <Text accessibilityRole="header" style={[styles.headline, wide && { fontSize: 62, lineHeight: 66 }]}>Su historia, en un solo panal.</Text>
          <Text style={styles.description}>Conéctate con tu pareja, hagan planes y guarden lo que más les gustó de cada cita.</Text>
          <Button opensDialog variant="honey" icon={IconArrowRight} onPress={() => setMode("register")}>Crear mi cuenta</Button>
          <Button opensDialog variant="ghost" onPress={() => setMode("login")}>Ya tengo cuenta</Button>
          {!configured && <Text style={ui.body}>Conecta Firebase para habilitar el registro y el inicio de sesión.</Text>}
        </View>
      </View>
    </ScrollView>
    {mode && <AuthSheet key={mode} mode={mode} onClose={() => setMode(null)} notify={notify} />}
  </>;
}

function AuthSheet({ mode, onClose, notify }) {
  const register = mode === "register";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checked, setChecked] = useState(false);
  const { busy, failure, run } = useSubmission();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const validPass = register ? password.length >= 6 : password.length > 0;
  const emailError = !validEmail && "Escribe un correo válido.";
  const passwordError = !validPass && (register ? "Usa al menos 6 caracteres." : "Escribe tu contraseña.");
  const submit = () => {
    setChecked(true);
    announceValidation(emailError || (passwordError && "Contraseña. " + passwordError));
    if (!validEmail || !validPass) return;
    if (!configured) {
      notify("info", "Configura Firebase en el archivo .env para conectar las cuentas.");
      return;
    }
    run(async () => {
      const sign = register ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
      await sign(auth, email.trim().toLowerCase(), password);
      onClose();
      notify("success", register ? "Cuenta creada." : "Sesión iniciada.");
    });
  };

  return <Sheet title={register ? "Crear mi cuenta" : "Volver a mi panal"} onClose={onClose} busy={busy}>
    <Field label="Correo electrónico" value={email} onChangeText={setEmail} editable={!busy}
      keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
      placeholder="tu@correo.com" error={checked && emailError} />
    <Field label="Contraseña" value={password} onChangeText={setPassword} editable={!busy}
      secureTextEntry autoComplete={register ? "new-password" : "current-password"} onSubmitEditing={submit}
      error={checked && passwordError} />
    {!configured && <ErrorText>Firebase aún no está configurado. Consulta el README del proyecto.</ErrorText>}
    {!!failure && <ErrorText announce>{failure}</ErrorText>}
    <Button icon={IconArrowRight} disabled={!configured} onPress={submit} busy={busy}>{register ? "Registrarme" : "Iniciar sesión"}</Button>
  </Sheet>;
}

export function Onboarding({ user, notify }) {
  return <ScrollView automaticallyAdjustKeyboardInsets keyboardDismissMode="on-drag"
    keyboardShouldPersistTaps="handled" contentContainerStyle={styles.onboarding}>
    <Brand />
    <Text style={styles.headline}>Cuéntanos sobre ti</Text>
    <Text style={ui.body}>Tu nombre aparecerá en el panal cuando conectes con tu pareja.</Text>
    <ProfileFields onboarding onSave={async (fields) => {
      await createProfile(user, fields);
      notify("success", "Perfil guardado.");
    }} onCancel={() => signOut(auth).catch(() => notify("error", "No se pudo cerrar la sesión."))} />
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { maxWidth: 1100, width: "100%", alignSelf: "center", padding: space[20], gap: 22, flexGrow: 1, justifyContent: "center" },
  top: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: space[10] },
  brand: { flexDirection: "row", alignItems: "center", gap: space[9], flexShrink: 1 },
  brandIcon: { width: 41, height: 41, backgroundColor: colors.brand, borderRadius: radius.button, justifyContent: "center", alignItems: "center" },
  brandName: { color: colors.text, fontFamily: displayFont, fontSize: 30, fontWeight: weight.bold, flexShrink: 1 },
  layout: { gap: space[20] },
  wide: { flexDirection: "row", alignItems: "center", gap: space[32] },
  art: { overflow: "hidden", backgroundColor: colors.brand, minHeight: 235, borderRadius: 28, padding: 18, justifyContent: "space-between" },
  artTop: { flexDirection: "row", gap: space[8], alignItems: "center" },
  lilac: { color: "#f3e3ff", fontSize: fontSize.eyebrow, fontWeight: weight.heavy, letterSpacing: 2, flexShrink: 1 },
  artBottom: { flexDirection: "row", alignItems: "center", gap: space[9], alignSelf: "flex-start", backgroundColor: "#ffffff15", padding: space[9], borderRadius: radius.control },
  artCaption: { color: colors.surface, fontSize: fontSize.caption, fontWeight: weight.bold, flexShrink: 1 },
  orbit: { position: "absolute", top: "-42%", right: "-7%", width: "100%", aspectRatio: 1, borderRadius: 600, borderWidth: border.thin, borderColor: "#ffffff26" },
  orbitInner: { position: "absolute", top: "-27%", right: "1%", width: "80%", aspectRatio: 1, borderRadius: 600, borderWidth: border.thin, borderColor: "#ffffff26" },
  intro: { gap: space[13] },
  headline: { fontSize: 43, lineHeight: 46, fontFamily: displayFont, color: colors.brand, fontWeight: weight.bold, letterSpacing: -1.4 },
  description: { fontSize: fontSize.input, lineHeight: 24, color: colors.textMuted, marginBottom: space[4] },
  bees: { position: "absolute", top: 37, bottom: 45, left: 17, right: 17, maxWidth: 435 },
  flyingHeart: { position: "absolute", top: "12%", left: "51%" },
  bee: { position: "absolute", width: 144, height: 124 },
  beeBody: { position: "absolute", height: "46%", width: "76%", top: "39%", left: "10%", backgroundColor: colors.accent, borderRadius: 90, overflow: "hidden" },
  stripe: { position: "absolute", left: "21%", width: "14%", height: "120%", transform: [{ rotate: "14deg" }], backgroundColor: "#32113e" },
  eye: { position: "absolute", right: "12%", top: "34%", width: 6, height: 6, borderRadius: 5, backgroundColor: "#32113e" },
  wing: { position: "absolute", borderWidth: border.thin, borderColor: "#f4ddfc", backgroundColor: "#e5c9f7", borderRadius: 90, width: "37%", height: "37%" },
  leftWing: { left: "22%", top: "13%", transform: [{ rotate: "32deg" }] },
  rightWing: { left: "43%", top: "3%", transform: [{ rotate: "-36deg" }] },
  feeler: { position: "absolute", top: "32%", right: "15%", width: "17%", height: "13%", transform: [{ rotate: "-23deg" }], borderTopWidth: border.thin, borderColor: colors.accent, borderRadius: 10 },
  onboarding: { alignSelf: "center", width: "100%", maxWidth: 510, padding: 25, gap: space[16], flexGrow: 1, justifyContent: "center" },
});
