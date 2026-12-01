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

const priceFormatter = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
});

export default function ProductTable({
  products,
  name,
  status,
}: ProductTableProps) {
  const title =
    status === "false"
      ? "Inactive stock"
      : status === "both"
        ? "All stock"
        : "Active stock";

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
          <Table aria-label="Stock products">
            <TableHead>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell align="right">Unit price</TableCell>
                <TableCell align="right">In stock</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {products.map((product) => (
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
                          component="h1"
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
