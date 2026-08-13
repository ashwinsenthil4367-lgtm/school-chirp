import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { ClipboardCheck, BarChart3 } from "lucide-react";

export const Route = createFileRoute("/_admin/admin/attendance")({
  component: AttendanceLayout,
});

const tabs = [
  { to: "/admin/attendance", label: "Mark", icon: ClipboardCheck, exact: true },
  { to: "/admin/attendance/reports", label: "Reports", icon: BarChart3 },
];

function AttendanceLayout() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Attendance</h1>
          <p className="text-sm text-muted-foreground">Mark daily attendance and view class-wise reports.</p>
        </div>
        <div className="flex gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = t.exact ? path === t.to : path.startsWith(t.to);
            return (
              <Link key={t.to} to={t.to} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent"}`}>
                <Icon className="h-4 w-4" /> {t.label}
              </Link>
            );
          })}
        </div>
      </div>
      <Outlet />
    </div>
  );
}
