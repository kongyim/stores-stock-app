import NextLink from "@/components/NextLink";
import { Alert, AlertTitle, Button } from "@mui/material";

type ProductLoadErrorProps = {
  retryHref: string;
};

export default function ProductLoadError({ retryHref }: ProductLoadErrorProps) {
  return (
    <Alert
      severity="error"
      action={
        <Button
          component={NextLink}
          href={retryHref}
          color="inherit"
          size="small"
        >
          Try again
        </Button>
      }
    >
      <AlertTitle>Stock is temporarily unavailable</AlertTitle>
      We couldn’t load products. Please try again shortly.
    </Alert>
  );
}
