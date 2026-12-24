"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { USERS, useSession, type Role } from "../../components/session.tsx";
import { Icon } from "../../components/ui.tsx";
import { shownReports } from "../../data/activity.ts";
import { FIRM } from "../../data/canvas.ts";

const MENU: { label: string; path: string; icon: string; count?: number; roles: Role[] }[] = [
  { label: "Reports", path: "/reports", icon: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6", roles: ["Reviewer", "Head of Valuation", "Auditor"] },
  { label: "Upload", path: "/upload", icon: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4", roles: ["Reviewer", "Head of Valuation"] },
  { label: "Valuer scorecard", path: "/valuers", icon: "M5 20V10M12 20V4M19 20v-7M3 20h18", count: FIRM.length, roles: ["Head of Valuation", "Auditor"] },
  { label: "Audit log", path: "/audit", icon: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4", roles: ["Auditor"] },
];

export default function AppLayout({ children }: { children: ReactNode }): React.JSX.Element | null {
  const { ready, user, role, dark, signOut, toggleTheme, activity } = useSession();
  const path = usePathname();
  const router = useRouter();
  const item = MENU.find((m) => path.startsWith(m.path));
  const allowed = role !== null && item?.roles.includes(role) === true;

  useEffect(() => {
    if (ready && !allowed) router.replace(USERS[user]?.home ?? "/login");
  }, [ready, allowed, user, router]);

  if (!allowed) return null;
  const countOf = (m: (typeof MENU)[number]): number | undefined => (m.path === "/reports" ? shownReports(activity).length : m.count);
  return (
    <>
      <nav className="side" aria-label="Main">
        <div className="brand"><span className="tx" style={{ color: "inherit" }}>Collateral<br />Value </span><span className="tx">Assurance</span><small className="tx" style={{ display: "block", marginTop: 10, fontSize: 13, fontWeight: 600, letterSpacing: 0, color: "#B7C7E0" }}>Prototype · sample data</small></div>
        {MENU.filter((m) => m.roles.includes(role)).map((m) => (
          <button key={m.path} type="button" className={m === item ? "nav on" : "nav"} aria-current={m === item ? "page" : undefined} title={m.label} onClick={() => { router.push(m.path); }}>
            <Icon d={m.icon} /><span className="tx">{m.label}</span>{countOf(m) && <em className="tx">{countOf(m)}</em>}
          </button>
        ))}
        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
          <button type="button" className="nav" title={dark ? "Light mode" : "Dark mode"} onClick={toggleTheme}><Icon d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z" /><span className="tx">{dark ? "Light mode" : "Dark mode"}</span></button>
          <button type="button" className="nav" title="Sign out" onClick={signOut}><Icon d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" /><span className="tx">Sign out</span></button>
          <div className="who">
            <span aria-hidden="true" style={{ flex: "none", width: 36, height: 36, borderRadius: 12, background: "#DFB642", color: "#1B1B1A", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{role[0]}</span>
            <span className="tx" style={{ lineHeight: 1.25 }}><strong>{user}</strong><br /><span className="s" style={{ color: "#B7C7E0" }}>{role}{role === "Auditor" && " (read-only)"}</span></span>
          </div>
        </div>
      </nav>
      {children}
    </>
  );
}
