/** YouTube watch or short URL → video id (null for anything else). */
export const youtubeId = (href: string) => /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/.exec(href)?.[1] ?? null;
