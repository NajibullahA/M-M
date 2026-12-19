export type AccountActionState = {
  status: "idle" | "success" | "error";
  error?: "invalid" | "failed" | "unauthorized" | "confirmedEmailRequired";
};

export const initialAccountActionState: AccountActionState = {
  status: "idle",
};
