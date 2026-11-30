/**
 * The year in titles like "JavaScript Interview Questions (2027)". It rolls
 * over every December, when people start searching for next year, and takes
 * effect on the next deploy or revalidation. Use it instead of typing a year.
 *
 * Its own module so client components can import it without pulling in the
 * rest of lib/seo/seo.
 */
const now = new Date();
export const SEO_YEAR = now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);
