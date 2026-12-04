import React, { useEffect, useRef, useState } from "react";
import { Image, Linking, Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import IconArrowRight from "@tabler/icons-react-native/IconArrowRight";
import IconCalendar from "@tabler/icons-react-native/IconCalendar";
import IconCalendarHeart from "@tabler/icons-react-native/IconCalendarHeart";
import IconCheck from "@tabler/icons-react-native/IconCheck";
import IconChevronRight from "@tabler/icons-react-native/IconChevronRight";
import IconEdit from "@tabler/icons-react-native/IconEdit";
import IconHeart from "@tabler/icons-react-native/IconHeart";
import IconHexagon from "@tabler/icons-react-native/IconHexagon";
import IconHome from "@tabler/icons-react-native/IconHome";
import IconLink from "@tabler/icons-react-native/IconLink";
import IconLogout from "@tabler/icons-react-native/IconLogout";
import IconMapPin from "@tabler/icons-react-native/IconMapPin";
import IconPlus from "@tabler/icons-react-native/IconPlus";
import IconShare from "@tabler/icons-react-native/IconShare";
import IconSparkles from "@tabler/icons-react-native/IconSparkles";
import IconStar from "@tabler/icons-react-native/IconStar";
import IconUser from "@tabler/icons-react-native/IconUser";
import IconX from "@tabler/icons-react-native/IconX";
import { auth, finishPlan, observeDocument, observeList, resolveInvitation, saveReview, sendInvitation } from "./store";
import { signOut } from "firebase/auth";
import { Button, Empty, ErrorText, Field, Hexes, LoadState, PressSurface, SelectionFeedback, Sheet, announceValidation, styles as ui } from "./ui";
import { border, cardSurface, colors, displayFont, filledSelection, fontSize, motion, radius, size, space, type, weight } from "./design";
import { Hearts, MediaStrip, ReviewEditor, useSubmission } from "./forms";
import { formatDay } from "./format";

const LIVE_WAIT_MS = 10000;

export function useLive(subscribe, key) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  useEffect(() => {
    setState(null);
    if (!key) return;
    let active = true;
    const timer = setTimeout(() => {
      if (active) setState({ key, attempt, delayed: true });
    }, LIVE_WAIT_MS);
    const unsubscribe = subscribe((data) => {
      clearTimeout(timer);
      if (active) setState({ key, attempt, data, error: null });
    }, (error) => {
      clearTimeout(timer);
      if (active) setState({ key, attempt, data: null, error });
    });
    return () => {
      active = false;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [key, attempt]); // The key includes the complete document path or query filters.
  const current = key && state?.key === key && state.attempt === attempt ? state : null;
  return { data: current?.data ?? null, error: current?.error ?? null,
    ready: Boolean(current && !current.error && !current.delayed),
    delayed: Boolean(current?.delayed), retry: () => setAttempt((value) => value + 1) };
}

export const tabs = [
  ["home", "Inicio", IconHome], ["plans", "Citas", IconCalendarHeart],
  ["couple", "Panal", IconHexagon], ["profile", "Perfil", IconUser],
];

export function Avatar({ profile, color = colors.brandSubtle }) {
  const name = profile?.name || "?";
  return <View style={[styles.avatar, { backgroundColor: color }]}>
    {profile?.photoURL ? <Image source={{ uri: profile.photoURL }} style={styles.avatar} /> :
      <Text style={styles.avatarText}>{Array.from(name)[0].toLocaleUpperCase("es")}</Text>}
  </View>;
}

export function Title({ eyebrow, title, detail }) {
  return <View style={{ gap: 5 }}>
    {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
    {!!detail && <Text style={ui.body}>{detail}</Text>}
  </View>;
}

function Badge({ text, honey }) {
  return <View style={[styles.badge, honey && { backgroundColor: colors.accentSubtle }]}>
    <Text style={[styles.badgeText, honey && { color: colors.accentText }]}>{text}</Text>
  </View>;
}

function section(title, action) {
  return <View style={styles.between}><Text accessibilityRole="header" style={ui.section}>{title}</Text>{action}</View>;
}

function dateLabel(date) {
  return date?.toDate()?.toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }) || "Sin fecha";
}

function byDate(plans, key = "date") {
  return [...plans].sort((a, b) => (a[key]?.toMillis() || 0) - (b[key]?.toMillis() || 0));
}

function PlanCard({ plan, onPlan }) {
  const trigger = useRef(null);
  const date = plan.date?.toDate();
  return <Pressable ref={trigger} accessibilityRole="button" accessibilityLabel={"Abrir cita " + plan.title}
    onPress={() => onPlan(plan.id, trigger)}
    style={({ pressed }) => pressed && ui.pressed}>
    {({ pressed }) => <PressSurface pressed={pressed} scale={motion.scale.card} style={[styles.card, styles.planCard]}>
    <View style={styles.dateTile}>
      <Text style={styles.dateDay}>{date?.getDate() || "–"}</Text>
      <Text style={styles.dateMonth}>{date?.toLocaleDateString("es-CO", { month: "short" }) || ""}</Text>
    </View>
    <View style={{ flex: 1, gap: 5 }}>
      <Text style={styles.itemTitle}>{plan.title}</Text>
      <Text numberOfLines={2} style={ui.body}>{plan.location}</Text>
      <Badge text={plan.category} />
    </View>
    <IconChevronRight size={19} color={colors.brand} />
    </PressSurface>}
  </Pressable>;
}

export function Home({ profile, couple, relationshipState, agenda, onTab, onPlan, onCreate }) {
  const plans = agenda.data ?? [];
  const pending = byDate(plans.filter((plan) => plan.status === "pending"));
  const memories = byDate(plans.filter((plan) => plan.status === "completed"), "completedAt").reverse();
  return <>
    <Title eyebrow="INICIO" title={"Hola, " + profile.name.split(/\s+/)[0]} detail="Tu espacio para hacer planes en pareja." />
    {relationshipState ? <LoadState {...relationshipState} /> : <>
      <View style={[styles.hero, styles.homeHero]}>
        <Hexes />
        <View style={styles.heroIcon}><IconHeart color={colors.accent} size={25} strokeWidth={1.6} /></View>
        <Text style={styles.heroTitle}>{couple ? couple.nickname || "Nuestro panal" : "Todo empieza con un código"}</Text>
        <Text style={styles.heroText}>{couple ? "Organicen su próxima cita o vuelvan a sus recuerdos." : "Comparte tu código o introduce el de tu pareja para enviarle una invitación."}</Text>
        <Button opensDialog={!!couple} icon={couple ? IconPlus : IconArrowRight} variant="honey" style={styles.inlineAction}
          onPress={couple ? onCreate : () => onTab("couple")}>{couple ? "Nueva cita" : "Conectar con mi pareja"}</Button>
      </View>
      {couple && <>
        {section("Próximas citas", <Button variant="ghost" onPress={() => onTab("plans")}>Ver agenda</Button>)}
        {!agenda.ready ? <AgendaLoadState agenda={agenda} /> :
          pending.length ? pending.slice(0, 3).map((plan) => <PlanCard key={plan.id} plan={plan} onPlan={onPlan} />) :
          <Empty icon={IconCalendar} title={plans.length ? "Sin citas pendientes" : "Aún no hay citas"}
            description={plans.length ? "Cuando creen una cita pendiente, aparecerá aquí." :
              "Usen Nueva cita para elegir qué hacer, cuándo y dónde."} />}
        {!!memories.length && <>
          {section("Últimos recuerdos")}
          {memories.slice(0, 3).map((plan) => <PlanCard key={plan.id} plan={plan} onPlan={onPlan} />)}
        </>}
      </>}
    </>}
  </>;
}

const screens = [["pending", "Pendientes"], ["completed", "Completadas"], ["cancelled", "Canceladas"]];

export function AgendaLoadState({ agenda }) {
  return <LoadState loading="Cargando citas…" error={agenda.error && "No se pudieron cargar las citas."}
    waiting={agenda.delayed && "Todavía no podemos confirmar tus citas. Seguimos esperando una respuesta."}
    onRetry={agenda.retry} />;
}

export function Agenda({ agenda, couple, relationshipState, filter, onFilter, onPlan, onCreate, onCouple }) {
  const plans = agenda.data ?? [];
  const filtered = byDate(plans.filter((plan) => plan.status === filter), filter === "completed" ? "completedAt" : "date");
  if (filter !== "pending") filtered.reverse();
  return <>
    <Title eyebrow="AGENDA" title="Nuestras citas" detail="Elijan qué hacer, cuándo y dónde." />
    {relationshipState ? <LoadState {...relationshipState} /> :
      !couple ? <Empty icon={IconCalendarHeart} title="Conecta con tu pareja"
        description="Compartan su código o respondan a una invitación en Panal para empezar a organizar sus citas."
        action={<Button icon={IconArrowRight} onPress={onCouple}>Ir al panal</Button>} /> :
      <>
        <View style={styles.tabs} accessibilityRole="tablist">
          {screens.map(([key, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: filter === key }}
            onPress={() => onFilter(key)}
            style={({ pressed }) => [styles.filter, filter === key && styles.filterActive, pressed && ui.pressed]}>
            <SelectionFeedback selected={filter === key} />
            <Text style={[ui.label, filter === key && { color: colors.surface }]}>{label}</Text>
          </Pressable>)}
        </View>
        <Button opensDialog icon={IconPlus} variant="honey" style={{ alignSelf: "flex-start" }} onPress={onCreate}>Nueva cita</Button>
        {!agenda.ready ? <AgendaLoadState agenda={agenda} /> :
          !plans.length ? <Empty icon={IconCalendar} title="Aún no hay citas" description="Crea una cita para empezar a planear juntos." /> :
          filtered.length ? filtered.map((plan) => <PlanCard key={plan.id} plan={plan} onPlan={onPlan} />) :
          <Empty icon={IconCalendar} title={"Sin citas " + screens.find(([key]) => key === filter)[1].toLowerCase()}
            description={filter === "pending" ? "Las citas por hacer aparecen aquí." : "Aquí aparecerán las citas con este estado."} />}
      </>}
  </>;
}

export function Profile({ profile, user, onEdit, notify }) {
  const [confirm, setConfirm] = useState(false);
  const { busy, failure, run } = useSubmission();
  return <>
    <Title eyebrow="CUENTA" title="Mi perfil" />
    <View style={styles.card}>
      <View style={styles.row}>
        <Avatar profile={profile} color={colors.accent} />
        <View style={{ flex: 1, gap: space[4] }}><Text style={styles.itemTitle}>{profile.name}</Text><Text style={ui.body}>{user.email}</Text></View>
      </View>
      <View style={styles.line} />
      <Text style={ui.label}>Cumpleaños</Text>
      <Text style={ui.body}>{formatDay(profile.birthday)}</Text>
      <Button opensDialog icon={IconEdit} variant="soft" onPress={onEdit}>Editar perfil</Button>
    </View>
    <Button opensDialog icon={IconLogout} variant="ghost" onPress={() => setConfirm(true)}>Cerrar sesión</Button>
    {confirm && <Sheet title="¿Cerrar sesión?" onClose={() => setConfirm(false)} busy={busy}>
      {!!failure && <ErrorText announce>{failure}</ErrorText>}
      <Button icon={IconLogout} busy={busy} onPress={() => run(async () => {
        await signOut(auth);
        notify("info", "Sesión cerrada.");
      })}>Cerrar sesión</Button>
      <Button variant="ghost" disabled={busy} onPress={() => setConfirm(false)}>Volver</Button>
    </Sheet>}
  </>;
}

const statuses = { pending: "Pendiente", accepted: "Aceptada", rejected: "Rechazada", cancelled: "Cancelada" };

export function Couple({ profile, couple, members, relationshipState, partnerState, invitations, onEdit, notify }) {
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const { busy, failure, run } = useSubmission();
  const good = /^[A-Za-z0-9]{20}$/.test(input.trim());
  const codeError = !good && "El código debe tener 20 letras y números.";
  const send = () => {
    setChecked(true);
    announceValidation(codeError);
    if (!good) return;
    run(async () => {
      await sendInvitation({ uid: profile.id, code: profile.code }, input);
      setChecked(false);
      setInput("");
      notify("success", "Invitación enviada.");
    });
  };

  const share = () => run(async () => {
    const message = "Conéctate conmigo en Elytra. Mi código es " + profile.code;
    if (Platform.OS === "web" && globalThis.navigator?.clipboard) {
      await globalThis.navigator.clipboard.writeText(profile.code);
      notify("success", "Código copiado.");
    } else if (Platform.OS !== "web") {
      await Share.share({ message });
    } else {
      notify("info", "Selecciona tu código para copiarlo.");
    }
  });

  const resolve = () => run(async () => {
    await resolveInvitation(confirm.id, confirm.status, profile.id);
    notify(confirm.status === "accepted" ? "success" : "info", "Invitación " + statuses[confirm.status].toLowerCase() + ".");
    setConfirm(null);
  });

  if (relationshipState) return <>
    <Title eyebrow="RELACIÓN" title="Nuestro panal" />
    <LoadState {...relationshipState} />
  </>;

  return <>
    <Title eyebrow="RELACIÓN" title={couple?.nickname || "Nuestro panal"}
      detail={couple ? "El espacio que comparten los dos." : "Intercambien un código. Quien lo comparte decide si acepta la invitación."} />
    {couple ? <View style={styles.hero}>
      <Hexes />
      <View style={styles.row}><IconHeart color={colors.accent} /><Text style={styles.heroText}>RELACIÓN ACTIVA</Text></View>
      <View style={styles.people}>
        {members.map((person) => <View key={person.id} style={styles.person}>
          <Avatar profile={person} color={colors.accent} />
          <Text style={styles.heroText}>{couple.nicknames[person.id] || person.name}</Text>
        </View>)}
      </View>
      <Text style={styles.heroText}>Aniversario · {formatDay(couple.anniversary)}</Text>
      <Button opensDialog icon={IconEdit} variant="honey" onPress={onEdit}>Editar relación</Button>
    </View> : <>
      <View style={styles.hero}>
        <Hexes />
        <Text style={styles.heroTitle}>Tu código de pareja</Text>
        <Text selectable style={styles.code}>{profile.code}</Text>
        <Button icon={IconShare} variant="honey" onPress={share} disabled={busy}>{Platform.OS === "web" ? "Copiar código" : "Compartir código"}</Button>
      </View>
      <View style={styles.card}>
        <Text style={ui.section}>Enviar una invitación</Text>
        <Field label="Código de tu pareja" placeholder="Pega el código que recibiste" autoCapitalize="none"
          autoCorrect={false} value={input} onChangeText={setInput} editable={!busy}
          error={checked && codeError} />
        {!!failure && !confirm && <ErrorText announce>{failure}</ErrorText>}
        <Button icon={IconLink} busy={busy && !confirm} onPress={send}>Enviar invitación</Button>
      </View>
    </>}
    {partnerState && <LoadState {...partnerState} />}
    {[
      ["Por responder", invitations.incoming, "No tienes invitaciones por responder."],
      ["Enviadas", invitations.outgoing, "Todavía no has enviado invitaciones."],
    ].map(([label, list, emptyMessage]) => <View key={label} style={{ gap: space[10] }}>
        {section(label)}
        {!list.ready ? <LoadState loading="Cargando invitaciones…"
          error={list.error && "No se pudieron cargar estas invitaciones."}
          waiting={list.delayed && "Todavía no podemos confirmar estas invitaciones. Seguimos esperando una respuesta."}
          onRetry={list.retry} /> :
          !list.data.length ? <View style={styles.card}>
            <Text style={ui.body}>{emptyMessage}</Text>
          </View> :
          [...list.data].sort((a, b) => (b.updatedAt?.toMillis() || 0) - (a.updatedAt?.toMillis() || 0)).map((item) => {
          const incoming = item.to === profile.id;
          return <View key={item.id} style={styles.card}>
            <View style={styles.between}>
              <Text style={styles.itemTitle}>{(incoming ? item.fromName : item.toName) || "Invitación"}</Text>
              <Badge text={statuses[item.status]} honey={item.status === "pending"} />
            </View>
            <Text style={ui.body}>Código · {(incoming ? item.fromCode : item.toCode).slice(-6)} · {dateLabel(item.updatedAt)}</Text>
            {item.status === "pending" && <View style={styles.wrap}>
              {incoming ? <>
                {!couple && <Button opensDialog icon={IconCheck} onPress={() => setConfirm({ id: item.id, status: "accepted" })}>Aceptar</Button>}
                <Button opensDialog variant="soft" icon={IconX} onPress={() => setConfirm({ id: item.id, status: "rejected" })}>Rechazar</Button>
              </> : <Button opensDialog variant="soft" icon={IconX} onPress={() => setConfirm({ id: item.id, status: "cancelled" })}>Retirar invitación</Button>}
            </View>}
          </View>;
        })}
      </View>)}
    {confirm && <Sheet title={confirm.status === "accepted" ? "¿Aceptar invitación?" :
      confirm.status === "rejected" ? "¿Rechazar invitación?" : "¿Retirar invitación?"}
      subtitle={confirm.status === "accepted" ? "Al aceptar compartirán un panal y una agenda." : "La otra persona verá el cambio de estado."}
      onClose={() => setConfirm(null)} busy={busy}>
      {!!failure && <ErrorText announce>{failure}</ErrorText>}
      <Button icon={IconCheck} onPress={resolve} busy={busy}>Confirmar</Button>
      <Button variant="ghost" disabled={busy} onPress={() => setConfirm(null)}>Volver</Button>
    </Sheet>}
  </>;
}

export function PlanDetails({ plan, profile, members, onEdit, notify, couple, partnerState }) {
  const [confirm, setConfirm] = useState(null);
  const [editing, setEditing] = useState(false);
  const { busy, failure, run } = useSubmission();
  const completed = plan.status === "completed";
  const reviews = useLive((next, fail) => observeList(["plans", plan.id, "reviews"], [], next, fail), completed ? plan.id : null);
  const ownReview = reviews.data?.find((item) => item.id === profile.id);
  const finish = () => run(async () => {
    await finishPlan(plan.id, confirm);
    notify(confirm === "cancelled" ? "warning" : "success",
      confirm === "cancelled" ? "Cita cancelada." : "Cita completada. Ya pueden escribir sus reseñas.");
    setConfirm(null);
  });

  return <>
    <View style={styles.hero}>
      <Hexes />
      <View style={styles.row}><IconSparkles color={colors.accent} size={18} /><Text style={styles.heroText}>{plan.category}</Text></View>
      <Text accessibilityRole="header" style={styles.heroTitle}>{plan.title}</Text>
      <View style={styles.wrap}>
        <Text style={styles.heroText}>{dateLabel(plan.date)}</Text>
        <Badge honey text={completed ? "Completada" : plan.status === "cancelled" ? "Cancelada" : "Pendiente"} />
      </View>
    </View>
    <View style={styles.card}>
      <Text style={ui.section}>Lugar</Text>
      <Text style={ui.body}>{plan.location}</Text>
      <Button icon={IconMapPin} variant="soft" style={styles.inlineAction} onPress={() => {
        const url = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(plan.location);
        Linking.openURL(url).catch(() => notify("error", "No se pudo abrir el mapa."));
      }}>Ver en el mapa</Button>
      {!!plan.description && <><View style={styles.line} /><Text style={ui.section}>Notas</Text><Text style={ui.body}>{plan.description}</Text></>}
    </View>
    {plan.status === "pending" && <View style={[styles.card, styles.wrap]}>
      <Button opensDialog icon={IconCheck} onPress={() => setConfirm("completed")}>Completar</Button>
      <Button opensDialog variant="soft" icon={IconEdit} onPress={onEdit}>Editar</Button>
      <Button opensDialog variant="danger" icon={IconX} onPress={() => setConfirm("cancelled")}>Cancelar cita</Button>
    </View>}
    {completed && <>
      {section("Reseñas de la cita")}
      {partnerState && <LoadState {...partnerState} />}
      {!reviews.ready ? <LoadState loading="Cargando reseñas…"
        error={reviews.error && "No se pudieron cargar las reseñas."}
        waiting={reviews.delayed && "Todavía no podemos confirmar las reseñas. Seguimos esperando una respuesta."}
        onRetry={reviews.retry} /> :
        members.map((member) => {
          const review = reviews.data.find((item) => item.id === member.id);
          const isOwn = member.id === profile.id;
          return <View key={member.id} style={styles.card}>
            <View style={styles.row}><Avatar profile={member} />
              <Text style={styles.itemTitle}>{isOwn ? "Mi reseña" : couple?.nicknames[member.id] || member.name}</Text>
            </View>
            {review ? <>
              <Hearts rating={review.rating} />
              <Text style={ui.body}>{review.comment}</Text>
              <MediaStrip items={review.media} notify={notify} />
            </> : <Text style={ui.body}>Aún no hay reseña.</Text>}
            {isOwn && <Button opensDialog icon={IconStar} variant="soft" style={styles.inlineAction} onPress={() => setEditing(true)}>{review ? "Editar reseña" : "Escribir reseña"}</Button>}
          </View>;
        })}
    </>}
    {confirm && <Sheet title={confirm === "completed" ? "¿Completar cita?" : "¿Cancelar cita?"}
      subtitle={confirm === "completed" ? "Al completarla, ambos podrán calificarla y agregar recuerdos." : "La cita quedará en el historial de canceladas."}
      onClose={() => setConfirm(null)} busy={busy}>
      {!!failure && <ErrorText announce>{failure}</ErrorText>}
      <Button variant={confirm === "cancelled" ? "danger" : "primary"} icon={IconCheck} busy={busy} onPress={finish}>Confirmar</Button>
      <Button variant="ghost" disabled={busy} onPress={() => setConfirm(null)}>Volver</Button>
    </Sheet>}
    {editing && <ReviewEditor review={ownReview} onClose={() => setEditing(false)} onSave={async (draft) => {
      await saveReview(plan.id, profile.id, draft);
      setEditing(false);
      notify("success", "Reseña guardada.");
    }} />}
  </>;
}

export const styles = StyleSheet.create({
  eyebrow: { color: colors.brand, fontSize: fontSize.eyebrow, letterSpacing: 2.1, fontWeight: weight.heavy },
  title: { ...type.pageTitle, color: colors.brand },
  card: { ...cardSurface, gap: space[12], padding: space[16] },
  hero: { backgroundColor: colors.brand, borderRadius: 25, padding: 21, gap: space[13], overflow: "hidden" },
  homeHero: { padding: space[20], gap: space[12] },
  heroIcon: { width: size.iconSurface, height: size.iconSurface, alignItems: "center", justifyContent: "center", borderRadius: radius.button, backgroundColor: "#ffffff20" },
  heroTitle: { ...type.heroTitle, color: colors.surface },
  heroText: { ...type.body, color: colors.onBrandMuted, fontWeight: weight.medium },
  row: { flexDirection: "row", gap: space[10], alignItems: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space[8], alignItems: "center" },
  inlineAction: { alignSelf: "flex-start" },
  between: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: space[8] },
  code: { backgroundColor: "#ffffff20", color: colors.surface, borderRadius: radius.control, fontWeight: weight.heavy, fontSize: fontSize.item, padding: space[13], letterSpacing: 0.7 },
  avatar: { height: size.avatar, width: size.avatar, borderRadius: radius.avatar, justifyContent: "center", alignItems: "center", overflow: "hidden" },
  avatarText: { color: colors.brand, fontFamily: displayFont, fontWeight: weight.bold, fontSize: 23 },
  people: { flexDirection: "row", gap: space[12] },
  person: { flex: 1, gap: 7, alignItems: "center", padding: space[10], borderRadius: radius.tile, backgroundColor: "#ffffff14" },
  line: { height: border.thin, backgroundColor: colors.divider },
  itemTitle: { color: colors.text, fontSize: fontSize.item, fontWeight: weight.heavy, flexShrink: 1 },
  planCard: { flexDirection: "row", alignItems: "center" },
  dateTile: { backgroundColor: colors.brandSubtle, width: 53, minHeight: 59, borderRadius: radius.tile, alignItems: "center", justifyContent: "center" },
  dateDay: { fontSize: 22, fontWeight: weight.black, color: colors.brand },
  dateMonth: { color: colors.brand, fontSize: fontSize.caption },
  badge: { backgroundColor: colors.brandSubtle, paddingHorizontal: space[8], paddingVertical: space[4], borderRadius: 9, alignSelf: "flex-start" },
  badgeText: { color: colors.brand, fontSize: fontSize.caption, fontWeight: weight.bold },
  tabs: { flexDirection: "row", flexWrap: "wrap", backgroundColor: colors.brandSubtle, borderRadius: radius.tile, padding: space[4], gap: 3 },
  filter: { flexGrow: 1, minWidth: size.touch, minHeight: size.touch, maxWidth: "100%", paddingHorizontal: space[9], paddingVertical: space[12], alignItems: "center", justifyContent: "center", borderRadius: 11 },
  filterActive: filledSelection,
});
