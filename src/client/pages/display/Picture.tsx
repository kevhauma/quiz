import type { CSSProperties } from "react";
import type { View } from "../../../shared/protocol.ts";

// The question's picture on the TV, always the original. One element switches between full screen and small, so the
// switch is a smooth resize. At a reveal with the standings beside the answers it only shows when the host makes it full.
export const Picture = ({ view }: { view: View }) => {
  const image = view.question?.image;
  if (!image) return null;
  const hidden = !view.fullPicture && view.phase === "reveal" && !!view.standings;
  return (
    <figure className={`mq-pic ${view.fullPicture ? "full" : ""} ${hidden ? "hidden" : ""}`} aria-hidden={hidden || undefined} style={{ "--pic": `url("${image.src}")`, viewTransitionName: `pic-${view.index}` } as CSSProperties}>
      <img src={image.src} alt={`Picture for question ${view.index + 1}`} />
      {view.phase === "picture" && <figcaption className="mq-plaque">Question {view.index + 1} of {view.total}</figcaption>}
    </figure>
  );
};
