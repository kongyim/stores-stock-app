import { Button } from "@mui/material";
import NextLink from "@/components/NextLink";
import EmptyState from "@/components/ui/EmptyState";

export default function NotFound() {
  return (
    <EmptyState
      title="Product not found"
      description="The product may no longer exist, or the link is incorrect."
      eyebrow="NOT FOUND"
    >
      <Button component={NextLink} variant="contained" href="/">
        Back to stock
      </Button>
    </EmptyState>
  );
}
