import { handleRequest } from "../../lib/router.mjs";

export default async function api(request, context) {
  return handleRequest(request, context);
}

export const config = {
  path: "/api/*"
};
