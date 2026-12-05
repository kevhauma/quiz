import { useEffect, useState } from "react";
import { Button, Icon } from "../../ui.tsx";
import type { Image } from "../../../shared/protocol.ts";
import { uploadPicture } from "./upload.ts";

const isLink = (value: string) => /^https?:\/\/\S+$/i.test(value) && URL.canParse(value);

// A question's optional picture: upload a file or use an http(s) link; once set, a preview and Remove.
export const PictureField = ({ image, index, onChange }: { image?: Image; index: number; onChange: (image: Image | undefined) => void }) => {
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<Image | null>(null);
  // Applied from an effect, so the upload lands on the latest question and not the one from before it started.
  useEffect(() => {
    if (!uploaded) return;
    onChange(uploaded);
    setUploaded(null);
  }, [uploaded]);

  const upload = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      setUploaded(await uploadPicture(file));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (image)
    return (
      <div className="wk-pic">
        <img src={image.small ?? image.src} alt={`Picture for question ${index + 1}`} />
        <Button onClick={() => onChange(undefined)}>
          {Icon.trash} Remove picture
        </Button>
      </div>
    );
  return (
    <div className="wk-fields wk-picf">
      <label className={`wk-btn ${busy ? "opacity-60" : ""}`}>
        {Icon.plus} {busy ? "Uploading…" : "Upload picture"}
        <input
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file);
          }}
        />
      </label>
      <span className="wk-field">or</span>
      <input className="wk-in wk-link" type="url" placeholder="https://…" aria-label={`Picture link for question ${index + 1}`} value={link} onChange={(e) => setLink(e.target.value)} />
      <Button
        disabled={!isLink(link.trim())}
        onClick={() => {
          onChange({ src: link.trim() });
          setLink("");
        }}
      >
        Use link
      </Button>
      {error && <p className="wk-err basis-full">{error}</p>}
    </div>
  );
};
