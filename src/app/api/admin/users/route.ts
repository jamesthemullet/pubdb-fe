import { createApiProxyHandler } from "../../utils/proxyHandler";

export const GET = createApiProxyHandler("/admin/users", {
  forwardAuth: true,
  resourceName: "admin users",
});
