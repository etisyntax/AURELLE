// Shared by middleware and server guards. No secrets here.
export type AppRole = "customer" | "staff" | "admin";

// Which roles may open each protected area. Matching is by path prefix.
export const AREA_ACCESS: { prefix: string; roles: AppRole[] }[] = [
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/staff", roles: ["staff", "admin"] },
  { prefix: "/account", roles: ["customer", "staff", "admin"] },
];

export function homeFor(role: AppRole) {
  return role === "admin" ? "/admin" : role === "staff" ? "/staff" : "/account";
}

export function rolesFor(pathname: string) {
  return AREA_ACCESS.find((a) => pathname === a.prefix || pathname.startsWith(a.prefix + "/"))?.roles ?? null;
}
