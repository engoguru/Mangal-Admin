import { createTheme, alpha } from "@mui/material/styles";

const RED = "#991b1b";

// Temple red & white — shared by every MUI screen in the admin panel
const muiTheme = createTheme({
  palette: {
    primary: { main: RED, light: "#dc2626", dark: "#7f1d1d", contrastText: "#fff" },
    secondary: { main: "#b45309" },
    success: { main: "#15803d" },
    warning: { main: "#d97706" },
    info: { main: "#0369a1" },
    background: { default: "#f7f4f4", paper: "#ffffff" },
    text: { primary: "#1f1414", secondary: "#6b5b5b" },
    divider: alpha(RED, 0.1),
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Mukta", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
    h4: { fontWeight: 700, letterSpacing: "-0.01em" },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    subtitle2: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
    overline: { fontWeight: 700, letterSpacing: "0.12em" },
  },
  components: {
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: "none" },
        outlined: { borderColor: alpha(RED, 0.1) },
      },
    },
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: { root: { borderRadius: 18, borderColor: alpha(RED, 0.1), boxShadow: "0 12px 32px -24px rgba(153,27,27,0.45)" } },
    },
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 12 } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiTooltip: { defaultProps: { arrow: true } },
    MuiTextField: { defaultProps: { size: "small" } },
    MuiSelect: { defaultProps: { size: "small" } },
    MuiAutocomplete: { defaultProps: { size: "small" } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          "&.Mui-selected": { background: `linear-gradient(90deg, ${RED}, #dc2626)`, color: "#fff", "& .MuiListItemIcon-root": { color: "#fff" } },
          "&.Mui-selected:hover": { background: `linear-gradient(90deg, #7f1d1d, ${RED})` },
        },
      },
    },
  },
});

export default muiTheme;
