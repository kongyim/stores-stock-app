"use client";

import Link from "next/link";
import { Box, Button, Stack, TextField } from "@mui/material";

type ProductFiltersProps = {
  name: string;
  status: string;
};

export default function ProductFilters({ name, status }: ProductFiltersProps) {
  return (
    <Box component="form" action="/" method="get">
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          alignItems: { xs: "stretch", sm: "center" },
        }}
      >
        <TextField
          name="name"
          label="Search products"
          type="search"
          defaultValue={name}
          placeholder="Search by product name..."
          size="small"
          fullWidth
        />

        <TextField
          select
          name="status"
          label="Show"
          defaultValue={status}
          size="small"
          slotProps={{
            select: {
              native: true,
            },
          }}
          sx={{ minWidth: 190 }}
        >
          <option value="true">Active products</option>
          <option value="false">Inactive products</option>
          <option value="both">All products</option>
        </TextField>

        <Button type="submit" variant="contained">
          Apply
        </Button>

        <Button component={Link} href="/" variant="text">
          Clear
        </Button>
      </Stack>
    </Box>
  );
}
