import type { ReactNode } from "react";
import { OfficeSheetApp } from "@/components/OfficeSheetApp";

const copy = {
  "eyebrow": "FREE FILE FOLDER LABEL TEMPLATE",
  "title": "Avery 5366 file folder label template",
  "intro": "Paste a list of folder titles, client names, or matter numbers from Excel or Google Sheets and print a PDF lined up for Avery 5366 file folder labels (2/3 × 3-7/16 in, 30 per US Letter sheet). Add optional color-coded left stripes for instant filing. No mail merge, no sign-up.",
  "privacyTitle": "Client and case names stay private",
  "privacyCopy": "Built 100% locally in your browser. Ideal for legal, medical, HR, and tax files.",
  "sample": "2026-0142 · HARBOR LOGISTICS\tMaster Service Agreement\tblue\n2026-0143 · OAKRIDGE CLINIC\tInsurance & Compliance\tgreen\n2026-0144 · WHITCOMBE ESTATE\tProbate Filings · 2026\tred\nQ4 PAYROLL & 941 FILINGS\tFY 2026 · Accounting\tamber\nVENDOR CONTRACTS (A–M)\tOperations\tslate\nEMPLOYEE HANDBOOK & HR\tConfidential\tpurple"
};

export function FolderLabelApp({ children }: { children?: ReactNode }) {
  return <OfficeSheetApp model="5366" copy={copy}>{children}</OfficeSheetApp>;
}
