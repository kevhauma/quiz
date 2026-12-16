import { useEffect, useRef, useState } from "react";
import { Button, Icon } from "../../ui.tsx";
import type { Image } from "../../../shared/protocol.ts";
import { uploadPicture } from "./upload.ts";

const isLink = (value: string) => /^https?:\/\/\S+$/i.test(value) && URL.canParse(value);
const ACCEPT = "image/png,image/jpeg,image/gif,image/webp,image/avif";

// A question's optional picture, inside its sign: a picture button, or once set the picture itself, which shows "Change"
// on hover. Either opens a dialog to upload (pick or drop a file) or use an http(s) link, and to remove the picture.
export const PictureField = ({ image, index, onChange }: { image?: Image; index: number; onChange: (image: Image | undefined) => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<Image | null>(null);
  // Applied from an effect, so the upload lands on the latest question and not the one from before it started.
  useEffect(() => {
    if (!uploaded) return;
    onChange(uploaded);
    setUploaded(null);
    dialog.current?.close();
  }, [uploaded]);

  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const picture = await uploadPicture(file);
      setUploaded(picture);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const pick = (file: File | undefined) => {
    if (file && !busy) void upload(file);
  };
  const open = () => {
    setError(null);
    dialog.current?.showModal();
  };
  const label = `question ${index + 1}`;

  return (
    <>
      {image ? (
        <button type="button" className="wk-qthumb" aria-label={`Change the picture for ${label}`} onClick={open}>
          <img src={image.small ?? image.src} alt="" />
          <span>{Icon.edit} Change</span>
        </button>
      ) : (
        <button type="button" className="wk-qpic" aria-label={`Add a picture to ${label}`} title="Add picture" onClick={open}>
          {Icon.picture}
        </button>
      )}
      {/* A click on the backdrop lands on the dialog itself and closes it. */}
      <dialog ref={dialog} className="wk-panel wk-pick wk-picd" aria-label={`Picture for ${label}`} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
        <div className="wk-pick-hd">
          <h2>Picture</h2>
          <Button icon aria-label="Close" onClick={() => dialog.current?.close()}>{Icon.close}</Button>
        </div>
        {image && (
          <div className="wk-pic">
            <img src={image.small ?? image.src} alt={`Picture for ${label}`} />
            <Button
              onClick={() => {
                onChange(undefined);
                dialog.current?.close();
              }}
            >
              {Icon.trash} Remove picture
            </Button>
          </div>
        )}
        <label
          className={`wk-drop ${over ? "over" : ""} ${busy ? "busy" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files[0]);
          }}
        >
          {Icon.picture}
          <b>{busy ? "Uploading…" : "Drop a picture here"}</b>
          <span>or click to choose a file</span>
          <input
            type="file"
            accept={ACCEPT}
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              pick(file);
            }}
          />
        </label>
        <div className="wk-picd-link">
          <input className="wk-in" type="url" placeholder="https://…" aria-label={`Picture link for ${label}`} value={link} onChange={(e) => setLink(e.target.value)} />
          <Button
            disabled={!isLink(link.trim())}
            onClick={() => {
              onChange({ src: link.trim() });
              setLink("");
              dialog.current?.close();
            }}
          >
            Use link
          </Button>
        </div>
        {error && <p className="wk-err">{error}</p>}
      </dialog>
    </>
  );
};
