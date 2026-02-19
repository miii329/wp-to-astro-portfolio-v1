import { promises as fs } from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const sourceOutput = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(rootDir, "../wp-migration/output");

const srcPostsDir = path.join(sourceOutput, "posts");
const srcPagesDir = path.join(sourceOutput, "pages");

const destPostsContentDir = path.join(rootDir, "src/content/posts");
const destPagesContentDir = path.join(rootDir, "src/content/sitePages");
const destPostImagesDir = path.join(rootDir, "public/images/posts");

function slugifyBase(input) {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s　]+/g, "-")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function fallbackSlug(input) {
  const hex = Buffer.from(input, "utf8").toString("hex").slice(0, 12);
  return `entry-${hex}`;
}

function createUniqueSlug(baseInput, usedSlugs) {
  let slug = slugifyBase(baseInput);
  if (!slug) {
    slug = fallbackSlug(baseInput);
  }

  const original = slug;
  let index = 2;
  while (usedSlugs.has(slug)) {
    slug = `${original}-${index}`;
    index += 1;
  }

  usedSlugs.add(slug);
  return slug;
}

async function resetDirs() {
  await fs.rm(destPostsContentDir, { recursive: true, force: true });
  await fs.rm(destPagesContentDir, { recursive: true, force: true });
  await fs.rm(destPostImagesDir, { recursive: true, force: true });

  await fs.mkdir(destPostsContentDir, { recursive: true });
  await fs.mkdir(destPagesContentDir, { recursive: true });
  await fs.mkdir(destPostImagesDir, { recursive: true });
}

async function readSubdirectories(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

async function copyFileIfExists(fromPath, toPath) {
  try {
    await fs.access(fromPath);
  } catch {
    return false;
  }
  await fs.mkdir(path.dirname(toPath), { recursive: true });
  await fs.copyFile(fromPath, toPath);
  return true;
}

async function migratePosts() {
  const sourceDirs = await readSubdirectories(srcPostsDir);
  const usedSlugs = new Set();
  let migratedCount = 0;
  let copiedImages = 0;

  for (const folderName of sourceDirs) {
    const slug = createUniqueSlug(folderName, usedSlugs);
    const srcMarkdownPath = path.join(srcPostsDir, folderName, "index.md");
    const destMarkdownPath = path.join(destPostsContentDir, `${slug}.md`);

    try {
      const markdown = await fs.readFile(srcMarkdownPath, "utf8");
      await fs.writeFile(destMarkdownPath, markdown, "utf8");
      migratedCount += 1;
    } catch {
      continue;
    }

    const srcImageDir = path.join(srcPostsDir, folderName, "images");
    const destImageDir = path.join(destPostImagesDir, slug);
    try {
      const imageEntries = await fs.readdir(srcImageDir, {
        withFileTypes: true,
      });
      const files = imageEntries.filter((entry) => entry.isFile());
      if (files.length > 0) {
        await fs.mkdir(destImageDir, { recursive: true });
      }

      for (const file of files) {
        const copied = await copyFileIfExists(
          path.join(srcImageDir, file.name),
          path.join(destImageDir, file.name),
        );
        if (copied) {
          copiedImages += 1;
        }
      }
    } catch {
      continue;
    }
  }

  return { migratedCount, copiedImages };
}

async function migratePages() {
  const sourceDirs = await readSubdirectories(srcPagesDir);
  const usedSlugs = new Set();
  let migratedCount = 0;

  for (const folderName of sourceDirs) {
    const slug = createUniqueSlug(folderName, usedSlugs);
    const srcMarkdownPath = path.join(srcPagesDir, folderName, "index.md");
    const destMarkdownPath = path.join(destPagesContentDir, `${slug}.md`);

    try {
      const markdown = await fs.readFile(srcMarkdownPath, "utf8");
      await fs.writeFile(destMarkdownPath, markdown, "utf8");
      migratedCount += 1;
    } catch {
      continue;
    }
  }

  return { migratedCount };
}

async function main() {
  try {
    await fs.access(sourceOutput);
  } catch {
    console.error(`[migrate:wp] source output not found: ${sourceOutput}`);
    process.exit(1);
  }

  await resetDirs();
  const postsResult = await migratePosts();
  const pagesResult = await migratePages();

  console.log(`[migrate:wp] source: ${sourceOutput}`);
  console.log(`[migrate:wp] posts migrated: ${postsResult.migratedCount}`);
  console.log(`[migrate:wp] post images copied: ${postsResult.copiedImages}`);
  console.log(`[migrate:wp] pages migrated: ${pagesResult.migratedCount}`);
  console.log("[migrate:wp] done");
}

main();
