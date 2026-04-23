import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseEther } from 'viem'
import { ESCROW_ADDRESS, ESCROW_ABI } from '../contracts'

export function useMilestone(id: bigint | undefined) {
  return useReadContract({
    address: ESCROW_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'milestones',
    args: id !== undefined ? [id] : undefined,
    query: { enabled: id !== undefined },
  })
}

export function useCreateMilestone() {
  const { data: hash, writeContract, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  function create(params: {
    builder: `0x${string}`
    deadline: bigint
    specHash: `0x${string}`
    mode: number
    ecosystemTag: string
    amountEth: string
  }) {
    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'createMilestone',
      args: [params.builder, params.deadline, params.specHash, params.mode, params.ecosystemTag],
      value: parseEther(params.amountEth),
    })
  }

  return { create, hash, isPending, isConfirming, isSuccess, error }
}

export function useSubmitProof() {
  const { data: hash, writeContract, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  function submit(milestoneId: bigint, proofHash: `0x${string}`) {
    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'submitProof',
      args: [milestoneId, proofHash],
    })
  }

  return { submit, hash, isPending, isConfirming, isSuccess, error }
}

export function useVerifyAuto() {
  const { data: hash, writeContract, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  function verify(milestoneId: bigint, expectedHash: `0x${string}`) {
    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'verifyAuto',
      args: [milestoneId, expectedHash],
    })
  }

  return { verify, hash, isPending, isConfirming, isSuccess, error }
}

export function useVotePeer() {
  const { data: hash, writeContract, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  function vote(milestoneId: bigint) {
    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'votePeer',
      args: [milestoneId],
    })
  }

  return { vote, hash, isPending, isConfirming, isSuccess, error }
}

export function useRefund() {
  const { data: hash, writeContract, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  function refund(milestoneId: bigint) {
    writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'refund',
      args: [milestoneId],
    })
  }

  return { refund, hash, isPending, isConfirming, isSuccess, error }
}
