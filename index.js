import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  downloadMediaMessage,
} from "@whiskeysockets/baileys";
import qrcode from "qrcode-terminal";
import { readFile, unlink } from "node:fs/promises";
import sharp from "sharp";

const AUTH_DIRECTORY = "./auth_info";
const STICKER_SIZE = 512;

async function createSticker(imageBuffer, outputPath) {
  await sharp(imageBuffer)
    .resize(STICKER_SIZE, STICKER_SIZE, { fit: "contain" })
    .webp({ lossless: true })
    .toFile(outputPath);
}

async function connectBot() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIRECTORY);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
  });

  sock.ev.on("connection.update", ({ connection, qr, lastDisconnect }) => {
    if (qr) {
      console.log("Escanea este código QR desde Dispositivos vinculados:");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "open") {
      console.log("Bot conectado correctamente.");
      return;
    }

    if (connection === "close") {
      const reason = lastDisconnect?.error?.output?.statusCode;

      if (reason === DisconnectReason.loggedOut) {
        console.log("La sesión fue cerrada. Borra auth_info y vuelve a vincularla.");
        return;
      }

      console.log("Conexión cerrada. Intentando reconectar...");
      void connectBot();
    }
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const message = messages[0];

    if (!message?.message || message.key.fromMe) return;
    if (!message.message.imageMessage) return;

    const recipient = message.key.remoteJid;
    if (!recipient) return;

    const stickerPath = `./sticker_${Date.now()}.webp`;

    try {
      const imageBuffer = await downloadMediaMessage(
        message,
        "buffer",
        {},
        { logger: sock.logger }
      );

      await createSticker(imageBuffer, stickerPath);
      const sticker = await readFile(stickerPath);
      await sock.sendMessage(recipient, { sticker });

      console.log("Sticker enviado correctamente.");
    } catch (error) {
      console.error("No se pudo procesar la imagen:", error);
    } finally {
      await unlink(stickerPath).catch(() => {});
    }
  });
}

connectBot().catch((error) => {
  console.error("No se pudo iniciar el bot:", error);
  process.exitCode = 1;
});
