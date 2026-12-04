import { Platform } from "react-native";

function postNativeMultipart(url, body) {
  // React Native's networking layer accepts the local URI parts from ImagePicker.
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.responseType = "json";
    request.onload = () => resolve({
      ok: request.status >= 200 && request.status < 300,
      data: request.response,
    });
    request.onerror = () => reject(new Error("No se pudo conectar con Cloudinary. Revisa tu conexión e inténtalo de nuevo."));
    request.send(body);
  });
}

export async function upload(asset) {
  const cloud = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error("Configura Cloudinary para subir recuerdos.");
  const type = asset.type === "video" ? "video" : "image";
  const mime = asset.mimeType || (type === "video" ? "video/mp4" : "image/jpeg");
  const name = asset.fileName || (type === "video" ? "recuerdo.mp4" : "recuerdo.jpg");
  const body = new FormData();
  if (Platform.OS === "web") {
    body.append("file", asset.file || await (await fetch(asset.uri)).blob(), name);
  } else {
    body.append("file", { uri: asset.uri, type: mime, name });
  }
  body.append("upload_preset", preset);
  const url = "https://api.cloudinary.com/v1_1/" + cloud + "/" + type + "/upload";
  let result;
  if (Platform.OS === "web") {
    const response = await fetch(url, { method: "POST", body });
    result = { ok: response.ok, data: await response.json().catch(() => null) };
  } else {
    result = await postNativeMultipart(url, body);
  }
  if (!result.ok || !result.data?.secure_url) {
    throw new Error("Cloudinary no pudo guardar el archivo. Comprueba su tamaño o formato.");
  }
  return { type, url: result.data.secure_url };
}
