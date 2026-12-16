import useMediaQuery from "@mui/material/useMediaQuery";

// The app's three layouts: desktop (> 1200px), tablet (768-1200px) and mobile
// (< 768px). Desktop and tablet keep their existing layouts; phones get the
// mobile one. Same breakpoints the pages already use for their tablet mode.
export const MOBILE_QUERY = "(max-width:767px)";
export const COMPACT_QUERY = "(max-width:1200px)";

// Phone-sized screen.
export const useIsMobile = () => useMediaQuery(MOBILE_QUERY);

// Tablet OR phone: pages that already switch to a card/stacked layout on tablets
// use this so phones get that layout too.
export const useIsCompact = () => useMediaQuery(COMPACT_QUERY);
