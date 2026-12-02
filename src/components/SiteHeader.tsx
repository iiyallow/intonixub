import { Link } from "@tanstack/react-router";
import { FileText, Globe, Home, Settings, ShieldAlert, ShieldCheck, User } from "lucide-react";
import { useIntonix } from "@/lib/intonix-store";
import { useAuth } from "@/lib/auth";
import logo from "@/assets/intonix-logo.svg.asset.json";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/proxy", label: "Console", icon: Globe },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/terms", label: "Terms", icon: FileText },
] as const;

export function SiteHeader() {
  const { panic, settings } = useIntonix();
  const { session, isAdmin } = useAuth();
  const side = settings.navMode === "sidebar";

  return (
    <header className={side ? "sticky top-0 z-50 border-b border-border glass md:fixed md:inset-y-0 md:left-0 md:w-60 md:border-b-0 md:border-r" : "sticky top-0 z-50 border-b border-border glass"}>
      <div className={side ? "mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:h-full md:flex-col md:items-stretch md:py-5" : "mx-auto flex max-w-7xl items-center gap-3 px-4 py-3"}>
        <Link to="/" className="spring-press flex shrink-0 items-center gap-2 font-display text-lg font-extrabold tracking-tight">
          <span aria-hidden="true" className="logo-mark size-7 bg-primary" style={{ maskImage: `url(${logo.url})`, WebkitMaskImage: `url(${logo.url})` }} />
          <span>Intonix<span className="text-primary text-glow">UB</span></span>
        </Link>

        <nav className={side ? "hidden md:mt-6 md:flex md:flex-col md:gap-1" : "ml-auto hidden items-center gap-1 md:flex"}>
          {[
            ...NAV,
            ...(session ? [{ to: "/account", label: "Account", icon: User } as const] : [{ to: "/auth", label: "Sign in", icon: User } as const]),
            ...(isAdmin
              ? [
                  { to: "/vm", label: "Workstation", icon: Globe } as const,
                  { to: "/admin", label: "Admin", icon: ShieldCheck } as const,
                ]
              : []),
          ].map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              activeProps={{ className: "bg-secondary text-foreground" }}
              className="spring-press flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={panic}
          title={`Panic (${settings.panicKey})`}
          aria-label="Panic button"
          className={"ml-auto grid size-10 shrink-0 place-items-center rounded-xl border border-destructive/40 text-destructive transition-colors hover:bg-destructive/15 md:ml-0 spring-press" + (side ? " md:mt-auto md:self-start" : "")}
        >
          <ShieldAlert className="size-5" />
        </button>
      </div>

      <nav className="flex items-center justify-around border-t border-border px-2 pb-2 md:hidden">
        {[
          ...NAV,
          session
            ? ({ to: "/account", label: "Account", icon: User } as const)
            : ({ to: "/auth", label: "Sign in", icon: User } as const),
        ].map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/" }}
            activeProps={{ className: "text-primary" }}
            className="flex flex-1 flex-col items-center gap-1 py-2 text-[11px] text-muted-foreground"
          >
            <Icon className="size-4" />
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
