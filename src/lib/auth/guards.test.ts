import { describe, expect, it } from "vitest";

import { canAccessRoute, getRouteAccess, isSafeRedirectPath } from "./guards";

describe("role guards", () => {
  it("keeps public menu and checkout routes public", () => {
    expect(getRouteAccess("/menu")).toBe("public");
    expect(getRouteAccess("/checkout/address")).toBe("public");
    expect(canAccessRoute("public", null)).toBe(true);
  });

  it("requires authentication for account routes", () => {
    expect(getRouteAccess("/account/orders")).toBe("authenticated");
    expect(canAccessRoute("authenticated", null)).toBe(false);
    expect(canAccessRoute("authenticated", { role: "customer" })).toBe(true);
  });

  it.each(["manager", "owner"] as const)(
    "allows the %s role into admin routes",
    (role) => {
      expect(getRouteAccess("/admin/menu")).toBe("admin");
      expect(canAccessRoute("admin", { role })).toBe(true);
    },
  );

  it("rejects customers and signed-out users from admin routes", () => {
    expect(canAccessRoute("admin", { role: "customer" })).toBe(false);
    expect(canAccessRoute("admin", null)).toBe(false);
  });

  it("allows only internal redirect targets", () => {
    expect(isSafeRedirectPath("/account")).toBe(true);
    expect(isSafeRedirectPath("//example.com")).toBe(false);
    expect(isSafeRedirectPath("/\\example.com")).toBe(false);
    expect(isSafeRedirectPath("https://example.com")).toBe(false);
  });
});
