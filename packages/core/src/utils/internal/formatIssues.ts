import type { StandardIssue } from "src/types/StandardIssue";

const formatIssue = ({ message, path }: StandardIssue) => {
  const place = Array.from(path ?? [], (segment) =>
    (typeof segment === "object" ? segment.key : segment).toString(),
  ).join(".");

  if (place === "") {
    return message;
  }

  return `${place}: ${message}`;
};

/** What is wrong, and where. Only what the schema says about it, never the value itself. */
export const formatIssues = (issues: ArrayLike<StandardIssue>) =>
  Array.from(issues, formatIssue);
