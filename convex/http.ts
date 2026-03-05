import { httpRouter } from "convex/server";
import { creemWebhook } from "./billing/webhookHandler";

const http = httpRouter();

http.route({
  path: "/webhooks/creem",
  method: "POST",
  handler: creemWebhook,
});

export default http;
