import 'dotenv/config'

import { getPayload } from 'payload'
import config from '@payload-config'
import { syncRoomAmenities } from '../services/room-amenities-sync'

async function main(): Promise<void> {
  const payload = await getPayload({ config })
  await syncRoomAmenities(payload)
  process.exit(0)
}

main().catch((error) => {
  console.error('[room-amenities-sync] Failed:', error)
  process.exit(1)
})
