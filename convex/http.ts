import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { auth } from "./auth";
import { creemWebhook } from "./billing/webhookHandler";
import {
  handleOperatingLayerExport,
  handleOperatingLayerHealth,
} from "./integrations/operatingLayerHttp";

const http = httpRouter();

http.route({
  path: "/webhooks/creem",
  method: "POST",
  handler: creemWebhook,
});

http.route({
  pathPrefix: "/integrations/operating-layer/export/",
  method: "GET",
  handler: httpAction(handleOperatingLayerExport),
});

http.route({
  path: "/integrations/operating-layer/health",
  method: "GET",
  handler: httpAction(handleOperatingLayerHealth),
});

auth.addHttpRoutes(http);

export default http;
