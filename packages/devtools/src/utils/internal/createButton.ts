import { createElement } from "src/utils/internal/createElement";

export const createButton = (
  className: string,
  label: string,
  press: () => void,
) => {
  const button = createElement("button", className, label);

  button.type = "button";
  button.addEventListener("click", press);

  return button;
};
