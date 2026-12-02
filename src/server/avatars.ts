import { readdirSync } from "node:fs";

const MIN_AVATARS = 16;

// Every square .svg/.png in public/avatars is an avatar. Fewer than 16 and the server refuses to start.
export const loadAvatars = (dir = "public/avatars"): string[] => {
  const files = readdirSync(dir).filter((file) => /\.(svg|png)$/i.test(file)).sort();
  if (files.length < MIN_AVATARS)
    throw new Error(`Found ${files.length} avatar files in ${dir}; at least ${MIN_AVATARS} are needed (square .svg or .png, one per player).`);
  return files;
};
