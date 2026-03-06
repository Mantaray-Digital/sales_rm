import { httpRouter } from "convex/server";
import { auth } from "./auth";
import { creemWebhook } from "./billing/webhookHandler";

const http = httpRouter();

http.route({
  path: "/webhooks/creem",
  method: "POST",
  handler: creemWebhook,
});

auth.addHttpRoutes(http);

export default http;
