import Chip from "@mui/material/Chip";

type ProductStatusProps = {
  isActive: boolean;
};

export default function ProductStatus({ isActive }: ProductStatusProps) {
  return (
    <Chip
      label={isActive ? "Active" : "Inactive"}
      color={isActive ? "success" : "default"}
      variant={isActive ? "filled" : "outlined"}
      size="small"
    />
  );
}
