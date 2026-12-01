"use client";

import { useActionState, useState } from "react";
import {
  changeProductStatus,
  type ProductActionState,
} from "@/app/products/actions";

export default function ProductStatus({
  id,
  active,
}: {
  id: number;
  active: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(
    changeProductStatus.bind(null, id, !active),
    {} as ProductActionState,
  );
  return (
    <div className="status-action">
      {active && !confirming ? (
        <button className="button danger" onClick={() => setConfirming(true)}>
          Deactivate product
        </button>
      ) : (
        <form action={action}>
          {active && (
            <>
              <p>
                This removes the product from active stock. Its details are
                kept, and you can reactivate it later.
              </p>
              <input type="hidden" name="confirm" value="yes" />
            </>
          )}
          <div className="inline-actions">
            {active && (
              <button
                type="button"
                className="button secondary"
                disabled={pending}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </button>
            )}
            <button
              className={`button ${active ? "danger" : "primary"}`}
              disabled={pending}
            >
              {pending
                ? "Updating…"
                : active
                  ? "Confirm deactivation"
                  : "Reactivate product"}
            </button>
          </div>
        </form>
      )}
      {state.message && (
        <p className="notice error" role="alert">
          {state.message}
        </p>
      )}
    </div>
  );
}
