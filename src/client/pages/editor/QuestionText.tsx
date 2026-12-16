import type { Image } from "../../../shared/protocol.ts";
import { PictureField } from "./PictureField.tsx";

// The question sign, with its picture (or the button to add one) inside it.
export const QuestionText = ({ text, image, index, onText, onImage }: {
  text: string;
  image?: Image;
  index: number;
  onText: (text: string) => void;
  onImage: (image: Image | undefined) => void;
}) => (
  <div className="wk-qwrap">
    <textarea className="wk-qtext" aria-label={`Question ${index + 1}`} rows={2} maxLength={300} placeholder="Question" value={text} onChange={(e) => onText(e.target.value)} />
    <PictureField image={image} index={index} onChange={onImage} />
  </div>
);
