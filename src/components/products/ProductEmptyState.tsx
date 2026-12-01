import NextLink from "@/components/NextLink";
import { Button, Stack, Typography } from "@mui/material";

type ProductEmptyStateProps = {
  name: string;
  status: string;
};

export default function ProductEmptyState({
  name,
  status,
}: ProductEmptyStateProps) {
  const hasSearch = Boolean(name);
  const isInactive = status === "false";

  const title = hasSearch
    ? "No matching products"
    : isInactive
      ? "No inactive products"
      : "No products here yet";

  const description = hasSearch
    ? "Try a different name or change the status filter."
    : isInactive
      ? "There are currently no inactive products."
      : "Create a product to start managing your stock.";

  const shouldReset = hasSearch || isInactive;

  return (
    <Stack
      spacing={2}
      sx={{
        alignItems: "center",
        textAlign: "center",
        py: 6,
        px: 2,
      }}
    >
      <Typography variant="h6" component="h3">
        {title}
      </Typography>

      <Typography color="text.secondary">{description}</Typography>

      <Button
        component={NextLink}
        href={shouldReset ? "/" : "/products/new"}
        variant="outlined"
      >
        {shouldReset ? "Clear filters" : "Add a product"}
      </Button>
    </Stack>
  );
}
