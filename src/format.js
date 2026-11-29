export function dayKey(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
}

export function parseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T12:00:00");
  return Number.isFinite(date.getTime()) && dayKey(date) === value ? date : null;
}

export function parsePlanDate(day, time) {
  const date = parseDay(day);
  if (!date || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [hour, minute] = time.split(":").map(Number);
  date.setHours(hour, minute, 0, 0);
  return date.getHours() === hour && date.getMinutes() === minute ? date : null;
}

export function timeKey(date) {
  return [date.getHours(), date.getMinutes()].map((value) => String(value).padStart(2, "0")).join(":");
}

export function formatDay(value) {
  return parseDay(value)?.toLocaleDateString("es-CO", { dateStyle: "long" }) || "Sin definir";
}

export const categories = ["Comida", "Aventura", "Cultura", "En casa", "Otro"];

export function messageFor(error) {
  const messages = {
    "auth/email-already-in-use": "Este correo ya tiene una cuenta.",
    "auth/invalid-credential": "El correo o la contraseña no coinciden.",
    "auth/invalid-email": "Escribe un correo electrónico válido.",
    "auth/weak-password": "Usa al menos 6 caracteres en tu contraseña.",
    "auth/network-request-failed": "Revisa tu conexión e inténtalo de nuevo.",
    "auth/too-many-requests": "Hubo demasiados intentos. Espera un momento.",
    "permission-denied": "No se pudo guardar. Comprueba el acceso y las reglas de Firestore.",
    unavailable: "El servicio está temporalmente inaccesible. Inténtalo de nuevo.",
  };
  return messages[error.code] || (error.code ? "No se pudo completar la operación." : error.message);
}
