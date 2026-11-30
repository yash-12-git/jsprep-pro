/**
 * The year in titles like "JavaScript Interview Questions (2027)". It rolls
 * over every December, when people start searching for next year, and takes
 * effect on the next deploy or revalidation. Use it instead of typing a year.
 *
 * Its own module so client components can import it without pulling in the
 * rest of lib/seo/seo.
 */
// India time, where most visitors are: Vercel's servers run on UTC, which would
// keep last year's titles until 05:30 IST on 1 December.
const now = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
export const SEO_YEAR = now.getUTCFullYear() + (now.getUTCMonth() === 11 ? 1 : 0);
