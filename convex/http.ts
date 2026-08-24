import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { auth } from "./auth";
import { creemWebhook } from "./billing/webhookHandler";
import {
  handleOperatingLayerExport,
  handleOperatingLayerHealth,
} from "./integrations/operatingLayerHttp";
import {
  handleRequestCode,
  handleVerifyCode,
} from "./integrations/quotesAuthHttp";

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

// Identity for the Plato quotation builder, which keeps no user list of its
// own. Bearer-authenticated with QUOTES_AUTH_SHARED_SECRET.
http.route({
  path: "/integrations/quotes-auth/request-code",
  method: "POST",
  handler: httpAction(handleRequestCode),
});

http.route({
  path: "/integrations/quotes-auth/verify",
  method: "POST",
  handler: httpAction(handleVerifyCode),
});

auth.addHttpRoutes(http);

export default http;
