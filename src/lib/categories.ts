import { BookOpen, Calendar, PartyPopper, FileText, AlertTriangle, type LucideIcon } from "lucide-react";

export type Category = "exams" | "events" | "holidays" | "circulars" | "emergency";

export const CATEGORIES: { value: Category; label: string; icon: LucideIcon; color: string; bg: string }[] = [
  { value: "exams",     label: "Exams",     icon: BookOpen,       color: "text-cat-exams",     bg: "bg-cat-exams/10" },
  { value: "events",    label: "Events",    icon: Calendar,       color: "text-cat-events",    bg: "bg-cat-events/10" },
  { value: "holidays",  label: "Holidays",  icon: PartyPopper,    color: "text-cat-holidays",  bg: "bg-cat-holidays/10" },
  { value: "circulars", label: "Circulars", icon: FileText,       color: "text-cat-circulars", bg: "bg-cat-circulars/10" },
  { value: "emergency", label: "Emergency", icon: AlertTriangle,  color: "text-cat-emergency", bg: "bg-cat-emergency/10" },
];

export const catMeta = (c: Category) => CATEGORIES.find((x) => x.value === c)!;

export type Audience = "all" | "grade_11" | "grade_12";

export const AUDIENCES: { value: Audience; label: string; short: string }[] = [
  { value: "all",      label: "All Students", short: "All" },
  { value: "grade_11", label: "Grade 11",     short: "Grade 11" },
  { value: "grade_12", label: "Grade 12",     short: "Grade 12" },
];

export const audienceLabel = (a: Audience) => AUDIENCES.find((x) => x.value === a)?.label ?? "All Students";
