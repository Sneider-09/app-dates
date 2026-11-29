import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import IconAlertCircle from "@tabler/icons-react-native/IconAlertCircle";
import IconAlertTriangle from "@tabler/icons-react-native/IconAlertTriangle";
import IconCalendar from "@tabler/icons-react-native/IconCalendar";
import IconCheck from "@tabler/icons-react-native/IconCheck";
import IconClock from "@tabler/icons-react-native/IconClock";
import IconHexagon from "@tabler/icons-react-native/IconHexagon";
import IconInfoCircle from "@tabler/icons-react-native/IconInfoCircle";
import IconX from "@tabler/icons-react-native/IconX";
import { dayKey, parseDay, timeKey } from "./format";

export const colors = {
  background: "#fbf7f1", white: "#fffdf9", ink: "#2b1734", muted: "#6b5874",
  purple: "#4c007d", lavender: "#efe2f5", border: "#e7d8e8", gold: "#f6c65d",
  goldDark: "#69430a", danger: "#9e2841", success: "#176450", info: "#315685",
};

export const enter = FadeIn.duration(180).reduceMotion(ReduceMotion.System);
const exit = FadeOut.duration(140).reduceMotion(ReduceMotion.System);

export function Button({ children, onPress, icon: Icon, variant = "primary", disabled, busy, style }) {
  const foreground = variant === "primary" ? colors.white : variant === "honey" ? colors.ink :
    variant === "danger" ? colors.danger : colors.purple;
  const background = {
    primary: colors.purple, honey: colors.gold, soft: colors.lavender, ghost: "transparent", danger: "#fae6e8",
  }[variant];
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
    disabled={disabled || busy} onPress={onPress}
    style={({ pressed }) => [styles.button, { backgroundColor: background, opacity: pressed || disabled ? 0.67 : 1 }, style]}>
    {busy ? <ActivityIndicator color={foreground} /> : Icon && <Icon size={20} strokeWidth={1.8} color={foreground} />}
    <Text style={[styles.buttonText, { color: foreground }]}>{children}</Text>
  </Pressable>;
}

export function Field({ label, error, multiline, ...props }) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} multiline={multiline}
      style={[styles.input, multiline && styles.multiline, error && { borderColor: colors.danger }]} {...props} />
    {!!error && <ErrorText>{error}</ErrorText>}
  </View>;
}

export function DateField({ label, value, onChange, mode = "date", error, max, disabled }) {
  const [open, setOpen] = useState(false);
  const Clock = mode === "date" ? IconCalendar : IconClock;
  const initial = parseDay(value) || new Date();
  if (mode === "time" && /^\d{2}:\d{2}$/.test(value)) {
    const [hours, minutes] = value.split(":").map(Number);
    initial.setHours(hours, minutes);
  }
  if (Platform.OS === "web") {
    return <Field label={label} value={value} onChangeText={onChange} editable={!disabled}
      placeholder={mode === "date" ? "AAAA-MM-DD" : "HH:MM (24 h)"} error={error}
      maxLength={mode === "date" ? 10 : 5} />;
  }

  const useDate = (date) => onChange(mode === "date" ? dayKey(date) : timeKey(date));
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <Pressable style={[styles.input, styles.dateButton]} accessibilityRole="button" accessibilityLabel={label}
      disabled={disabled} onPress={() => setOpen(!open)}>
      <Clock size={19} color={colors.purple} />
      <Text style={styles.body}>{value || (mode === "date" ? "Elegir fecha" : "Elegir hora")}</Text>
    </Pressable>
    {!!error && <ErrorText>{error}</ErrorText>}
    {open && <>
      <DateTimePicker value={initial} mode={mode} maximumDate={max} is24Hour
        onValueChange={(_, date) => {
          if (Platform.OS === "android") setOpen(false);
          if (date) useDate(date);
        }} onDismiss={() => setOpen(false)} />
      {Platform.OS === "ios" && <Button variant="soft" onPress={() => {
        if (!value) useDate(initial);
        setOpen(false);
      }}>Listo</Button>}
    </>}
  </View>;
}

export function ErrorText({ children }) {
  return <Text accessibilityRole="alert" style={styles.error}>{children}</Text>;
}

export function LoadState({ loading, error, waiting, onRetry }) {
  return <View style={styles.empty}>
    {error ? <ErrorText>{error}</ErrorText> :
      <Text accessibilityLiveRegion="polite" style={styles.body}>{waiting || loading}</Text>}
    {(error || waiting) && <Button variant="soft" onPress={onRetry}>Reintentar</Button>}
  </View>;
}

export function Hexes() {
  return <View pointerEvents="none" accessible={false} style={styles.hexes}>
    <IconHexagon size={122} color="#ffffff22" strokeWidth={0.7} />
    <IconHexagon size={87} color="#f6c65870" strokeWidth={0.8} style={{ marginTop: -32, marginLeft: 69 }} />
    <IconHexagon size={53} color="#ffffff3d" strokeWidth={0.8} style={{ marginTop: -13, marginLeft: 45 }} />
  </View>;
}

export function Sheet({ title, subtitle, onClose, busy, children }) {
  return <Modal visible transparent onRequestClose={() => !busy && onClose()} statusBarTranslucent>
    <SafeAreaView style={styles.overlay}>
      <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Animated.View entering={enter} style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.sheetHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetTitle}>{title}</Text>
              {!!subtitle && <Text style={styles.body}>{subtitle}</Text>}
            </View>
            <IconButton icon={IconX} label="Cerrar" onPress={onClose} disabled={busy} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetContent}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}

export function IconButton({ icon: Icon, label, onPress, disabled }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled}
    style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.65 }]}>
    <Icon size={21} color={colors.purple} />
  </Pressable>;
}

export function Toast({ item, dismiss, bottom = 0 }) {
  if (!item) return null;
  const [Icon, tint] = {
    success: [IconCheck, colors.success], error: [IconAlertCircle, colors.danger],
    info: [IconInfoCircle, colors.info], warning: [IconAlertTriangle, colors.goldDark],
  }[item.kind];
  return <Animated.View key={item.id} entering={enter} exiting={exit}
    style={[styles.toast, { bottom: bottom + 14, borderLeftColor: tint }]}>
    <Icon size={23} color={tint} />
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.body, { flex: 1, fontWeight: "700" }]}>{item.message}</Text>
    <IconButton icon={IconX} label="Cerrar aviso" onPress={dismiss} />
  </Animated.View>;
}

export function Empty({ icon: Icon, title, description, action }) {
  return <View style={styles.empty}>
    <View style={styles.emptyIcon}><Icon size={27} color={colors.purple} strokeWidth={1.6} /></View>
    <Text style={[styles.section, { textAlign: "center" }]}>{title}</Text>
    <Text style={[styles.body, { textAlign: "center" }]}>{description}</Text>
    {action}
  </View>;
}

export const styles = StyleSheet.create({
  button: { minHeight: 48, paddingVertical: 11, paddingHorizontal: 15, borderRadius: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  buttonText: { fontSize: 15, fontWeight: "800" },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: "700", color: colors.ink },
  input: { minHeight: 49, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.white, color: colors.ink, paddingHorizontal: 13, paddingVertical: 10, fontSize: 16 },
  multiline: { minHeight: 100, textAlignVertical: "top" },
  dateButton: { flexDirection: "row", alignItems: "center", gap: 9 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  section: { color: colors.ink, fontSize: 20, fontWeight: "800" },
  hexes: { position: "absolute", top: -19, right: -16 },
  overlay: { flex: 1, backgroundColor: "#20102a92" },
  keyboard: { flex: 1, justifyContent: "center", padding: 16 },
  sheet: { width: "100%", maxWidth: 540, maxHeight: "94%", alignSelf: "center", backgroundColor: colors.background, borderRadius: 24, overflow: "hidden" },
  sheetHeader: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border, flexDirection: "row", gap: 8, alignItems: "flex-start" },
  sheetTitle: { color: colors.purple, fontSize: 24, fontWeight: "900" },
  sheetContent: { padding: 20, gap: 15 },
  iconButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.lavender, alignItems: "center", justifyContent: "center" },
  toast: { position: "absolute", alignSelf: "center", zIndex: 10, width: "92%", maxWidth: 480, borderLeftWidth: 5, borderRadius: 14, backgroundColor: colors.white, padding: 9, gap: 8, flexDirection: "row", alignItems: "center", elevation: 6, shadowColor: colors.ink, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  empty: { alignItems: "center", gap: 9, backgroundColor: colors.white, padding: 24, borderRadius: 20, borderColor: colors.border, borderWidth: 1 },
  emptyIcon: { width: 53, height: 53, borderRadius: 18, backgroundColor: colors.lavender, alignItems: "center", justifyContent: "center" },
});
