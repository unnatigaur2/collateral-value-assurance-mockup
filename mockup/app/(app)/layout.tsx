"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { accountOf, useSession, type Role } from "../../components/session.tsx";
import { Icon } from "../../components/ui.tsx";
import { shownReports } from "../../data/activity.ts";
import { FIRM } from "../../data/canvas.ts";
import { initials, personName } from "../../data/names.ts";

const MENU: { label: string; path: string; icon: string; count?: number; roles: Role[] }[] = [
  { label: "My assignments", path: "/assignments", icon: "M9 3h6v4H9zM15 5h4v16H5V5h4M9 12h6M9 16h6", roles: ["Valuer"] },
  { label: "Without assignment", path: "/sent", icon: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4", roles: ["Valuer"] },
  { label: "My profile", path: "/profile", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0", roles: ["Valuer"] },
  { label: "Reports", path: "/reports", icon: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", roles: ["Reviewer", "Head of Valuation", "Auditor"] },
  { label: "Upload", path: "/upload", icon: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4", roles: ["Reviewer", "Head of Valuation"] },
  { label: "Valuer scorecard", path: "/valuers", icon: "M5 20V10M12 20V4M19 20v-7M3 20h18", count: FIRM.length, roles: ["Head of Valuation", "Auditor"] },
  { label: "Portfolio", path: "/portfolio", icon: "M3 21V9l9-6 9 6v12zM9 21v-7h6v7", roles: ["Head of Valuation", "Auditor"] },
  { label: "Stress test", path: "/stress", icon: "M3 6l6 6 4-4 8 9M21 11v6h-6", roles: ["Head of Valuation", "Auditor"] },
  { label: "Revaluation list", path: "/revaluation", icon: "M20 11a8 8 0 1 0-2 6M20 5v6h-6", roles: ["Head of Valuation", "Auditor"] },
  { label: "Audit log", path: "/audit", icon: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4", roles: ["Auditor"] },
  { label: "Compliance check", path: "/proof", icon: "M9 3h6v4H9zM15 5h4v16H5V5h4M9 14l2 2 4-4", roles: ["Head of Valuation", "Auditor"] },
  { label: "Standards", path: "/standards", icon: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12l3 3 5-6", roles: ["Head of Valuation", "Auditor"] },
];

export default function AppLayout({ children }: { children: ReactNode }): React.JSX.Element | null {
  const { ready, user, role, wide, activity } = useSession();
  const [slim, setSlim] = useState(false); // the menu shows icons only
  const path = usePathname();
  const router = useRouter();
  const item = MENU.find((m) => path.startsWith(m.path));
  const allowed = role !== null && item?.roles.includes(role) === true;

  useEffect(() => {
    if (ready && !allowed) router.replace(accountOf(activity, user)?.home ?? "/login");
  }, [ready, allowed, user, router, activity]);

  useEffect(() => { setSlim(localStorage.getItem("cva-menu") === "slim"); }, []);
  const toggleMenu = (): void => { localStorage.setItem("cva-menu", slim ? "full" : "slim"); setSlim(!slim); };

  if (!allowed) return null;
  const countOf = (m: (typeof MENU)[number]): number | undefined => (m.path === "/reports" ? shownReports(activity).length : m.count);
  return (
    <>
      <nav className={slim ? "side slim" : "side"} aria-label="Main">
        {wide && <button type="button" className="nav fold" data-tip="Show menu" aria-label={slim ? "Show menu names" : "Show icons only"} aria-expanded={!slim} onClick={toggleMenu}><Icon d="M4 4h16v16H4zM9 4v16" /></button>}
        <div className="brand"><span className="tx" style={{ color: "inherit" }}>Collateral<br />Value </span><span className="tx">Assurance</span><small className="tx" style={{ display: "block", marginTop: 10, fontSize: 12, fontWeight: 600, letterSpacing: 0, color: "#B7C7E0" }}>Prototype · sample data</small></div>
        {MENU.filter((m) => m.roles.includes(role)).map((m) => (
          <button key={m.path} type="button" className={m === item ? "nav on" : "nav"} aria-current={m === item ? "page" : undefined} data-tip={m.label} onClick={() => { router.push(m.path); }}>
            <Icon d={m.icon} /><span className="tx">{m.label}</span>{countOf(m) && <em className="tx">{countOf(m)}</em>}
          </button>
        ))}
        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
          <UserMenu>
            <span aria-hidden="true" style={{ flex: "none", width: 36, height: 36, borderRadius: 12, background: "#DFB642", color: "#1B1B1A", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{initials(personName(user, activity.valuers))}</span>
            <span className="tx" style={{ lineHeight: 1.25 }}><strong>{personName(user, activity.valuers)}</strong><br /><span className="s" style={{ color: "#B7C7E0" }}>{role}{role === "Auditor" && " (read-only)"}</span></span>
          </UserMenu>
        </div>
      </nav>
      {children}
    </>
  );
}

/** The user's name. A click opens a small menu with the theme and Sign out. */
function UserMenu({ children }: { children: ReactNode }): React.JSX.Element {
  const { user, role, dark, signOut, toggleTheme, activity } = useSession();
  const who = personName(user, activity.valuers);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), name = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent): void => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent): void => { if (e.key === "Escape") { setOpen(false); name.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  return (
    <div ref={box} style={{ position: "relative" }}>
      {open && (
        <div className="um" id="user-menu">
          <p><strong>{who}</strong><br /><span className="s">{role}</span></p>
          <button type="button" onClick={() => { toggleTheme(); setOpen(false); }}><Icon d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z" size={18} />{dark ? "Light mode" : "Dark mode"}</button>
          <button type="button" onClick={signOut}><Icon d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" size={18} />Sign out</button>
        </div>
      )}
      <button ref={name} type="button" className="who" title={`${who}, ${role}`} aria-label={`${who}, ${role}. Account menu`} aria-expanded={open} aria-controls="user-menu" onClick={() => { setOpen(!open); }}>{children}</button>
    </div>
  );
}
