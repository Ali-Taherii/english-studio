import { adminClient } from "@/lib/auth/supabase";
import { UserError } from "@/lib/forms";

// The private "homework" bucket. Files go straight from the browser to storage with a one-time
// upload link (they can be larger than a server action accepts) and come back through
// short-lived download links. Callers must have checked that the person may touch the file.

const bucket = "homework";
export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 5;
const types: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  mp3: "audio/mpeg",
};
export const accept = Object.keys(types).map((extension) => `.${extension}`).join(",");

export type Upload = { url: string; path: string; type: string };

export async function createUpload(folder: string, name: string, size: number): Promise<Upload> {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  if (!Object.hasOwn(types, extension)) throw new UserError("file_type");
  if (!(size > 0 && size <= MAX_BYTES)) throw new UserError("file_size");

  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const { data, error } = await adminClient().storage.from(bucket).createSignedUploadUrl(path);
  if (error) throw error;
  return { url: data.signedUrl, path, type: types[extension] };
}

export async function fileExists(path: string): Promise<boolean> {
  return (await adminClient().storage.from(bucket).exists(path)).data;
}

export async function deleteFiles(paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await adminClient().storage.from(bucket).remove(paths);
  if (error) console.error(error);
}

export type FileRow = { id: string; file_name: string; storage_path: string };
export type FileLink = { id: string; name: string; url: string | null };

// Links that work for an hour and save the file under its own name.
export async function fileLinks(files: FileRow[]): Promise<FileLink[]> {
  const storage = adminClient().storage.from(bucket);
  return Promise.all(
    files.map(async (file) => {
      const { data } = await storage.createSignedUrl(file.storage_path, 3600, { download: file.file_name });
      return { id: file.id, name: file.file_name, url: data?.signedUrl ?? null };
    }),
  );
}
