import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
} from "@whiskeysockets/baileys";
import qrcode from "qrcode-terminal";
import fs from "fs";
import sharp from "sharp";

async function connectBot() {
  // 📁 Guarda la sesión del bot (para no escanear siempre)
  const { state, saveCreds } = await useMultiFileAuthState("./auth_info");

  // 🔄 Obtiene la versión más reciente de WhatsApp Web
  const { version } = await fetchLatestBaileysVersion();

  // 🤖 Crea la conexión del bot
  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
  });

  // 📱 Muestra el QR en consola
  sock.ev.on("connection.update", (update) => {
    const { connection, qr, lastDisconnect } = update;

    if (qr) {
      console.log(
        "📲 Escanea este código QR con tu WhatsApp para conectar el bot:"
      );
      qrcode.generate(qr, { small: true });
    }

    if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode;
      if (reason !== DisconnectReason.loggedOut) {
        console.log("⚠️ Conexión cerrada, reconectando...");
        connectBot();
      } else {
        console.log(
          "❌ Sesión cerrada. Borra la carpeta 'auth_info' y vuelve a escanear el QR."
        );
      }
    } else if (connection === "open") {
      console.log("✅ Bot conectado correctamente a WhatsApp!");
    }
  });

  // 💾 Guarda las credenciales
  sock.ev.on("creds.update", saveCreds);

  // 🧩 Convierte imágenes en stickers
  sock.ev.on("messages.upsert", async (m) => {
    const msg = m.messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const sender = msg.key.remoteJid;

    // Si el mensaje contiene una imagen
    if (msg.message.imageMessage) {
      console.log("📸 Imagen recibida. Creando sticker...");

      try {
        // 🔽 Descarga la imagen (nuevo método Baileys)
        const buffer = await downloadMediaMessage(
          msg,
          "buffer",
          {},
          { logger: sock.logger }
        );

        const stickerPath = `./sticker_${Date.now()}.webp`;

        // 🧠 Convierte la imagen a formato sticker (webp)
        await sharp(buffer)
          .resize(512, 512)
          .webp({ lossless: true })
          .toFile(stickerPath);

        // 📤 Envía el sticker al usuario
        await sock.sendMessage(sender, {
          sticker: fs.readFileSync(stickerPath),
        });
        console.log("✅ Sticker enviado correctamente!");

        // 🧹 Limpia el archivo temporal
        fs.unlinkSync(stickerPath);
      } catch (err) {
        console.error("❌ Error al procesar la imagen:", err);
      }
    }
  });
}

connectBot();
