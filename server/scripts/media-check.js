import { loadEnvFile } from '../config.js'
import { createCloudinary, readCloudinaryConfig } from '../lib/cloudinary.js'

/**
 * Checks the Cloudinary settings in .env without uploading anything:
 *   npm run media:check
 * Never prints the API secret.
 */
async function main() {
  loadEnvFile()

  let config
  try {
    config = readCloudinaryConfig()
  } catch (error) {
    console.error(`✗ ${error.message}`)
    return 1
  }
  if (!config) {
    console.error('✗ Cloudinary is not configured, so uploads are off.')
    console.error('  Add CLOUDINARY_URL to .env (see .env.example), then run this again.')
    return 1
  }

  const cloudinary = createCloudinary(config)
  try {
    await cloudinary.ping()
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      console.error(`✗ Cloudinary refused the API key or secret for cloud "${config.cloudName}".`)
      console.error('  Copy the API environment variable again from the Cloudinary dashboard (Settings → API Keys).')
    } else if (error.status === 404) {
      console.error(`✗ Cloudinary does not know a cloud called "${config.cloudName}". Check the cloud name.`)
    } else {
      console.error(`✗ ${error.message}`)
    }
    return 1
  }

  let mode
  try {
    mode = await cloudinary.folderMode()
  } catch (error) {
    console.error(`✗ The keys work, but Cloudinary did not say how this account files uploads (${error.message}).`)
    console.error('  Set CLOUDINARY_FOLDER_MODE=dynamic in .env (accounts made since June 2024) or =fixed (older accounts).')
    return 1
  }

  console.log(`✓ Cloudinary accepted the keys for cloud "${config.cloudName}".`)
  console.log(`  Uploads will be stored in the folder "${config.folder}", one sub-folder per wedding.`)
  console.log(`  Folder mode: ${mode}${config.folderMode ? ' (set in CLOUDINARY_FOLDER_MODE)' : ''}.`)
  console.log('  Restart the server (npm run dev or npm start) to turn uploads on.')
  return 0
}

process.exitCode = await main()
