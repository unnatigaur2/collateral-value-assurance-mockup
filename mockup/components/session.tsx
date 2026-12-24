"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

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

  useEffect(() => {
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

  const value: Session = {
    ready,
    user,
    role: USERS[user]?.role ?? null,
    dark,
    wide,
    signIn: (name) => {
      sessionStorage.setItem("cva-user", name);
      setUser(name);
    },
    signOut: () => {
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
