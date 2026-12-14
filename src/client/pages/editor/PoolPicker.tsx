import { useRef, useState } from "react";
import { api, type ApiError } from "../../lib.ts";
import { Button, Icon } from "../../ui.tsx";
import type { Question } from "../../../shared/protocol.ts";
import { PoolBrowser } from "../pool/PoolBrowser.tsx";

// "Add from pool": approved pool questions, each added to the quiz as an independent copy, with points for its right
// and partly right options (POOL_POINTS).
export const PoolPicker = ({ full, onAdd }: { full: boolean; onAdd: (question: Question) => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  // The browser mounts only while open, so the editor doesn't fetch the pool until it's wanted.
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const show = () => {
    setOpen(true);
    setError(null);
    dialog.current?.showModal();
  };

  const add = (id: number) =>
    api<Question>(`/api/pool/${id}/pick`, { method: "POST" }).then(
      (question) => {
        onAdd(question);
        setAdded((ids) => [...ids, id]);
      },
      (e: ApiError) => setError(e.message),
    );

  return (
    <>
      <Button disabled={full} onClick={show}>
        {Icon.plus} Add from pool
      </Button>
      {/* A click on the backdrop lands on the dialog itself and closes it. */}
      <dialog
        ref={dialog}
        className="wk-panel wk-pick wk-pool-pick"
        aria-label="Add from pool"
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      >
        <div className="wk-pick-hd">
          <h2>Add from pool</h2>
          <Button icon aria-label="Close" onClick={() => dialog.current?.close()}>{Icon.close}</Button>
        </div>
        {error && <p className="wk-err" role="alert">{error}</p>}
        {open && (
          <PoolBrowser
            action={(entry) =>
              added.includes(entry.id) ? (
                <p className="wk-pool-status" data-status="added">{Icon.check} Added to the quiz</p>
              ) : (
                <Button disabled={full} onClick={() => add(entry.id)}>
                  {Icon.plus} Add
                </Button>
              )
            }
          />
        )}
      </dialog>
    </>
  );
};
