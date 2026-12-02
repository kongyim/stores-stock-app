"use client";

import { useMemo, useState } from "react";
import NextLink from "@/components/NextLink";
import {
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
} from "@mui/material";

import type { Product } from "@/services/ProductService";
import ProductStatus from "./ProductStatus";
import ProductEmptyState from "./ProductEmptyState";
import ProductPreview from "./ProductPreview";

type ProductTableProps = {
  products: Product[];
  name: string;
  status: string;
};

type SortField = "name" | "price" | "quantity" | "is_active";

type SortDirection = "asc" | "desc";

const sortableColumns: {
  field: SortField;
  label: string;
  align: "left" | "right";
}[] = [
  { field: "name", label: "Product", align: "left" },
  { field: "price", label: "Unit price", align: "right" },
  { field: "quantity", label: "In stock", align: "right" },
  { field: "is_active", label: "Status", align: "left" },
];

const priceFormatter = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
});

export default function ProductTable({
  products,
  name,
  status,
}: ProductTableProps) {
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const title =
    status === "false"
      ? "Inactive stock"
      : status === "both"
        ? "All stock"
        : "Active stock";

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  }

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      let comparison: number;

      switch (sortField) {
        case "name":
          comparison = a.name.localeCompare(b.name, "en-GB");
          break;

        case "price":
          comparison = a.price - b.price;
          break;

        case "quantity":
          comparison = a.quantity - b.quantity;
          break;

        case "is_active":
          comparison = Number(a.is_active) - Number(b.is_active);
          break;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [products, sortField, sortDirection]);

  return (
    <Paper variant="outlined">
      <Stack
        direction="row"
        sx={{
          justifyContent: "space-between",
          alignItems: "center",
          p: 2,
        }}
      >
        <Typography variant="h6" component="h2">
          {title}
        </Typography>

        <Typography variant="h6" color="text.secondary">
          ({products.length} {products.length === 1 ? "product" : "products"})
        </Typography>
      </Stack>

      {products.length === 0 ? (
        <ProductEmptyState name={name} status={status} />
      ) : (
        <TableContainer>
          <Table aria-label="Stock products" sx={{ minWidth: 610 }}>
            <TableHead>
              <TableRow>
                {sortableColumns.map(({ field, label, align }) => (
                  <TableCell
                    key={field}
                    align={align}
                    sortDirection={sortField === field ? sortDirection : false}
                  >
                    <TableSortLabel
                      active={sortField === field}
                      direction={sortField === field ? sortDirection : "asc"}
                      onClick={() => handleSort(field)}
                    >
                      {label}
                    </TableSortLabel>
                  </TableCell>
                ))}

                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {sortedProducts.map((product) => (
                <TableRow key={product.id} hover>
                  <TableCell component="th" scope="row">
                    <Stack
                      direction="row"
                      spacing={2}
                      sx={{ alignItems: "center" }}
                    >
                      <ProductPreview
                        name={product.name}
                        imageUrls={product.image_urls}
                      />

                      <Box>
                        <Button
                          component={NextLink}
                          href={`/products/${product.id}`}
                          sx={{
                            p: 0,
                            textTransform: "none",
                            justifyContent: "flex-start",
                          }}
                        >
                          {product.name}
                        </Button>

                        <Typography
                          variant="h6"
                          component="p"
                          sx={{ fontWeight: 600 }}
                        >
                          #{product.id}
                        </Typography>
                      </Box>
                    </Stack>
                  </TableCell>

                  <TableCell align="right">
                    {priceFormatter.format(product.price)}
                  </TableCell>

                  <TableCell align="right">
                    <Typography
                      sx={{ fontWeight: 600 }}
                      color={
                        product.quantity === 0 ? "error.main" : "text.primary"
                      }
                    >
                      {product.quantity}
                    </Typography>

                    {product.quantity === 0 && (
                      <Typography variant="caption" color="error.main">
                        Out of stock
                      </Typography>
                    )}
                  </TableCell>

                  <TableCell>
                    <ProductStatus isActive={product.is_active} />
                  </TableCell>

                  <TableCell align="right">
                    <Button
                      component={NextLink}
                      href={`/products/${product.id}`}
                      size="small"
                      aria-label={`View ${product.name}`}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary">
          Unit prices are shown as recorded. No currency is specified by the
          stock API.
        </Typography>
      </Box>
    </Paper>
  );
}
