import React, { useContext, useEffect, useId, useRef, useState } from "react";
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import IconCheck from "@tabler/icons-react-native/IconCheck";
import IconChevronLeft from "@tabler/icons-react-native/IconChevronLeft";
import IconChevronRight from "@tabler/icons-react-native/IconChevronRight";
import IconHeart from "@tabler/icons-react-native/IconHeart";
import IconHeartFilled from "@tabler/icons-react-native/IconHeartFilled";
import IconPhotoPlus from "@tabler/icons-react-native/IconPhotoPlus";
import IconPlayerPlay from "@tabler/icons-react-native/IconPlayerPlay";
import IconX from "@tabler/icons-react-native/IconX";
import * as ImagePicker from "expo-image-picker";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { Button, DateField, DialogOpener, ErrorText, Field, IconButton, SelectionFeedback, Sheet, announceValidation,
  styles as ui, useMotionReduced } from "./ui";
import { border, colors, filledSelection, motion, radius, size, space } from "./design";
import { categories, dayKey, messageFor, parseDay, parsePlanDate, timeKey } from "./format";
import { upload } from "./media";

const heartEasing = Easing.bezier(...motion.easing.out);

export function useSubmission() {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const submitting = useRef(false);
  const run = async (action) => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setFailure("");
    try {
      await action();
    } catch (error) {
      const message = messageFor(error);
      setFailure(message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  return { busy, failure, run };
}

const trimmed = (value) => value.trim();

export function ProfileFields({ initial, onSave, onCancel, onBusyChange, onboarding = false }) {
  const [name, setName] = useState(initial?.name || "");
  const [birthday, setBirthday] = useState(initial?.birthday || "");
  const [photo, setPhoto] = useState(initial?.photoURL || "");
  const [checked, setChecked] = useState(false);
  const { busy, failure, run } = useSubmission();
  useEffect(() => onBusyChange?.(busy), [onBusyChange, busy]);
  const nameError = trimmed(name).length < 2 ? "Escribe al menos 2 caracteres." : "";
  const birthdayError = birthday && (!parseDay(birthday) || birthday > dayKey(new Date()))
    ? "Elige una fecha de nacimiento válida." : "";

  const selectPhoto = () => run(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    if (!result.canceled) setPhoto(result.assets[0]);
  });

  const submit = () => {
    setChecked(true);
    announceValidation(nameError ? "Nombre. " + nameError : birthdayError && "Cumpleaños. " + birthdayError);
    if (nameError || birthdayError) return;
    run(async () => {
      const photoURL = typeof photo === "string" ? photo : (await upload(photo)).url;
      if (photoURL !== photo) setPhoto(photoURL);
      await onSave({ name: trimmed(name), birthday, photoURL });
    });
  };

  return <>
    {!onboarding && <View style={styles.row}>
      {!!photo && <Image style={styles.avatar} source={{ uri: typeof photo === "string" ? photo : photo.uri }} />}
      <Button variant="soft" icon={IconPhotoPlus} onPress={selectPhoto} disabled={busy}>Cambiar foto</Button>
    </View>}
    <Field label="Nombre" value={name} maxLength={60} onChangeText={setName} editable={!busy}
      error={checked && nameError} placeholder="Tu nombre" />
    <DateField label="Cumpleaños (opcional)" value={birthday} onChange={setBirthday} disabled={busy}
      max={new Date()} error={checked && birthdayError} />
    {!!birthday && <Button variant="ghost" disabled={busy} onPress={() => setBirthday("")}>Quitar cumpleaños</Button>}
    {!!failure && <ErrorText announce>{failure}</ErrorText>}
    <Button icon={IconCheck} busy={busy} onPress={submit}>{onboarding ? "Guardar y entrar" : "Guardar perfil"}</Button>
    {!!onCancel && <Button variant="ghost" disabled={busy} onPress={onCancel}>Volver</Button>}
  </>;
}

export function CoupleEditor({ couple, members, onSave, onClose }) {
  const [nickname, setNickname] = useState(couple.nickname);
  const [anniversary, setAnniversary] = useState(couple.anniversary);
  const [nicknames, setNicknames] = useState(couple.nicknames);
  const [checked, setChecked] = useState(false);
  const { busy, failure, run } = useSubmission();
  const dateError = anniversary && (!parseDay(anniversary) || anniversary > dayKey(new Date()))
    ? "Elige una fecha válida." : "";

  const submit = () => {
    setChecked(true);
    announceValidation(dateError && "Aniversario. " + dateError);
    if (dateError) return;
    run(() => onSave({ nickname: trimmed(nickname), anniversary,
      nicknames: Object.fromEntries(Object.entries(nicknames).map(([uid, name]) => [uid, trimmed(name)])),
    }));
  };
  return <Sheet title="Editar nuestro panal" onClose={onClose} busy={busy}>
    <Field label="Apodo de la relación" value={nickname} onChangeText={setNickname} maxLength={60}
      editable={!busy} placeholder="Nuestro panal" />
    <DateField label="Aniversario (opcional)" value={anniversary} onChange={setAnniversary}
      disabled={busy} max={new Date()} error={checked && dateError} />
    {!!anniversary && <Button variant="ghost" disabled={busy} onPress={() => setAnniversary("")}>Quitar aniversario</Button>}
    {members.map((member) => <Field key={member.id} label={"Apodo de " + member.name} maxLength={40}
      value={nicknames[member.id] || ""} onChangeText={(value) => setNicknames({ ...nicknames, [member.id]: value })}
      editable={!busy} placeholder="Apodo (opcional)" />)}
    {!!failure && <ErrorText announce>{failure}</ErrorText>}
    <Button icon={IconCheck} onPress={submit} busy={busy}>Guardar cambios</Button>
  </Sheet>;
}

export function PlanEditor({ plan, onSave, onClose }) {
  const previous = plan?.date?.toDate();
  const [title, setTitle] = useState(plan?.title || "");
  const [description, setDescription] = useState(plan?.description || "");
  const [category, setCategory] = useState(plan?.category || categories[0]);
  const [location, setLocation] = useState(plan?.location || "");
  const [day, setDay] = useState(previous ? dayKey(previous) : "");
  const [time, setTime] = useState(previous ? timeKey(previous) : "");
  const [checked, setChecked] = useState(false);
  const { busy, failure, run } = useSubmission();
  const date = parsePlanDate(day, time);
  const titleError = trimmed(title).length < 2 ? "Escribe un nombre para la cita." : "";
  const locationError = trimmed(location).length < 2 ? "Escribe el lugar o la dirección." : "";
  const dayError = !parseDay(day) && "Elige una fecha válida.";
  const timeError = !dayError && !date && "Elige una hora válida.";

  const submit = () => {
    setChecked(true);
    announceValidation(titleError || locationError || dayError || timeError);
    if (!date || titleError || locationError) return;
    run(() => onSave({ title: trimmed(title), description: trimmed(description), location: trimmed(location), category, date }));
  };
  return <Sheet title={plan ? "Editar cita" : "Nueva cita"} onClose={onClose} busy={busy}>
    <Field label="Nombre de la cita" placeholder="Ej. Desayuno en el centro" value={title} onChangeText={setTitle}
      maxLength={80} editable={!busy} error={checked && titleError} />
    <Text style={ui.label}>Actividad</Text>
    <View style={styles.row}>
      {categories.map((value) => <Pressable key={value} accessibilityRole="button"
        accessibilityState={{ selected: category === value, disabled: busy }} disabled={busy} onPress={() => setCategory(value)}
        style={({ pressed }) => [styles.chip, category === value && styles.selected, pressed && !busy && ui.pressed]}>
        <SelectionFeedback selected={category === value} />
        <Text style={[ui.label, category === value && { color: colors.surface }]}>{value}</Text>
      </Pressable>)}
    </View>
    <Field label="Lugar o dirección" placeholder="Ej. Jardín Botánico, Bogotá" value={location}
      onChangeText={setLocation} maxLength={160} editable={!busy} error={checked && locationError} />
    <DateField label="Fecha de la cita" value={day} onChange={setDay} disabled={busy}
      error={checked && dayError} />
    <DateField label="Hora de la cita" value={time} onChange={setTime} disabled={busy}
      mode="time" error={checked && timeError} />
    <Field label="Notas (opcional)" placeholder="¿Qué quieren hacer?" value={description} onChangeText={setDescription}
      multiline maxLength={600} editable={!busy} />
    {!!failure && <ErrorText announce>{failure}</ErrorText>}
    <Button icon={IconCheck} onPress={submit} busy={busy}>Guardar cita</Button>
  </Sheet>;
}

export function Hearts({ rating, change, disabled, error }) {
  const errorId = useId();
  return <>
  <View accessible={change ? undefined : true} accessibilityLabel={change ? undefined : "Calificación: " + rating + " de 5"}
    style={styles.row}>
    {[1, 2, 3, 4, 5].map((value) => {
      const Heart = value <= rating ? IconHeartFilled : IconHeart;
      const icon = <Heart size={23} color={colors.brand} strokeWidth={1.5} />;
      return change ? <HeartChoice key={value} value={value} selected={rating === value} disabled={disabled}
        error={error} errorId={errorId} change={change}>{icon}</HeartChoice> : <View key={value}>{icon}</View>;
    })}
  </View>
  {!!error && <ErrorText nativeID={errorId} field>{error}</ErrorText>}
  </>;
}

function HeartChoice({ value, selected, disabled, error, errorId, change, children }) {
  const reduced = useMotionReduced();
  const scale = useSharedValue(1);
  const visual = useAnimatedStyle(() => ({ transform: [{ scale: reduced || disabled ? 1 : scale.get() }] }));
  useEffect(() => {
    if (reduced || disabled) scale.set(1);
    return () => cancelAnimation(scale);
  }, [disabled, reduced, scale]);

  const web = Platform.OS === "web";
  const label = "Calificación: " + value + " de 5";
  return <Pressable accessibilityRole={web ? "button" : "radio"}
    accessibilityLabel={!web && error ? label + ". " + error : label}
    accessibilityState={web ? { disabled: !!disabled } : { checked: selected, disabled: !!disabled }}
    {...(web ? { "aria-pressed": selected, "aria-describedby": error ? errorId : undefined } : {})}
    disabled={disabled} style={({ pressed }) => [styles.heart, pressed && !disabled && ui.pressed]}
    onPress={() => {
      if (!reduced && !disabled) {
        scale.set(withSequence(
          withTiming(motion.scale.heart, { duration: motion.duration.heartRise, easing: heartEasing, reduceMotion: motion.reduceMotion }),
          withSpring(1, { ...motion.heartSpring, reduceMotion: motion.reduceMotion })
        ));
      }
      change(value);
    }}>
    <Animated.View style={visual}>{children}</Animated.View>
  </Pressable>;
}

function PhotoStack({ photos, index, thumbnail }) {
  const layers = Math.min(photos.length, 3);
  return <View style={thumbnail ? styles.thumbnailStack : styles.photoStack}
    pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
    {Array.from({ length: layers }, (_, layer) => {
      const step = thumbnail ? space[4] : space[8];
      const offset = step * layer;
      const remainder = step * (layers - 1 - layer);
      return <View key={layer}
        style={[styles.photoLayer, { top: remainder, right: remainder, bottom: offset, left: offset, zIndex: layers - layer }]}>
        <Image source={{ uri: photos[(index + layer) % photos.length] }}
          resizeMode={thumbnail || layer > 0 ? "cover" : "contain"} style={styles.photoImage} />
      </View>;
    })}
  </View>;
}

function PhotoGallery({ photos, initialIndex = 0 }) {
  const [index, setIndex] = useState(initialIndex);
  return <>
    <PhotoStack photos={photos} index={index} />
    {photos.length > 1 && <View style={styles.galleryControls}>
      <IconButton icon={IconChevronLeft} label="Foto anterior"
        onPress={() => setIndex((current) => (current + photos.length - 1) % photos.length)} />
      <Text accessibilityLiveRegion="polite" style={ui.label}>{index + 1} de {photos.length}</Text>
      <IconButton icon={IconChevronRight} label="Foto siguiente"
        onPress={() => setIndex((current) => (current + 1) % photos.length)} />
    </View>}
  </>;
}

export function MediaStrip({ items = [], remove, disabled, notify, onPreview }) {
  const opener = useContext(DialogOpener);
  const trigger = useRef(null);
  const [gallery, setGallery] = useState(null);
  const photos = items.filter((item) => item.type !== "video" && (item.url || item.uri)).map((item) => item.url || item.uri);
  if (!items.length && !gallery) return null;
  return <>
    <View style={styles.row}>
    {!remove && photos.length > 0 && <Pressable ref={trigger} accessibilityRole="button"
      accessibilityLabel={photos.length === 1 ? "Ver foto de la reseña" : "Ver " + photos.length + " fotos de la reseña"}
      style={({ pressed }) => pressed && ui.pressed}
      onPress={() => {
        if (opener) opener.current.trigger = trigger;
        setGallery(photos);
      }}>
      <PhotoStack photos={photos} index={0} thumbnail />
    </Pressable>}
    {items.map((item, index) => {
      if (!remove && item.type !== "video") return null;
      const type = item.type === "video" ? "video" : "foto";
      const photoUri = item.url || item.uri;
      const preview = item.type === "video" ? <IconPlayerPlay size={25} color={colors.brand} /> :
        <Image source={{ uri: photoUri }} style={styles.media} />;
      return <View key={index} style={styles.attachment}>
        {item.url && !remove ? <Pressable style={styles.media} accessibilityRole="link"
          accessibilityLabel={"Abrir " + type + " " + (index + 1)}
          onPress={() => Linking.openURL(item.url).catch(() => notify?.("error", "No se pudo abrir el archivo."))}>
          {preview}
        </Pressable> : type === "foto" && photoUri && onPreview ?
          <Pressable accessibilityRole="button" accessibilityLabel={"Ver foto " + (index + 1)} disabled={disabled}
            onPress={() => onPreview({ photos, index: photos.indexOf(photoUri) })}>{preview}</Pressable> : preview}
        {!!remove && <View>
          <IconButton icon={IconX} tone="dark" disabled={disabled}
            label={"Quitar " + type + " " + (index + 1)} onPress={() => remove(index)} />
        </View>}
      </View>;
    })}
    </View>
    {gallery && <Sheet title={gallery.length === 1 ? "Foto de la reseña" : "Fotos de la reseña"} onClose={() => setGallery(null)}>
      <PhotoGallery photos={gallery} />
    </Sheet>}
  </>;
}

export function ReviewEditor({ review, onSave, onClose }) {
  const [comment, setComment] = useState(review?.comment || "");
  const [rating, setRating] = useState(review?.rating || 0);
  const [media, setMedia] = useState(review?.media || []);
  const [preview, setPreview] = useState(null);
  const [checked, setChecked] = useState(false);
  const { busy, failure, run } = useSubmission();
  const ratingError = !rating && "Elige una calificación del 1 al 5.";
  const commentError = !trimmed(comment) && "Escribe un comentario.";

  const select = () => run(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"], allowsMultipleSelection: true, selectionLimit: 5 - media.length, quality: 0.8,
    });
    if (!result.canceled) setMedia((current) => [...current, ...result.assets].slice(0, 5));
  });

  const submit = () => {
    setChecked(true);
    announceValidation(ratingError || commentError);
    if (!rating || !trimmed(comment)) return;
    run(async () => {
      const uploaded = [...media];
      for (let index = 0; index < uploaded.length; index += 1) {
        if (!uploaded[index].url) {
          uploaded[index] = await upload(uploaded[index]);
          setMedia([...uploaded]);
        }
      }
      await onSave({ comment: trimmed(comment), rating, media: uploaded });
    });
  };

  return <Sheet title={preview ? "Fotos de la reseña" : review ? "Editar mi reseña" : "Escribir mi reseña"}
    onClose={preview ? () => setPreview(null) : onClose} busy={busy}>
    {preview ? <PhotoGallery photos={preview.photos} initialIndex={preview.index} /> : <>
    <Text style={ui.label}>Calificación</Text>
    <Hearts rating={rating} change={setRating} disabled={busy} error={checked && ratingError} />
    <Field label="Comentario" value={comment} onChangeText={setComment} multiline maxLength={1000}
      editable={!busy} placeholder="¿Cómo fue la cita?" error={checked && commentError} />
    <MediaStrip items={media} onPreview={setPreview}
      remove={(position) => setMedia(media.filter((_, index) => index !== position))} disabled={busy} />
    {media.length < 5 && <Button variant="soft" icon={IconPhotoPlus} onPress={select} disabled={busy}>Agregar fotos o videos</Button>}
    {!!failure && <ErrorText announce>{failure}</ErrorText>}
    <Button icon={IconCheck} onPress={submit} busy={busy}>Guardar reseña</Button>
    </>}
  </Sheet>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space[8] },
  chip: { minHeight: size.touch, minWidth: size.touch, maxWidth: "100%", justifyContent: "center", paddingVertical: space[10], paddingHorizontal: space[13], backgroundColor: colors.brandSubtle, borderRadius: radius.control },
  selected: filledSelection,
  heart: { width: size.touch, height: size.touch, alignItems: "center", justifyContent: "center" },
  media: { width: 64, height: 64, borderRadius: 10, backgroundColor: colors.brandSubtle, alignItems: "center", justifyContent: "center" },
  thumbnailStack: { width: 80, height: 72 },
  photoStack: { width: "100%", aspectRatio: 1 },
  photoLayer: { position: "absolute", overflow: "hidden", borderWidth: border.thin,
    borderColor: colors.divider, borderRadius: radius.control, backgroundColor: colors.brandSubtle },
  photoImage: { width: "100%", height: "100%" },
  galleryControls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space[8] },
  attachment: { alignItems: "center" },
  avatar: { width: size.avatar, height: size.avatar, borderRadius: radius.avatar },
});
