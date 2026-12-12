import { existsSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";

export function findRepoRoot(start: string): string {
  let dir = resolve(start);
  while (true) {
    if (existsSync(join(dir, ".git"))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      return resolve(start);
    }
    dir = parent;
  }
}

export function postSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug.length > 0 ? slug : "blog-post";
}

export function postPath(repoRoot: string, title: string): string {
  const postsDir = resolve(repoRoot, "posts");
  const filePath = resolve(postsDir, `${postSlug(title)}.md`);
  const prefix = postsDir.endsWith(sep) ? postsDir : `${postsDir}${sep}`;
  if (filePath !== postsDir && !filePath.startsWith(prefix)) {
    throw new Error("Post path must stay inside the posts folder.");
  }
  return filePath;
}
