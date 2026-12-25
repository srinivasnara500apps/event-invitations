import { createServerlessHandler } from '../server/serverless.js'

/**
 * Vercel's entry point. Built files are served by Vercel's CDN; every other request (pages and the
 * API) is sent here by the rewrite in vercel.json.
 */
export default createServerlessHandler()
