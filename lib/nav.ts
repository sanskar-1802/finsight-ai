/** App navigation. Labels are fixed by docs/DESIGN.md; do not rename. */
export const NAV_ITEMS = [
  { slug: "dashboard", label: "Dashboard" },
  { slug: "profile", label: "Business Profile" },
  { slug: "financial-data", label: "Financial Data" },
  { slug: "upload", label: "Upload Documents" },
  { slug: "risk-assessment", label: "Risk Assessment" },
  { slug: "risk-explanation", label: "Risk Explanation" },
  { slug: "recommendations", label: "AI Recommendations" },
  { slug: "trends", label: "Financial Trends" },
  { slug: "reports", label: "Reports" },
  { slug: "settings", label: "Settings" },
] as const;

export type NavSlug = (typeof NAV_ITEMS)[number]["slug"];
