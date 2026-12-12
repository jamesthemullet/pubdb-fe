import { createApiProxyHandler } from "../../../utils/proxyHandler";

export const GET = createApiProxyHandler("/auth/me/saved-searches", {
  forwardAuth: true,
  includeApiKey: false,
});

export const POST = createApiProxyHandler("/auth/me/saved-searches", {
  forwardAuth: true,
  includeApiKey: false,
  method: "POST",
  forwardBody: true,
});
