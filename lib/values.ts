import type { Option } from "./options";

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE = /^\+?[\d\s().-]{6,20}$/;

/** The value of the option with this label, or the text itself if it is new. */
export const valueOf = (text: string | undefined, options: Option[]) => {
  const typed = text?.trim() ?? "";
  const match = options.find(
    (o) => o.label.toLowerCase() === typed.toLowerCase(),
  );
  return match?.value ?? typed;
};
