import Paper from "@mui/material/Paper";
import type { ReactNode } from "react";

export default function Panel({ children }: { children: ReactNode }) {
  return (
    <Paper
      component="section"
      variant="outlined"
      sx={{
        overflow: "hidden",
        borderRadius: 3,
        p: "26px",
        "@media (max-width:700px)": { p: "20px" },
      }}
    >
      {children}
    </Paper>
  );
}
