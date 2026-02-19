import { defineCollection, z } from "astro:content";

const posts = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    date: z.coerce.date().optional(),
    categories: z.array(z.string()).optional(),
    coverImage: z.string().optional(),
  }),
});

const sitePages = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    date: z.coerce.date().optional(),
  }),
});

export const collections = {
  posts,
  sitePages,
};
