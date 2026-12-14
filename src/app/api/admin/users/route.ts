import { createApiProxyHandler } from "../../utils/proxyHandler";

export const GET = createApiProxyHandler("/api/v1/admin/users", {
  forwardAuth: true,
  resourceName: "admin users",
});
