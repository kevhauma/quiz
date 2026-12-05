import { useRef, useState } from "react";

// The question's picture above the answers: the small copy, and the original full screen on a tap.
export const PhonePicture = ({ image, label }: { image: { src: string; small?: string }; label: string }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(false);
  return (
    <>
      <button
        type="button"
        className="pic"
        aria-label={`${label}, show full screen`}
        onClick={() => {
          setZoomed(true);
          dialog.current?.showModal();
        }}
      >
        <img src={image.small ?? image.src} alt="" />
      </button>
      <dialog ref={dialog} className="mq-zoom" aria-label={label} onClose={() => setZoomed(false)} onClick={() => dialog.current?.close()}>
        {zoomed && <img src={image.src} alt={label} />}
      </dialog>
    </>
  );
};
