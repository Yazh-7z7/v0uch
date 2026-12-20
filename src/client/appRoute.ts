/** Hash routes for the single-page app (keeps the debrief state alive in one React tree). */
export type AppRoute = { name: "home" } | { name: "debrief" } | { name: "visits" } | { name: "visit"; id: string } | { name: "how" };

export function parseRoute(hash: string): AppRoute {
  const path = hash.replace(/^#/, "").replace(/\/+$/, "");
  if (path === "/debrief") return { name: "debrief" };
  if (path === "/visits") return { name: "visits" };
  if (path === "/how-it-works") return { name: "how" };
  const m = /^\/visits\/([\w-]{1,80})$/.exec(path);
  if (m) return { name: "visit", id: m[1]! };
  return { name: "home" };
}

export function routeHash(r: AppRoute): string {
  switch (r.name) {
    case "home":
      return "#/";
    case "debrief":
      return "#/debrief";
    case "visits":
      return "#/visits";
    case "visit":
      return `#/visits/${r.id}`;
    case "how":
      return "#/how-it-works";
  }
}
