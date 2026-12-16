import type { Image } from "../../../shared/protocol.ts";
import { PictureField } from "./PictureField.tsx";
import { useIssues } from "./issues.tsx";

// The question sign, with its picture (or the button to add one) inside it.
export const QuestionText = ({ text, image, index, onText, onImage }: {
  text: string;
  image?: Image;
  index: number;
  onText: (text: string) => void;
  onImage: (image: Image | undefined) => void;
}) => {
  const textIssues = useIssues(`questions.${index}.text`);
  const imageIssues = useIssues(`questions.${index}.image`);
  return (
    <>
      <div className="wk-qwrap">
        <textarea className="wk-qtext" aria-label={`Question ${index + 1}`} rows={2} maxLength={300} placeholder="Question" {...textIssues.field} value={text} onChange={(e) => onText(e.target.value)} />
        <PictureField image={image} index={index} onChange={onImage} />
      </div>
      {textIssues.messages}
      {imageIssues.messages}
    </>
  );
};
