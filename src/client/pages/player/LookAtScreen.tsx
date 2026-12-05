import type { View } from "../../../shared/protocol.ts";

export const LookAtScreen = ({ view }: { view: View }) => (
  <>
    <p className="big">Look at the screen</p>
    <p className="note">
      Question {view.index + 1} of {view.total}. The answers open in a moment.
    </p>
  </>
);
