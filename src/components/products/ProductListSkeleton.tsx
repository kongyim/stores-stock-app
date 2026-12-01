import { Box, Paper, Skeleton, Stack } from "@mui/material";

export default function ProductListSkeleton() {
  return (
    <Stack
      spacing={3}
      role="status"
      aria-label="Loading stock"
      aria-busy="true"
    >
      <Box>
        <Skeleton variant="text" width={150} />
        <Skeleton variant="text" width={220} height={56} />
        <Skeleton variant="text" width="60%" />
      </Box>

      <Stack direction="row" spacing={2}>
        <Skeleton variant="rounded" height={40} sx={{ flex: 1 }} />

        <Skeleton variant="rounded" width={160} height={40} />

        <Skeleton variant="rounded" width={80} height={40} />
      </Stack>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          <Skeleton variant="text" width={140} />

          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} variant="rounded" height={48} />
          ))}
        </Stack>
      </Paper>
    </Stack>
  );
}
