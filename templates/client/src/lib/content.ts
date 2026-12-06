import raw from "@/content/content.json";

export type Service = { name: string; description?: string };
export type Work = { title: string; description?: string; url?: string };

/** The site's own copy, written by the client. Empty until it is; an empty list means the section is not rendered. */
export const services = raw.services as Service[];
export const work = raw.work as Work[];
