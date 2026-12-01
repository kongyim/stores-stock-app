"use client";

import { Box, Button, Stack, TextField } from "@mui/material";

import ProductDateFilter from "./ProductDateFilter";

import type { StockFilterValues } from "@/lib/stock-filters";

export default function ProductFilters({
  values,
}: {
  values: StockFilterValues;
}) {
  const { name, status } = values;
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
      </Stack>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
          },
          gap: 2,
          mt: 2,
        }}
      >
        <TextField
          name="price"
          label="Price"
          defaultValue={values.price}
          size="small"
          placeholder="3.50 or 3,10"
          helperText="Minimum price, or inclusive min,max"
        />
        <TextField
          name="quantity"
          label="Quantity"
          defaultValue={values.quantity}
          size="small"
          placeholder="0 or 0,20"
          helperText="Minimum stock, or inclusive min,max"
        />
        <ProductDateFilter
          name="created_at"
          label="Created at"
          value={values.created_at}
        />
        <ProductDateFilter
          name="updated_at"
          label="Updated at"
          value={values.updated_at}
        />
      </Box>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
          },
          gap: 2,
          mt: 2,
        }}
      >
        <Button type="submit" variant="contained">
          Apply
        </Button>

        {/* Reload even when already on / so unsaved fields and date state reset. */}
        <Button component="a" href="/" variant="text">
          Clear
        </Button>
      </Box>
    </Box>
  );
}
