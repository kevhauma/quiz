import { FireStrip } from "../../ui.tsx";

export const Proscenium = () => (
  <>
    <div className="mq-set" aria-hidden="true">
      <i className="mq-floor" />
    </div>
    <div className="mq-pro" aria-hidden="true">
      <i className="drape dl" />
      <i className="drape dr" />
      <i className="tie tl" />
      <i className="tie tr" />
      <i className="pil pl"><FireStrip /></i>
      <i className="pil pr"><FireStrip /></i>
      <i className="val" />
    </div>
  </>
);
