import type { ClientMessage, View } from "../../shared/protocol.ts";

// The step the host takes next in each phase (also bound to Space on the display in PC control).
export const primaryAction = (view: View): { action: "start" | "close" | "next" | "playAgain"; label: string; disabled?: boolean } | null =>
  view.phase === "lobby" ? { action: "start", label: "Start", disabled: !view.control?.canStart }
  : view.phase === "picture" ? { action: "next", label: "Open answers" }
  : view.phase === "question" ? { action: "close", label: "Close question" }
  : view.phase === "vote" ? { action: "next", label: "Confirm winners" }
  : view.phase === "reveal" || view.phase === "standings" ? { action: "next", label: view.index + 1 >= view.total ? "Podium" : "Next" }
  : view.phase === "podium" && view.control?.canPlayAgain ? { action: "playAgain", label: "Play again" }
  : null;

// Take the phase's primary step, but confirm before closing a question while players still haven't answered.
export const takeAction = (view: View, send: (m: ClientMessage) => void) => {
  const primary = primaryAction(view);
  if (!primary || primary.disabled) return;
  const waiting = view.players.filter((p) => !p.answered).length;
  const warn = `${waiting} ${waiting === 1 ? "player hasn't" : "players haven't"} answered yet. Close the question?`;
  if (primary.action === "close" && waiting > 0 && !confirm(warn)) return;
  send({ type: "host", action: primary.action });
};

export const endRoom = (send: (m: ClientMessage) => void) => confirm("End this room for everyone?") && send({ type: "host", action: "end" });
// "Fullscreen picture" during the question and the reveal: changes the TV view only.
export const canTogglePicture = (view: View) => !!view.question?.image && (view.phase === "question" || view.phase === "reveal");
export const togglePicture = (send: (m: ClientMessage) => void) => send({ type: "host", action: "picture" });
export const switchMode = (view: View, send: (m: ClientMessage) => void) => send({ type: "mode", mode: view.mode === "pc" ? "phone" : "pc" });
