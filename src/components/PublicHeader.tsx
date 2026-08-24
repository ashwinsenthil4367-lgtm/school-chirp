import { Link, useRouterState } from "@tanstack/react-router";
import { GraduationCap, Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

const links = [
  { to: "/", label: "Home" },
  { to: "/notices", label: "Notices" },
  { to: "/calendar", label: "Calendar" },
  { to: "/attendance", label: "Attendance" },
  { to: "/archive", label: "Archive" },
];

export function PublicHeader() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { isAdmin } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">School Notice Board</div>
            <div className="text-[11px] text-muted-foreground">Stay informed, stay ahead</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent ${
                path === l.to ? "bg-accent text-accent-foreground" : "text-muted-foreground"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link to={isAdmin ? "/admin" : "/login"}>
            <Button size="sm" className="ml-2">{isAdmin ? "Dashboard" : "Admin Login"}</Button>
          </Link>
          <Link to="/principal">
            <Button size="sm" variant="outline" className="ml-1">Principal Login</Button>
          </Link>
        </nav>

        <button className="md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-background md:hidden">
          <div className="mx-auto flex max-w-6xl flex-col p-4">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className={`rounded-md px-3 py-2 text-sm font-medium ${
                  path === l.to ? "bg-accent" : ""
                }`}
              >
                {l.label}
              </Link>
            ))}
            <Link to={isAdmin ? "/admin" : "/login"} onClick={() => setOpen(false)}>
              <Button size="sm" className="mt-2 w-full">{isAdmin ? "Dashboard" : "Admin Login"}</Button>
            </Link>
            <Link to="/principal" onClick={() => setOpen(false)}>
              <Button size="sm" variant="outline" className="mt-2 w-full">Principal Login</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
