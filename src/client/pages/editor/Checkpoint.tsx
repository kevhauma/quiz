import { Button, Icon } from "../../ui.tsx";

// Between two questions: "+ checkpoint", or the checkpoint itself (full-screen standings) with a remove button.
export const Checkpoint = ({ on, after, onChange }: { on: boolean; after: number; onChange: (on: boolean) => void }) => (
  <li className={`wk-cp ${on ? "on" : ""}`}>
    {on ? (
      <>
        <span className="wk-plq">Standings after question {after}</span>
        <Button icon aria-label={`Remove the standings after question ${after}`} onClick={() => onChange(false)}>
          {Icon.close}
        </Button>
      </>
    ) : (
      <Button className="wk-add" aria-label={`Add standings after question ${after}`} onClick={() => onChange(true)}>
        {Icon.plus} Checkpoint
      </Button>
    )}
  </li>
);
