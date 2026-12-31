"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { START, UPLOAD_MS, addUpload, cleanTitle, clearR1, entityOf, finishUpload, nextId, nextVersion, restore, samePlot, startUpload, titleFor, versionName, versionsOf, withEntry, type Activity, type AuditCategory } from "../data/activity.ts";
import { ASSIGNMENTS, firmOfUser, wrongFile, wrongFirm } from "../data/assignments.ts";
import { joinValuer, profileOf } from "../data/valuers.ts";
import { cleanFiles, forgetFiles, saveFile } from "./files.ts";
import { OTHER_PLOT, Refused, going, intake, lastStages, precheck, retried, type Job, type Pick } from "./intake.ts";

export type Role = "Reviewer" | "Head of Valuation" | "Auditor" | "Valuer";

// Simulated sign-in: any password works and nothing is protected.
export const USERS: Record<string, { role: Role; home: string }> = {
  reviewer1: { role: "Reviewer", home: "/reports" },
  head1: { role: "Head of Valuation", home: "/valuers" },
  auditor1: { role: "Auditor", home: "/audit" },
};
/** The account of a username. Valuers are the two samples and those the Head added (T47). */
export function accountOf(a: Activity, user: string): { role: Role; home: string } | undefined {
  const valuer = profileOf(a, user);
  return Object.hasOwn(USERS, user) ? USERS[user] : valuer && { role: "Valuer", home: valuer.joined ? "/assignments" : "/profile" };
}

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
  /** Names the version of the report when it has more than one. */
  recordReport: (what: string, id: string) => void;
  /** A step of a review decision (data/decisions.ts), done by the signed-in user. */
  act: (step: (a: Activity, who: string, at: number) => Activity) => void;
  uploadR1: () => void;
  jobs: Job[];
  /** With `of`, a report number, the file becomes a new version of that report and keeps its title. `assignment` is set when a valuer sends it. */
  uploadFiles: (files: Pick[], of?: string, assignment?: string) => void;
  dismiss: (key: number) => void;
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
  const [jobs, setJobs] = useState<Job[]>([]);
  const latest = useRef(activity);
  latest.current = activity;
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    // /login?reset=1 takes the demo back to the start.
    if (location.pathname === "/login" && new URLSearchParams(location.search).get("reset") === "1") {
      for (const key of ["cva-user", "cva-activity", "cva-proof", "cva-proof-name"]) sessionStorage.removeItem(key);
      localStorage.removeItem("cva-theme");
      void forgetFiles();
      history.replaceState(history.state, "", "/login");
    }
    void cleanFiles();
    const kept = restore(sessionStorage.getItem("cva-activity"));
    setActivity(kept);
    const saved = sessionStorage.getItem("cva-user") ?? "";
    setUser(accountOf(kept, saved) ? saved : "");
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

  // A result that comes in while the user is elsewhere is still shown on the next visit (T25).
  const path = usePathname(), lastPath = useRef(path);
  useEffect(() => {
    if (lastPath.current === "/upload" && path !== "/upload") { setJobs(going); setActivity(clearR1); }
    lastPath.current = path;
  }, [path]);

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
  const recordReport = useCallback<Session["recordReport"]>((what, id) => {
    const at = Date.now();
    setActivity((a) => withEntry(a, { at, who: user, category: "Access", what, entity: entityOf(a, id) }));
  }, [user]);

  /** Files are taken one after the other, so each gets the next report number. */
  const uploadFiles = (files: Pick[], of?: string, assignment?: string): void => {
    const who = user, firm = firmOfUser(who);
    const added = files.map(({ file, title }, i): [Job, File] => {
      const refused = precheck(file);
      return [{ key: Date.now() + i / 1000, file: file.name, state: refused ? "refused" : "waiting", stage: -1, notes: {}, text: refused, title: of ? titleFor(latest.current, of) : cleanTitle(title), of, assignment, firm }, file];
    });
    setJobs((old) => [...added.map(([job]) => job), ...added.reduce((list, [job]) => retried(list, job), old)]);
    for (const [{ key, state, title }, file] of added) {
      if (state === "refused") { recordAs(who, "Security", "Upload refused", "Upload"); continue; }
      const update = (change: Partial<Job>): void => { setJobs((old) => old.map((j) => (j.key === key ? { ...j, ...change, notes: { ...j.notes, ...change.notes } } : j))); };
      queue.current = queue.current.then(async () => {
        try {
          const { bytes, x } = await intake(file, (stage, notes) => { update({ state: "running", stage, notes }); });
          const now = latest.current, current = of && now.uploads.find((u) => u.id === versionsOf(now, of).at(-1));
          if (current && !samePlot(current.x, x)) throw new Refused(OTHER_PLOT);
          const asked = [...ASSIGNMENTS, ...now.requests].find((s) => s.id === assignment), wrong = asked ? wrongFile(asked, x) : firm ? wrongFirm(firm, x) : "";
          if (wrong) throw new Refused(wrong);
          const id = of ? nextVersion(now, of) : nextId(now);
          recordAs(who, "Change", of ? "Uploaded new version" : "Uploaded report", of ? versionName(id) : `Report ${id}`);
          await saveFile(id, bytes);
          await lastStages((stage) => { update({ stage }); });
          const at = Date.now();
          setActivity((a) => addUpload(a, { id, file: file.name, size: file.size, x, title, assignment, firm }, at));
          update({ state: "ready", id });
          // The next file needs the new list to find its own number.
          await new Promise((done) => { setTimeout(done, 0); });
        } catch (error) {
          update({ state: "refused", text: error instanceof Refused ? error.message : "The file could not be read. Try again, or export the PDF again." });
          recordAs(who, "Security", "Upload refused", "Upload");
        }
      });
    }
  };

  const value: Session = {
    jobs,
    uploadFiles,
    dismiss: (key) => { setJobs((old) => old.filter((j) => j.key !== key)); },
    activity,
    record,
    recordReport,
    act: (step) => { const at = Date.now(); setActivity((a) => step(a, user, at)); },
    uploadR1: () => { const at = Date.now(); setActivity((a) => startUpload(a, user, at)); },
    ready,
    user,
    role: accountOf(activity, user)?.role ?? null,
    dark,
    wide,
    signIn: (name) => {
      sessionStorage.setItem("cva-user", name);
      setUser(name);
      setActivity((a) => joinValuer(a, name));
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
