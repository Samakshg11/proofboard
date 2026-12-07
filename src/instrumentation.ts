type RequestInfo = { path?: string; method?: string };
type ContextInfo = { routerKind?: string; routePath?: string; routeType?: string };

export async function onRequestError(
  error: Error,
  request: RequestInfo,
  context: ContextInfo,
) {
  console.error("[server-error]", {
    message: error.message.slice(0, 500),
    path: request.path,
    method: request.method,
    routerKind: context.routerKind,
    routePath: context.routePath,
    routeType: context.routeType,
  });
}
