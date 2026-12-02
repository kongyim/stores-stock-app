"use client";

import { Alert, Button } from "@mui/material";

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
    <div className="mt-5 [&_p]:text-[0.875rem]">
      {active && !confirming ? (
        <Button
          variant="outlined"
          color="error"
          onClick={() => setConfirming(true)}
        >
          Deactivate product
        </Button>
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
          <div className="mt-[14px] flex flex-wrap gap-[10px]">
            {active && (
              <Button
                type="button"
                variant="outlined"
                disabled={pending}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              variant={active ? "outlined" : "contained"}
              color={active ? "error" : "primary"}
              disabled={pending}
            >
              {pending
                ? "Updating…"
                : active
                  ? "Confirm deactivation"
                  : "Reactivate product"}
            </Button>
          </div>
        </form>
      )}
      {state.message && (
        <Alert severity="error" role="alert" sx={{ mb: 3 }}>
          {state.message}
        </Alert>
      )}
    </div>
  );
}
