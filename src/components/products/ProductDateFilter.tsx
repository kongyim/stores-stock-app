"use client";

import { useState } from "react";
import { Box, Stack, TextField, Typography } from "@mui/material";

type ProductDateFilterProps = {
  name: "created_at" | "updated_at";
  label: string;
  value: string;
};

export default function ProductDateFilter({
  name,
  label,
  value,
}: ProductDateFilterProps) {
  const [from, setFrom] = useState(value.split(",")[0] ?? "");
  const [to, setTo] = useState(value.split(",")[1] ?? "");

  return (
    <Box component="fieldset" sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
      <Typography component="legend" variant="body2" sx={{ mb: 1 }}>
        {label}
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <TextField
          label={`${label} from`}
          type="date"
          size="small"
          fullWidth
          value={from.slice(0, 10)}
          onChange={(event) => setFrom(event.target.value)}
          required={Boolean(to)}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: {
              max: to ? to.slice(0, 10) : undefined,
              "aria-describedby": `${name}-help`,
            },
          }}
        />
        <TextField
          label={`${label} to`}
          type="date"
          size="small"
          fullWidth
          value={to.slice(0, 10)}
          onChange={(event) => setTo(event.target.value)}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: {
              min: from ? from.slice(0, 10) : undefined,
              "aria-describedby": `${name}-help`,
            },
          }}
        />
      </Stack>
      <input
        type="hidden"
        name={name}
        value={from ? [from, to].filter(Boolean).join(",") : ""}
      />
      <Typography
        id={`${name}-help`}
        variant="caption"
        color="text.secondary"
        component="p"
        sx={{ mt: 0.5 }}
      >
        From only: on or after. Add To for a range. Date bounds use midnight
        UTC.
      </Typography>
    </Box>
  );
}
