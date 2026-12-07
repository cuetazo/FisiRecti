'use client';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';

const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: 'light',
    primary: { main: '#173e5f', dark: '#102d47', light: '#dce7f0' },
    secondary: { main: '#8a263a', dark: '#6f1d2e', light: '#f2e4e8' },
    background: { default: '#f4f6f8', paper: '#ffffff' },
    text: { primary: '#1a2d3d', secondary: '#607182' },
    divider: '#dce3e9',
    success: { main: '#19704f' },
    warning: { main: '#a76816' },
    error: { main: '#ae3444' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'Inter, "Segoe UI", Arial, sans-serif',
    button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
    h1: { fontWeight: 650 }, h2: { fontWeight: 650 }, h3: { fontWeight: 650 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 8, minHeight: 40, boxShadow: 'none' }, contained: { boxShadow: 'none' } } },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 12 } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 9 } } },
    MuiTableCell: { styleOverrides: { head: { color: '#607182', fontSize: 11, fontWeight: 700, letterSpacing: '.05em' } } },
  },
});

export function AppProviders({ children }) {
  return <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>;
}
