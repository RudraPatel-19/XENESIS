import type { Role, Settings } from "@/types/xenesis";

export function routeAccess(
  pathname: string,
  role: Role | undefined,
  settings: Settings,
) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/admin-access") return role === "admin" ? "/admin" : "allow";
  const adminRoute = path === "/admin" || path.startsWith("/admin/");
  if (!settings.isSiteLive && !(adminRoute && role === "admin"))
    return "maintenance";
  if (path === "/") return role ? "/" + role : "/login";
  if (!role && path !== "/login" && path !== "/register") return "/login";
  return "allow";
}
