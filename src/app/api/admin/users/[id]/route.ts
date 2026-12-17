import { createApiProxyHandler } from "../../../utils/proxyHandler";

export function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  return params.then(({ id }) => {
    const handler = createApiProxyHandler(`/api/v1/admin/users/${id}`, {
      forwardAuth: true,
      resourceName: "admin user detail",
    });
    return handler(request);
  });
}
