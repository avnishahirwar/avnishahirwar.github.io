const PREVIEW_HOST_PATTERN =
  /^(?:deploy-preview-[0-9]+|[a-z0-9-]+)--avnishahirwar\.netlify\.app$/i;

export default async function redirectPreviewHosts(request) {
  const requestUrl = new URL(request.url);

  // Only redirect this project's Netlify deploy-preview and branch-deploy hosts.
  // Production and unrelated Netlify hosts continue normally.
  if (!PREVIEW_HOST_PATTERN.test(requestUrl.hostname)) {
    return;
  }

  requestUrl.protocol = "https:";
  requestUrl.hostname = "friendlycalculator.in";
  requestUrl.port = "";

  return Response.redirect(requestUrl.toString(), 301);
}

export const config = {
  path: "/*",
  header: {
    host: "^(?:deploy-preview-[0-9]+|[a-z0-9-]+)--avnishahirwar\\.netlify\\.app$",
  },
};
