import { SideLights } from "../../ui.tsx";

// meter: the share of players who have answered, during a question; it fills the pilaster bulbs.
export const Proscenium = ({ meter }: { meter?: number }) => (
  <>
    <div className="mq-set" aria-hidden="true">
      <i className="mq-floor" />
    </div>
    <div className="mq-pro" aria-hidden="true">
      <i className="drape dl" />
      <i className="drape dr" />
      <i className="tie tl" />
      <i className="tie tr" />
      <i className="pil pl"><SideLights meter={meter} /></i>
      <i className="pil pr"><SideLights meter={meter} /></i>
      <i className="val" />
    </div>
  </>
);
