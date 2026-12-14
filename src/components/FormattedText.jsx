import React from "react";

export default function FormattedText({ text, renderText = (value) => value }) {
  if (text == null) return null;

  const parts = String(text).split(
    /(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g
  );

  return (
    <>
      {parts.map((part, index) => {
        if (
          part.startsWith("**") &&
          part.endsWith("**") &&
          part.length > 4
        ) {
          return (
            <strong key={index}>
              {renderText(part.slice(2, -2))}
            </strong>
          );
        }

        if (
          part.startsWith("*") &&
          part.endsWith("*") &&
          part.length > 2
        ) {
          return (
            <em key={index}>
              {renderText(part.slice(1, -1))}
            </em>
          );
        }

        return (
          <React.Fragment key={index}>
            {renderText(part)}
          </React.Fragment>
        );
      })}
    </>
  );
}
export function stripTextFormatting(text) {
  return String(text ?? "").replace(
    /\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g,
    (_, bold, italic) => bold ?? italic
  );
}