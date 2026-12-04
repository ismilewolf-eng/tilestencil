import type { ReactNode } from "react";
import { OfficeSheetApp } from "@/components/OfficeSheetApp";

const copy = {
  "eyebrow": "FREE NAME BADGE TEMPLATE",
  "title": "Avery 5395 name badge template",
  "intro": "Paste an attendee list from Excel, Google Sheets, or a CSV file and download a PDF lined up for Avery 5395 adhesive name badges (2-1/3 × 3-3/8 in, 8 per US Letter sheet). Add optional check-in QR codes and an event header. No mail merge, no sign-up.",
  "privacyTitle": "Your guest list stays on your computer",
  "privacyCopy": "Badges and QR codes are built in your browser. Nothing you paste is uploaded.",
  "sample": "Elena Morales\tProduct Lead\tNorthwind Labs\thttps://example.com/checkin/101\nDavid Okafor\tOperations Director\tHarbor Health\thttps://example.com/checkin/102\nHannah Lindqvist\tSpeaker\tNordic Design Co.\thttps://example.com/checkin/103\nMarcus Chen\tAccount Manager\tCedar & Pine\thttps://example.com/checkin/104"
};

export function NameBadgeApp({ children }: { children?: ReactNode }) {
  return <OfficeSheetApp model="5395" copy={copy}>{children}</OfficeSheetApp>;
}
