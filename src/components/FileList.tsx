import type { ReactNode } from "react";
import type { FileLink } from "@/lib/homework-files";

// Download links, each with an optional action next to it (remove).
export function FileList({ files, action }: { files: FileLink[]; action?: (file: FileLink) => ReactNode }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {files.map((file) => (
        <li key={file.id} className="flex items-center gap-3 rounded-sm border border-border bg-surface-0 px-3 py-2 text-sm">
          <a href={file.url ?? undefined} className="font-semibold text-brand hover:underline">
            <bdi>{file.name}</bdi>
          </a>
          {action?.(file)}
        </li>
      ))}
    </ul>
  );
}
