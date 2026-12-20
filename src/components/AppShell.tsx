"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseRoute, routeHash, type AppRoute } from "@/client/appRoute";
import { cardExportFor } from "@/client/cardExport";
import { journeyStep } from "@/client/journey";
import { useDebrief } from "@/client/useDebrief";
import { useVisits } from "@/client/useVisits";
import type { ShareChannel } from "@/client/visitStore";
import { ConfirmDialog } from "./ConfirmDialog";
import { DebriefScreen } from "./DebriefScreen";
import { HowItWorks } from "./HowItWorks";
import { JourneyBar } from "./JourneyBar";
import { VisitDetail } from "./VisitDetail";
import { VisitsPage } from "./VisitsPage";
import { Wordmark } from "./Wordmark";
import { Panel } from "./ui/Panel";

/**
 * The whole product in one client tree: hash routes (#/, #/debrief, #/visits, #/visits/:id, #/how-it-works),
 * the live debrief, and the on-device visit history. Leaving mid-interview asks first; a finished card is
 * saved before the rep can leave, so leaving the card never loses work.
 */
export function AppShell() {
  const d = useDebrief();
  const { visits, save, markUsed, remove, clear } = useVisits();
  const [route, setRoute] = useState<AppRoute>({ name: "home" });
  const [finished, setFinished] = useState(false);
  const [pending, setPending] = useState<AppRoute | "restart" | null>(null);

  const { session, stage, editable, finalCard } = d;
  // Unsaved work exists from Start until the editable card is there (then it's in Visits).
  const unsaved = Boolean(session) && (stage.name !== "done" || !editable);
  const unsavedRef = useRef(unsaved);
  const hasSessionRef = useRef(Boolean(session));
  const { restart } = d;
  useEffect(() => {
    unsavedRef.current = unsaved;
    hasSessionRef.current = Boolean(session);
  }, [unsaved, session]);

  const leaveDebrief = useCallback(() => {
    unsavedRef.current = false;
    hasSessionRef.current = false;
    restart();
    setFinished(false);
  }, [restart]);

  // Hash routing with a guard for an unfinished debrief (covers nav links and the browser Back button).
  useEffect(() => {
    const onHash = () => {
      const next = parseRoute(window.location.hash);
      if (next.name !== "debrief" && unsavedRef.current) {
        window.history.pushState(null, "", routeHash({ name: "debrief" }));
        setPending(next);
        return;
      }
      if (next.name !== "debrief" && hasSessionRef.current) leaveDebrief();
      setRoute(next);
      window.scrollTo({ top: 0 });
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [leaveDebrief]);

  // Closing the tab mid-debrief: the browser's own "Leave site?" prompt.
  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [unsaved]);

  // Save the card to this device as soon as it is ready, and again after every correction.
  useEffect(() => {
    if (session && stage.name === "done" && editable && finalCard.status !== "loading") save(cardExportFor(session, editable, finalCard));
  }, [session, stage.name, editable, finalCard, save]);

  const go = (r: AppRoute) => {
    window.location.hash = routeHash(r);
  };
  const startDebrief = () => {
    leaveDebrief();
    d.begin();
    if (route.name !== "debrief") go({ name: "debrief" });
  };
  const onUse = (channel: ShareChannel) => session && markUsed(session.id, channel);
  const current = session ? visits.find((v) => v.id === session.id) ?? null : null;

  const confirmLeave = () => {
    const target = pending;
    setPending(null);
    leaveDebrief();
    if (target && target !== "restart") go(target);
  };

  return (
    <div className="bg-grid relative flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-line/60 bg-bg/80 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
          <a href="#/" className="text-xl text-cream" aria-label="v0uch home">
            <Wordmark />
          </a>
          <nav aria-label="Main" className="flex items-center gap-0.5 sm:gap-1">
            <NavLink href="#/debrief" active={route.name === "debrief"}>
              Debrief
            </NavLink>
            <NavLink href="#/visits" active={route.name === "visits" || route.name === "visit"}>
              Visits
              {visits.length > 0 && <span className="ml-1.5 rounded-full bg-line px-1.5 py-0.5 font-mono text-[10px] text-soft">{visits.length}</span>}
            </NavLink>
            <NavLink href="#/how-it-works" active={route.name === "how"}>
              <span className="sm:hidden">How</span>
              <span className="hidden sm:inline">How it works</span>
            </NavLink>
            <span className="ml-3 hidden rounded-full border border-line px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] text-muted lg:inline" title="English, Hindi or both">
              EN · हिं · MIX
            </span>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6 sm:px-8 lg:pt-10">
        {route.name === "debrief" && session && (
          <div className="mb-6 lg:mb-8">
            <JourneyBar current={journeyStep(session.phase, { cardShown: stage.name === "done", used: Boolean(current?.usedVia.length), finished })} />
          </div>
        )}

        {(route.name === "home" || route.name === "debrief") && (
          <DebriefScreen
            d={d}
            onStart={startDebrief}
            onRequestRestart={() => setPending("restart")}
            onNewDebrief={() => {
              leaveDebrief();
              if (route.name !== "debrief") go({ name: "debrief" });
            }}
            onUse={onUse}
            onFinish={() => {
              setFinished(true);
              window.scrollTo({ top: 0 });
            }}
            finishedVisit={finished ? current : null}
            recent={visits}
          />
        )}
        {route.name === "visits" && <VisitsPage visits={visits} onClear={clear} onNewDebrief={startDebrief} />}
        {route.name === "visit" &&
          (() => {
            const visit = visits.find((v) => v.id === route.id);
            return visit ? (
              <VisitDetail
                key={visit.id}
                visit={visit}
                onUse={(c) => markUsed(visit.id, c)}
                onDelete={() => {
                  remove(visit.id);
                  go({ name: "visits" });
                }}
              />
            ) : (
              <Panel className="mx-auto mt-10 max-w-md p-8 text-center">
                <p className="font-medium text-cream">Visit not found</p>
                <p className="mt-2 text-sm text-muted">It may have been deleted, or it was saved in another browser.</p>
                <a href="#/visits" className="mt-5 inline-block text-sm text-cream underline underline-offset-4">
                  Back to visits
                </a>
              </Panel>
            );
          })()}
        {route.name === "how" && <HowItWorks onStart={startDebrief} />}
      </main>

      <ConfirmDialog
        open={pending !== null}
        title="Leave this debrief?"
        body="What you've said so far will be lost. The visit card isn't ready yet, so nothing has been saved."
        confirmLabel="Leave and discard"
        cancelLabel="Keep going"
        onCancel={() => setPending(null)}
        onConfirm={confirmLeave}
      />
    </div>
  );
}

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <a
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-10 items-center rounded-lg px-2.5 text-sm transition-colors sm:px-3 ${active ? "bg-surface text-cream" : "text-muted hover:text-cream"}`}
    >
      {children}
    </a>
  );
}
