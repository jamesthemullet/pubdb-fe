import { createApiProxyHandler } from "../../../../utils/proxyHandler";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  const handler = createApiProxyHandler(`/auth/me/saved-searches/${encodeURIComponent(id)}`, {
    forwardAuth: true,
    includeApiKey: false,
    method: "PATCH",
    forwardBody: true,
  });
  return handler(request);
}

export async function DELETE(request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  const handler = createApiProxyHandler(`/auth/me/saved-searches/${encodeURIComponent(id)}`, {
    forwardAuth: true,
    includeApiKey: false,
    method: "DELETE",
  });
  return handler(request);
}
