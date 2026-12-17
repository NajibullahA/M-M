"use client";

import { useActionState, useState } from "react";

import { removeManagerAction, saveManagerAction } from "@/actions/admin-staff";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { initialAdminActionState } from "@/lib/admin/branch-schema";
import { staffInviteSchema } from "@/lib/admin/staff-schema";
import { de } from "@/messages/de";

type Location = { id: string; name: string };
type Manager = {
  id: string;
  fullName: string | null;
  email: string;
  locationIds: string[];
};

function RemoveManagerForm({ userId }: { userId: string }) {
  return (
    <form
      action={removeManagerAction.bind(null, userId)}
      onSubmit={(event) => {
        if (!window.confirm(de.admin.staff.removeConfirm))
          event.preventDefault();
      }}
    >
      <Button type="submit" variant="danger">
        {de.admin.staff.remove}
      </Button>
    </form>
  );
}

export function StaffManager({
  locations,
  managers,
}: {
  locations: Location[];
  managers: Manager[];
}) {
  const [state, action, pending] = useActionState(
    saveManagerAction,
    initialAdminActionState,
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  return (
    <div className="mt-6 grid gap-6">
      <Card>
        <h2 className="font-display text-3xl">{de.admin.staff.invite}</h2>
        <form
          action={action}
          noValidate
          className="mt-5 grid gap-5"
          onSubmit={(event) => {
            const formData = new FormData(event.currentTarget);
            const parsed = staffInviteSchema.safeParse({
              email: formData.get("email"),
              locationIds: formData.getAll("locationIds"),
            });
            if (parsed.success) return setErrors({});
            event.preventDefault();
            const next = parsed.error.flatten().fieldErrors;
            setErrors(next);
            const first = Object.keys(next)[0];
            event.currentTarget
              .querySelector<HTMLElement>(`[name="${first}"]`)
              ?.focus();
          }}
        >
          <Input
            name="email"
            type="email"
            label={de.admin.staff.email}
            required
            error={errors.email?.[0] ?? state.fieldErrors?.email?.[0]}
          />
          <fieldset>
            <legend className="text-sm font-bold">
              {de.admin.staff.branches}
            </legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {locations.map((location) => (
                <label
                  key={location.id}
                  className="border-charcoal/10 flex items-center gap-3 rounded-xl border p-3 text-sm font-bold"
                >
                  <input
                    type="checkbox"
                    name="locationIds"
                    value={location.id}
                    className="accent-ember size-4"
                  />
                  {location.name}
                </label>
              ))}
            </div>
          </fieldset>
          {errors.locationIds?.[0] && (
            <p className="text-ember-dark text-sm" role="alert">
              {de.validation.required}
            </p>
          )}
          {state.message && (
            <p
              role={state.status === "error" ? "alert" : "status"}
              className={
                state.status === "error"
                  ? "text-ember-dark font-bold"
                  : "text-leaf font-bold"
              }
            >
              {state.message}
            </p>
          )}
          <Button type="submit" disabled={pending} className="w-fit">
            {pending ? de.admin.staff.submitting : de.admin.staff.submit}
          </Button>
        </form>
      </Card>

      <div className="grid gap-4">
        {managers.length === 0 && <Card>{de.admin.staff.empty}</Card>}
        {managers.map((manager) => (
          <Card
            key={manager.id}
            className="flex flex-wrap items-start justify-between gap-4"
          >
            <div>
              <h2 className="font-black">
                {manager.fullName || de.admin.staff.pendingName}
              </h2>
              <p className="text-charcoal/55 text-sm">{manager.email}</p>
              <p className="mt-2 text-sm">
                {locations
                  .filter(({ id }) => manager.locationIds.includes(id))
                  .map(({ name }) => name)
                  .join(", ")}
              </p>
            </div>
            <RemoveManagerForm userId={manager.id} />
          </Card>
        ))}
      </div>
    </div>
  );
}
