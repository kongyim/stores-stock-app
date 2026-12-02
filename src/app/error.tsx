"use client";

import { Button } from "@mui/material";
import EmptyState from "@/components/ui/EmptyState";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <EmptyState
      title="Something went wrong"
      description="We couldn’t complete that request. Please refresh and try again."
      role="alert"
    >
      <Button variant="contained" onClick={retry}>
        Try again
      </Button>
    </EmptyState>
  );
}
