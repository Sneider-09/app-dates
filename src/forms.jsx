import React, { useEffect, useId, useRef, useState } from "react";
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import IconCheck from "@tabler/icons-react-native/IconCheck";
import IconHeart from "@tabler/icons-react-native/IconHeart";
import IconHeartFilled from "@tabler/icons-react-native/IconHeartFilled";
import IconPhotoPlus from "@tabler/icons-react-native/IconPhotoPlus";
import IconPlayerPlay from "@tabler/icons-react-native/IconPlayerPlay";
import IconX from "@tabler/icons-react-native/IconX";
import * as ImagePicker from "expo-image-picker";
import { Button, DateField, ErrorText, Field, IconButton, Sheet, announceValidation, styles as ui } from "./ui";
import { colors, filledSelection, radius, size, space } from "./design";
import { categories, dayKey, messageFor, parseDay, parsePlanDate, timeKey } from "./format";
import { upload } from "./media";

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
        style={[styles.chip, category === value && styles.selected]}>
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
  const web = Platform.OS === "web";
  return <>
  <View accessible={change ? undefined : true} accessibilityLabel={change ? undefined : "Calificación: " + rating + " de 5"}
    style={styles.row}>
    {[1, 2, 3, 4, 5].map((value) => {
      const Heart = value <= rating ? IconHeartFilled : IconHeart;
      const icon = <Heart size={23} color={colors.brand} strokeWidth={1.5} />;
      const label = "Calificación: " + value + " de 5";
      return change ? <Pressable key={value} accessibilityRole={web ? "button" : "radio"}
        accessibilityLabel={!web && error ? label + ". " + error : label}
        accessibilityState={web ? { disabled: !!disabled } : { checked: rating === value, disabled: !!disabled }}
        {...(web ? { "aria-pressed": rating === value, "aria-describedby": error ? errorId : undefined } : {})}
        disabled={disabled}
        style={styles.heart} onPress={() => change(value)}>{icon}</Pressable> : <View key={value}>{icon}</View>;
    })}
  </View>
  {!!error && <ErrorText nativeID={errorId} field>{error}</ErrorText>}
  </>;
}

export function MediaStrip({ items, remove, disabled, notify }) {
  return <View style={styles.row}>
    {items.map((item, index) => {
      const type = item.type === "video" ? "video" : "foto";
      const preview = item.type === "video" ? <IconPlayerPlay size={25} color={colors.brand} /> :
        <Image source={{ uri: item.url || item.uri }} style={styles.media} />;
      return <View key={index} style={styles.media}>
        {item.url && !remove ? <Pressable style={styles.media} accessibilityRole="link"
          accessibilityLabel={"Abrir " + type + " " + (index + 1)}
          onPress={() => Linking.openURL(item.url).catch(() => notify?.("error", "No se pudo abrir el archivo."))}>
          {preview}
        </Pressable> : preview}
        {!!remove && <View style={styles.remove}>
          <IconButton icon={IconX} tone="dark" disabled={disabled}
            label={"Quitar " + type + " " + (index + 1)} onPress={() => remove(index)} />
        </View>}
      </View>;
    })}
  </View>;
}

export function ReviewEditor({ review, onSave, onClose }) {
  const [comment, setComment] = useState(review?.comment || "");
  const [rating, setRating] = useState(review?.rating || 0);
  const [media, setMedia] = useState(review?.media || []);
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

  return <Sheet title={review ? "Editar mi reseña" : "Escribir mi reseña"} onClose={onClose} busy={busy}>
    <Text style={ui.label}>Calificación</Text>
    <Hearts rating={rating} change={setRating} disabled={busy} error={checked && ratingError} />
    <Field label="Comentario" value={comment} onChangeText={setComment} multiline maxLength={1000}
      editable={!busy} placeholder="¿Cómo fue la cita?" error={checked && commentError} />
    <MediaStrip items={media} remove={(position) => setMedia(media.filter((_, index) => index !== position))} disabled={busy} />
    {media.length < 5 && <Button variant="soft" icon={IconPhotoPlus} onPress={select} disabled={busy}>Agregar fotos o videos</Button>}
    {!!failure && <ErrorText announce>{failure}</ErrorText>}
    <Button icon={IconCheck} onPress={submit} busy={busy}>Guardar reseña</Button>
  </Sheet>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space[8] },
  chip: { minHeight: size.touch, minWidth: size.touch, maxWidth: "100%", justifyContent: "center", paddingVertical: space[10], paddingHorizontal: space[13], backgroundColor: colors.brandSubtle, borderRadius: radius.control },
  selected: filledSelection,
  heart: { width: size.touch, height: size.touch, alignItems: "center", justifyContent: "center" },
  media: { width: 64, height: 64, borderRadius: 10, backgroundColor: colors.brandSubtle, alignItems: "center", justifyContent: "center" },
  remove: { position: "absolute", top: 0, right: 0 },
  avatar: { width: size.avatar, height: size.avatar, borderRadius: radius.avatar },
});
