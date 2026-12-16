/**
 * Feature 057: an image field with `alt` stores `{ src, alt }`; without it, or
 * in entries saved before it was turned on, a plain path. Both read the same.
 * `alt: ""` is a decorative picture; no `alt` key, one not described yet.
 */
export interface ImageValue {
	src: string;
	alt?: string;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** the picture's path, whatever the shape */
export const srcOf = (value: unknown): string => (isObject(value) ? String(value.src ?? '') : value == null ? '' : String(value)).trim();

/** its text: a string, "" when decorative, undefined when not written */
export const altOf = (value: unknown): string | undefined => (isObject(value) && typeof value.alt === 'string' ? value.alt : undefined);
