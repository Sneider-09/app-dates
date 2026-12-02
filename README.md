# Elytra

Aplicación de pareja en español para Android, iOS y web, hecha con React Native y Expo SDK 57. La interfaz combina superficies crema, bloques morados con base en **#4c007d** y acentos miel en una proporción visual 60/30/10.

**Panal** es la sección donde la pareja gestiona su vínculo e invitaciones. Los SVG maestros de Elytra y sus criterios de uso están en el [sistema de diseño](DESIGN.md).

## Puesta en marcha

1. Ejecuta `npm install` dentro de esta carpeta.
2. Copia `.env.example` como `.env`. En tu proyecto de Firebase, registra una app web y copia sus valores a las variables `EXPO_PUBLIC_FIREBASE_*`.
3. En Firebase Authentication habilita **Correo electrónico/contraseña**. Crea una base de Cloud Firestore y publica las reglas incluidas con `firebase deploy --only firestore:rules --project TU_PROJECT_ID` usando Firebase CLI.
4. En Cloudinary crea un preset **unsigned** y copia su nombre y el nombre de la nube a `.env`. El preset debe permitir los formatos de foto y video que quieras aceptar. No pongas el secreto de Cloudinary en las variables `EXPO_PUBLIC_*`.
5. Inicia Expo con `npm start` o abre la versión web con `npm run web`.

La app abre su portada aunque Firebase aún no esté configurado. El registro y el inicio de sesión requieren un proyecto configurado. Firestore almacena perfiles, invitaciones, relaciones, citas y reseñas. Cloudinary almacena los archivos multimedia y Firestore guarda sus enlaces. El preset sin firma está pensado para desarrollo y pruebas. Los enlaces de entrega estándar de Cloudinary son accesibles para quien los tenga. Para multimedia privada en producción se necesita un backend que autorice las subidas y emita enlaces de entrega protegidos.

## Prueba con dos cuentas

1. Registra dos cuentas en dos sesiones distintas. Completa los perfiles y guarda un cumpleaños.
2. En **Panal**, copia el código de la cuenta B y úsalo desde la cuenta A. Comprueba el estado en **Enviadas** y **Por responder**. En B, acepta la invitación y comprueba que ambas cuentas ven el mismo panal.
3. Edita el apodo de la relación, el aniversario y los apodos personales. Comprueba la sincronización en ambas sesiones.
4. Crea una cita y edita su actividad, lugar, fecha u hora. Completa una cita y cancela otra desde el detalle. Ambas aparecen bajo sus estados en **Citas**.
5. Escribe una reseña desde cada cuenta, con una calificación de uno a cinco corazones. Agrega fotos o videos y comprueba que ambas reseñas se actualizan en la otra sesión. Puedes editar tu propia reseña.
6. Comprueba con una tercera cuenta que no puede leer las citas ni las reseñas del panal. Las reglas de Firestore limitan esos datos a los dos miembros.

## Referencias

- [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)
- [Transacciones de Cloud Firestore](https://firebase.google.com/docs/firestore/manage-data/transactions)
- [Subida de imágenes y videos a Cloudinary desde React Native](https://cloudinary.com/documentation/react_native_image_and_video_upload)
