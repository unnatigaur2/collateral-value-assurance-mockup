"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { START, UPLOAD_MS, finishUpload, restore, startUpload, withEntry, type Activity, type AuditCategory } from "../data/activity.ts";

export type Role = "Reviewer" | "Head of Valuation" | "Auditor";

// Simulated sign-in: any password works and nothing is protected.
export const USERS: Record<string, { role: Role; home: string }> = {
  reviewer1: { role: "Reviewer", home: "/reports" },
  head1: { role: "Head of Valuation", home: "/valuers" },
  auditor1: { role: "Auditor", home: "/audit" },
};

interface Session {
  ready: boolean;
  user: string;
  role: Role | null;
  dark: boolean;
  wide: boolean;
  signIn: (user: string) => void;
  signOut: () => void;
  toggleTheme: () => void;
  activity: Activity;
  record: (category: AuditCategory, what: string, entity: string) => void;
  uploadR1: () => void;
}

const Context = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(Context);
  if (!session) throw new Error("useSession needs SessionProvider");
  return session;
}

export function SessionProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState("");
  const [dark, setDark] = useState(false);
  const [wide, setWide] = useState(true);
  const [activity, setActivity] = useState(START);

  useEffect(() => {
    // /login?reset=1 takes the demo back to the start.
    if (location.pathname === "/login" && new URLSearchParams(location.search).get("reset") === "1") {
      for (const key of ["cva-user", "cva-activity"]) sessionStorage.removeItem(key);
      localStorage.removeItem("cva-theme");
      history.replaceState(history.state, "", "/login");
    }
    setActivity(restore(sessionStorage.getItem("cva-activity")));
    const saved = sessionStorage.getItem("cva-user") ?? "";
    setUser(saved in USERS ? saved : "");
    setDark(localStorage.getItem("cva-theme") === "dark");
    setReady(true);
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth) setWide(el.clientWidth >= 1120);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => { if (ready) sessionStorage.setItem("cva-activity", JSON.stringify(activity)); }, [ready, activity]);

  // The upload goes on when the user leaves the Upload page or refreshes it.
  const { startedAt, r1Ready } = activity;
  useEffect(() => {
    if (!startedAt || r1Ready) return;
    const timer = setTimeout(() => { const at = Date.now(); setActivity((a) => finishUpload(a, at)); }, Math.max(0, startedAt + UPLOAD_MS - Date.now()));
    return () => { clearTimeout(timer); };
  }, [startedAt, r1Ready]);

  const recordAs = useCallback((who: string, category: AuditCategory, what: string, entity: string): void => {
    const at = Date.now();
    setActivity((a) => withEntry(a, { at, who, category, what, entity }));
  }, []);
  const record = useCallback<Session["record"]>((...entry) => { recordAs(user, ...entry); }, [recordAs, user]);

  const value: Session = {
    activity,
    record,
    uploadR1: () => { const at = Date.now(); setActivity((a) => startUpload(a, user, at)); },
    ready,
    user,
    role: USERS[user]?.role ?? null,
    dark,
    wide,
    signIn: (name) => {
      sessionStorage.setItem("cva-user", name);
      setUser(name);
      recordAs(name, "Security", "Signed in", "Session");
    },
    signOut: () => {
      record("Security", "Signed out", "Session");
      sessionStorage.removeItem("cva-user");
      setUser("");
    },
    toggleTheme: () => {
      localStorage.setItem("cva-theme", dark ? "light" : "dark");
      setDark(!dark);
    },
  };

  return (
    <Context value={value}>
      <div ref={root} className={`cva${dark ? " dark" : ""}${wide ? "" : " narrow"}`}>
        {children}
      </div>
    </Context>
  );
}
