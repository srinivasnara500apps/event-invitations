/**
 * Application-level configuration.
 * Wedding-specific content does NOT belong here; it lives in the database and arrives through the API.
 */
export const appConfig = Object.freeze({
  /** Base path of the API, served by the same Node server as the pages (see server/). */
  apiBaseUrl: '/api',

  /** Slug opened when someone visits the site root. */
  defaultWeddingSlug: 'sai-krishna-weds-sri-lakshmi',

  /** Every wedding is displayed in its own local time zone (muhurtham times are fixed to the venue). */
  defaultTimeZone: 'Asia/Kolkata',
  defaultLocale: 'en-IN',

  /** Default length of a calendar entry when a function has no explicit end time. */
  defaultEventDurationMinutes: 120,

  entrance: {
    /** Number of petals released when the doors open (kept modest for low-end phones). */
    petalCount: 26,
  },

  music: {
    defaultVolume: 0.55,
    fadeInSeconds: 2.5,
  },

  rsvp: {
    maxGuests: 10,
  },
})
