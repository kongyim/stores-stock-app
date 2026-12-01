import NextLink from "@/components/NextLink";
import { Box, Button, Stack, Typography } from "@mui/material";

export default function ProductPageHeading() {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{
        justifyContent: "space-between",
        alignItems: { xs: "flex-start", sm: "center" },
      }}
    >
      <Box>
        <Typography variant="overline" color="text.secondary">
          Stores department
        </Typography>

        <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
          Stock room
        </Typography>

        <Typography color="text.secondary">
          Find what you need. Keep your stock up to date.
        </Typography>
      </Box>

      <Button
        component={NextLink}
        href="/products/new"
        variant="contained"
        size="small"
        sx={{ textTransform: "none" }}
      >
        + New product
      </Button>
    </Stack>
  );
}
