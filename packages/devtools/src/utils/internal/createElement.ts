export const createElement = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  ...children: (Node | string)[]
) => {
  const element = document.createElement(tag);

  element.className = className;
  element.append(...children);

  return element;
};
