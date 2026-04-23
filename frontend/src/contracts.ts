import escrowJson from './abis/escrow.json'
import proofCredJson from './abis/proofcred.json'

export const ESCROW_ADDRESS = (import.meta.env.VITE_ESCROW_ADDRESS ?? '0x0000000000000000000000000000000000000000') as `0x${string}`
export const PROOFCRED_ADDRESS = (import.meta.env.VITE_PROOFCRED_ADDRESS ?? '0x0000000000000000000000000000000000000000') as `0x${string}`

export const ESCROW_ABI = escrowJson.abi as const
export const PROOFCRED_ABI = proofCredJson.abi as const
