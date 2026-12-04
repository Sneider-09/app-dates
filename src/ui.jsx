import React, { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AccessibilityInfo, ActivityIndicator, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import Animated, { cancelAnimation, cubicBezier, Easing, FadeInDown, FadeOutDown, useAnimatedStyle,
  useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import IconAlertCircle from "@tabler/icons-react-native/IconAlertCircle";
import IconAlertTriangle from "@tabler/icons-react-native/IconAlertTriangle";
import IconCalendar from "@tabler/icons-react-native/IconCalendar";
import IconCheck from "@tabler/icons-react-native/IconCheck";
import IconClock from "@tabler/icons-react-native/IconClock";
import IconHexagon from "@tabler/icons-react-native/IconHexagon";
import IconInfoCircle from "@tabler/icons-react-native/IconInfoCircle";
import IconX from "@tabler/icons-react-native/IconX";
import { border, cardSurface, colors, elevation, fontSize, lineHeight, motion, radius, size, space, type, weight } from "./design";
import { dayKey, formatDay, parseDay, timeKey } from "./format";

const easeOut = Easing.bezier(...motion.easing.out);
const toastEnter = FadeInDown.duration(motion.duration.toastIn).easing(easeOut).reduceMotion(motion.reduceMotion)
  .withInitialValues({ opacity: 0, transform: [{ translateY: motion.distance.toast }] });
const toastExit = FadeOutDown.duration(motion.duration.toastOut).easing(easeOut).reduceMotion(motion.reduceMotion)
  .withTargetValues({ opacity: 0, transform: [{ translateY: motion.distance.toast }] });
const transitionTimingFunction = cubicBezier(...motion.easing.out);
const pressTransition = {
  transitionProperty: "transform",
  transitionTimingFunction,
};
const MotionPreference = createContext(false);
export const DialogOpener = createContext(null);

export function MotionProvider({ children }) {
  const initial = useReducedMotion();
  const [reduced, setReduced] = useState(initial);
  useEffect(() => {
    let active = true;
    let changed = false;
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", (enabled) => {
      changed = true;
      setReduced(enabled);
    });
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active && !changed) setReduced(enabled);
    }).catch(() => {});
    return () => {
      active = false;
      listener?.remove();
    };
  }, []);
  return <MotionPreference.Provider value={reduced}>{children}</MotionPreference.Provider>;
}

export function useMotionReduced() {
  return useContext(MotionPreference);
}

export function PressSurface({ pressed, scale, style, children }) {
  const reduced = useMotionReduced();
  return <Animated.View style={[style, { transform: [{ scale: pressed && !reduced ? scale : 1 }] },
    !reduced && [pressTransition, { transitionDuration: pressed ? motion.duration.pressIn : motion.duration.pressOut }]]}>
    {children}
  </Animated.View>;
}

export function SelectionFeedback({ selected }) {
  const reduced = useMotionReduced();
  return <Animated.View pointerEvents="none" accessible={false}
    style={[styles.selectionFeedback, { opacity: selected ? 1 : 0, transform: [{ scale: selected || reduced ? 1 : motion.scale.selection }] },
      !reduced && { transitionProperty: ["opacity", "transform"], transitionDuration: motion.duration.selection, transitionTimingFunction }]} />;
}

function restoreAccessibilityFocus(target, canRestore) {
  // Wait for the native dialog to release accessibility focus.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (target.current && (!canRestore || canRestore())) AccessibilityInfo.sendAccessibilityEvent(target.current, "focus");
  }));
}

export function Button({ children, onPress, icon: Icon, variant = "primary", disabled, busy, style, opensDialog, ref }) {
  const opener = useContext(DialogOpener);
  const target = useRef(null);
  const scales = variant === "primary" || variant === "honey";
  const inactive = !!(disabled || busy);
  const foreground = variant === "primary" ? colors.surface : variant === "honey" ? colors.text :
    variant === "danger" ? colors.danger : colors.brand;
  const background = {
    primary: colors.brand, honey: colors.accent, soft: colors.brandSubtle, ghost: "transparent", danger: colors.dangerSubtle,
  }[variant];
  const content = <>
    {busy ? <ActivityIndicator color={foreground} /> : Icon && <Icon size={20} strokeWidth={1.8} color={foreground} />}
    <Text style={[styles.buttonText, { color: foreground }]}>{children}</Text>
  </>;
  const surface = [styles.button, { backgroundColor: background }];
  return <Pressable ref={opensDialog ? target : ref} accessibilityRole="button" accessibilityState={{ disabled: inactive, busy: !!busy }}
    disabled={disabled || busy} onPress={opensDialog ? (event) => {
      if (opener) opener.current.trigger = target;
      onPress(event);
    } : onPress}
    style={({ pressed }) => [styles.buttonTarget, !scales && surface, { opacity: disabled ? motion.opacity.disabled :
      pressed && !inactive ? motion.opacity.pressed : 1 }, style]}>
    {scales ? ({ pressed }) => <PressSurface pressed={pressed && !inactive} scale={motion.scale.button}
      style={[surface, styles.buttonSurface]}>{content}</PressSurface> : content}
  </Pressable>;
}

export function Field({ label, error, multiline, ...props }) {
  const errorId = useId();
  const web = Platform.OS === "web";
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={!web && error ? label + ". " + error : label}
      accessibilityState={{ disabled: props.editable === false }}
      {...(web && error ? { "aria-describedby": errorId, "aria-invalid": true } : {})}
      placeholderTextColor={colors.textMuted} multiline={multiline}
      style={[styles.input, multiline && styles.multiline, error && { borderColor: colors.danger }]} {...props} />
    {!!error && <ErrorText nativeID={errorId} field>{error}</ErrorText>}
  </View>;
}

export function DateField({ label, value, onChange, mode = "date", error, max, disabled }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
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
  const close = () => {
    setOpen(false);
    restoreAccessibilityFocus(trigger);
  };
  const emptyValue = mode === "date" ? "Elegir fecha" : "Elegir hora";
  const selectedValue = value ? mode === "date" ? formatDay(value) : value : "Sin seleccionar";
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <Pressable ref={trigger} style={({ pressed }) => [styles.input, styles.dateButton, error && { borderColor: colors.danger },
      pressed && !disabled && styles.pressed]}
      accessibilityRole="button" accessibilityLabel={error ? label + ". " + error : label}
      accessibilityValue={{ text: selectedValue }}
      accessibilityState={{ disabled: !!disabled, expanded: open }}
      disabled={disabled} onPress={() => {
        Keyboard.dismiss();
        if (open) close();
        else setOpen(true);
      }}>
      <Clock size={19} color={colors.brand} />
      <Text style={[styles.body, styles.flexText]}>{value || emptyValue}</Text>
    </Pressable>
    {!!error && <ErrorText field>{error}</ErrorText>}
    {open && <>
      <DateTimePicker value={initial} mode={mode} maximumDate={max} is24Hour
        onValueChange={(_, date) => {
          if (date) useDate(date);
          if (Platform.OS === "android") close();
        }} onDismiss={close} />
      {Platform.OS === "ios" && <Button variant="soft" onPress={() => {
        if (!value) useDate(initial);
        close();
      }}>Listo</Button>}
    </>}
  </View>;
}

export function announceValidation(message) {
  if (message && Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(message);
}

export function ErrorText({ children, nativeID, field, announce }) {
  const web = Platform.OS === "web";
  useEffect(() => {
    if (announce && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(children);
  }, [announce, children]);
  return <Text nativeID={nativeID} accessibilityRole={!field || web ? "alert" : undefined}
    accessibilityLiveRegion={announce && Platform.OS === "android" ? "assertive" : undefined}
    style={styles.error}>{children}</Text>;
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
  const reduced = useMotionReduced();
  const progress = useSharedValue(0);
  const entrance = useAnimatedStyle(() => {
    const value = reduced ? 1 : progress.get();
    return { opacity: value, transform: [{ scale: motion.scale.sheet + (1 - motion.scale.sheet) * value }] };
  });
  useLayoutEffect(() => {
    progress.set(reduced ? 1 : withTiming(1, {
      duration: motion.duration.sheetIn, easing: easeOut, reduceMotion: motion.reduceMotion,
    }));
    return () => cancelAnimation(progress);
  }, [progress, reduced]);
  const opener = useContext(DialogOpener);
  const returnTarget = useRef(opener?.current.trigger);
  const titleRef = useRef(null);
  const titleId = useId();
  const close = () => { if (!busy) onClose(); };
  useLayoutEffect(() => {
    if (opener) opener.current.sheet = titleRef;
    const target = returnTarget.current;
    return () => {
      if (target && Platform.OS !== "web") {
        restoreAccessibilityFocus(target, () => opener.current.sheet === titleRef);
      }
    };
  }, [opener]);
  return <Modal visible transparent onRequestClose={close} statusBarTranslucent navigationBarTranslucent
    {...(Platform.OS === "web" ? { "aria-labelledby": titleId } : {})}
    onShow={() => {
      if (!titleRef.current) return;
      if (Platform.OS === "web") titleRef.current.focus();
      else AccessibilityInfo.sendAccessibilityEvent(titleRef.current, "focus");
    }}>
    <SafeAreaView style={styles.overlay}>
      <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Animated.View style={[styles.sheet, entrance]} accessibilityViewIsModal onAccessibilityEscape={close}>
          <ScrollView style={styles.sheetScroll} keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled">
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text ref={titleRef} nativeID={titleId} accessible accessibilityRole="header"
                  tabIndex={Platform.OS === "web" ? -1 : undefined} style={styles.sheetTitle}>{title}</Text>
                {!!subtitle && <Text style={styles.body}>{subtitle}</Text>}
              </View>
              <IconButton icon={IconX} label="Cerrar" onPress={close} disabled={busy} />
            </View>
            <View style={styles.sheetContent}>{children}</View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}

export function IconButton({ icon: Icon, label, onPress, disabled, tone }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled}
    accessibilityState={{ disabled: !!disabled }}
    style={({ pressed }) => [styles.iconButton, pressed && !disabled && styles.pressed]}>
    <View style={[styles.iconSurface, tone === "dark" && styles.iconDark]}>
      <Icon size={21} color={tone === "dark" ? colors.surface : colors.brand} />
    </View>
  </Pressable>;
}

export function Toast({ item, dismiss, bottom = 0 }) {
  const insets = useSafeAreaInsets();
  const reduced = useContext(MotionPreference);
  if (!item) return null;
  const [Icon, tint] = {
    success: [IconCheck, colors.success], error: [IconAlertCircle, colors.danger],
    info: [IconInfoCircle, colors.info], warning: [IconAlertTriangle, colors.accentText],
  }[item.kind];
  return <Animated.View entering={reduced ? undefined : toastEnter} exiting={reduced ? undefined : toastExit}
    style={[styles.toast, { bottom: bottom + insets.bottom + 14, borderLeftColor: tint }]}>
    <Icon size={23} color={tint} />
    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.body, { flex: 1, fontWeight: weight.bold }]}>{item.message}</Text>
    <IconButton icon={IconX} label="Cerrar aviso" onPress={() => dismiss(item.id)} />
  </Animated.View>;
}

export function Empty({ icon: Icon, title, description, action }) {
  return <View style={styles.empty}>
    <View style={styles.emptyIcon}><Icon size={27} color={colors.brand} strokeWidth={1.6} /></View>
    <Text accessibilityRole="header" style={[styles.section, styles.emptyCopy]}>{title}</Text>
    <Text style={[styles.body, styles.emptyCopy]}>{description}</Text>
    {action}
  </View>;
}

export const styles = StyleSheet.create({
  scrollViewport: { flex: 1, minHeight: 0 },
  buttonTarget: { minHeight: size.buttonHeight, minWidth: size.touch, maxWidth: "100%", flexShrink: 1 },
  button: { paddingVertical: space[10], paddingHorizontal: space[15], borderRadius: radius.button, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space[8] },
  buttonSurface: { minHeight: size.buttonHeight, minWidth: 0 },
  pressed: { opacity: motion.opacity.pressed },
  selectionFeedback: { position: "absolute", top: 2, right: 2, bottom: 2, left: 2,
    borderWidth: border.thin, borderColor: colors.onBrandMuted, borderRadius: radius.control - 2 },
  buttonText: { fontSize: fontSize.body, fontWeight: weight.heavy, flexShrink: 1, textAlign: "center" },
  flexText: { flexShrink: 1, minWidth: 0 },
  field: { gap: space[6] },
  label: { fontSize: fontSize.label, fontWeight: weight.bold, color: colors.text },
  input: { minHeight: size.fieldHeight, minWidth: size.touch, borderWidth: border.thin, borderColor: colors.controlBorder, borderRadius: radius.control, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: space[13], paddingVertical: space[10], fontSize: fontSize.input },
  multiline: { minHeight: 100, textAlignVertical: "top" },
  dateButton: { flexDirection: "row", alignItems: "center", gap: space[9] },
  error: { color: colors.danger, fontSize: fontSize.label, lineHeight: lineHeight.compact },
  body: { ...type.body, color: colors.textMuted },
  section: { ...type.section, color: colors.text },
  hexes: { position: "absolute", top: -19, right: -16 },
  overlay: { flex: 1, backgroundColor: colors.scrim },
  keyboard: { flex: 1, minHeight: 0, justifyContent: "center", padding: space[16] },
  sheet: { width: "100%", maxWidth: 540, maxHeight: "94%", flexShrink: 1, minHeight: 0, alignSelf: "center", backgroundColor: colors.canvas, borderRadius: radius.dialog, overflow: "hidden" },
  sheetScroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  sheetHeader: { padding: space[20], borderBottomWidth: border.thin, borderBottomColor: colors.divider, flexDirection: "row", gap: space[8], alignItems: "flex-start" },
  sheetTitle: { ...type.dialogTitle, color: colors.brand },
  sheetContent: { padding: space[20], gap: space[15] },
  iconButton: { width: size.touch, height: size.touch, alignItems: "center", justifyContent: "center" },
  iconSurface: { width: size.iconSurface, height: size.iconSurface, borderRadius: radius.control, backgroundColor: colors.brandSubtle, alignItems: "center", justifyContent: "center" },
  iconDark: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.brand },
  toast: { position: "absolute", alignSelf: "center", zIndex: 10, width: "92%", maxWidth: 480, borderLeftWidth: 5, borderRadius: 14, backgroundColor: colors.surface, padding: space[9], gap: space[8], flexDirection: "row", alignItems: "center", ...elevation.floating },
  empty: { alignItems: "center", gap: space[9], ...cardSurface, padding: space[24] },
  emptyCopy: { maxWidth: "100%", textAlign: "center" },
  emptyIcon: { width: 53, height: 53, borderRadius: 18, backgroundColor: colors.brandSubtle, alignItems: "center", justifyContent: "center" },
});
