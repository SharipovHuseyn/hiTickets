import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { getPayload } from 'payload'

import config from '../../../payload.config'
import { syncHotelMetapolicyIcons } from '../services/hotel-metapolicy-icons-sync'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') })

async function main(): Promise<void> {
  const payload = await getPayload({ config })

  try {
    await syncHotelMetapolicyIcons(payload)
    payload.logger.info('[sync-hotel-metapolicies] Completed successfully')
    process.exit(0)
  } catch (error) {
    payload.logger.error({ err: error }, '[sync-hotel-metapolicies] Failed')
    process.exit(1)
  }
}

void main()
