import { describe, expect, it } from "vitest";

import {
  canAccessAdmin,
  canAccessBranch,
  canManageBranchContent,
  canManageOwnersOnly,
  validateBranchSelection,
} from "./permissions";

describe("admin permissions", () => {
  it("keeps owner-only management away from managers and customers", () => {
    expect(canManageOwnersOnly("owner")).toBe(true);
    expect(canManageOwnersOnly("manager")).toBe(false);
    expect(canAccessAdmin("customer")).toBe(false);
    expect(canAccessAdmin("manager")).toBe(true);
  });

  it("limits managers to their assigned branches", () => {
    expect(canAccessBranch("manager", ["branch-a"], "branch-a")).toBe(true);
    expect(canAccessBranch("manager", ["branch-a"], "branch-b")).toBe(false);
    expect(validateBranchSelection("manager", ["branch-a"], "branch-b")).toBe(
      "branch-a",
    );
  });

  it("applies branch permissions to category image ownership", () => {
    expect(
      canManageBranchContent("manager", ["location-a"], "location-a"),
    ).toBe(true);
    expect(
      canManageBranchContent("manager", ["location-a"], "location-b"),
    ).toBe(false);
    expect(canManageBranchContent("owner", [], "location-b")).toBe(true);
    expect(
      canManageBranchContent("customer", ["location-a"], "location-a"),
    ).toBe(false);
  });

  it("allows owners to select every branch or all branches", () => {
    expect(canAccessBranch("owner", [], "branch-b")).toBe(true);
    expect(validateBranchSelection("owner", ["branch-b"], "all")).toBe("all");
    expect(validateBranchSelection("owner", ["branch-b"], "branch-b")).toBe(
      "branch-b",
    );
    expect(validateBranchSelection("owner", ["branch-b"], "made-up")).toBe(
      "all",
    );
  });

  it("does not trust an all-branches value for managers", () => {
    expect(validateBranchSelection("manager", ["branch-a"], "all")).toBe(
      "branch-a",
    );
  });
});
