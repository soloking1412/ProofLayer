import { useReadContract, useReadContracts } from 'wagmi'
import { PROOFCRED_ADDRESS, PROOFCRED_ABI } from '../contracts'

export function useCredsOf(address: `0x${string}` | undefined) {
  return useReadContract({
    address: PROOFCRED_ADDRESS,
    abi: PROOFCRED_ABI,
    functionName: 'credsOf',
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  })
}

export function useCredData(tokenId: bigint) {
  return useReadContract({
    address: PROOFCRED_ADDRESS,
    abi: PROOFCRED_ABI,
    functionName: 'credData',
    args: [tokenId],
  })
}

export function useMultipleCredData(tokenIds: bigint[]) {
  return useReadContracts({
    contracts: tokenIds.map((id) => ({
      address: PROOFCRED_ADDRESS,
      abi: PROOFCRED_ABI,
      functionName: 'credData' as const,
      args: [id] as const,
    })),
    query: { enabled: tokenIds.length > 0 },
  })
}
