// Local workerd compatibility probe; never deployed by the production config.
import { generateRequestDetails, generateVAPIDKeys } from "web-push";
export default {
  async fetch() {
    const vapid = generateVAPIDKeys();
    const device = generateVAPIDKeys();
    const auth = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64url");
    const request = generateRequestDetails({ endpoint: "https://fcm.googleapis.com/fcm/send/local-runtime-check", keys: { p256dh: device.publicKey, auth } }, "Local functional check", {
      vapidDetails: { subject: "mailto:hello@omrudrapackersandmovers.com", publicKey: vapid.publicKey, privateKey: vapid.privateKey }, contentEncoding: "aes128gcm",
    });
    return Response.json({ ready: Boolean(request.body?.length && request.headers.Authorization), bytes: request.body?.length });
  },
};
