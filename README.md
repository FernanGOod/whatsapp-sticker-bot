# WhatsApp Sticker Bot

Bot de WhatsApp que convierte automáticamente las imágenes recibidas en stickers WebP de 512 × 512 píxeles.

## Tecnologías

- JavaScript
- Node.js
- Baileys
- Sharp
- qrcode-terminal

## Requisitos

- Node.js 18 o superior
- npm
- Una cuenta de WhatsApp para vincular el bot

## Instalación

```bash
git clone https://github.com/FernanGOod/whatsapp-sticker-bot.git
cd whatsapp-sticker-bot
npm install
npm start
```

Al iniciar, escanea el código QR desde **WhatsApp > Dispositivos vinculados > Vincular un dispositivo**. Después, envía una imagen al número conectado y el bot responderá con el sticker.

## Seguridad

La carpeta `auth_info` guarda la sesión de WhatsApp. Está excluida del repositorio y nunca debe compartirse.

## Demo pendiente

Falta una captura donde se vea la imagen enviada, el sticker recibido y la terminal con la conexión activa. La captura puede guardarse como `docs/demo.png`.

## Estado

Versión funcional inicial. Las próximas mejoras previstas son comandos configurables, validación de tamaños y pruebas automatizadas.
