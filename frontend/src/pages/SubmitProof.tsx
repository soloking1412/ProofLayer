import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAccount } from 'wagmi'
import { keccak256, toHex, formatEther } from 'viem'
import { useMilestone, useSubmitProof, useVerifyAuto, useVotePeer, useRefund } from '../hooks/useEscrow'

const STATUS_LABELS = ['Funded', 'Proof Submitted', 'Verified', 'Refunded']
const STATUS_COLORS = [
  'text-yellow-400',
  'text-blue-400',
  'text-emerald-400',
  'text-gray-400',
]

function shortAddr(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

function TxLink({ hash }: { hash: `0x${string}` | undefined }) {
  if (!hash) return null
  return (
    <a
      href={`https://sepolia.etherscan.io/tx/${hash}`}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs text-emerald-500 hover:text-emerald-300"
    >
      {hash.slice(0, 16)}...
    </a>
  )
}

export default function SubmitProof() {
  const { id } = useParams<{ id: string }>()
  const milestoneId = id ? BigInt(id) : undefined
  const { address } = useAccount()

  const { data: milestone, isLoading } = useMilestone(milestoneId)

  const submitProof = useSubmitProof()
  const verifyAuto = useVerifyAuto()
  const votePeer = useVotePeer()
  const refund = useRefund()

  const [proofInput, setProofInput] = useState('')
  const [expectedInput, setExpectedInput] = useState('')

  if (isLoading || !milestone) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <p className="text-gray-500 text-sm">{isLoading ? 'Loading...' : 'Milestone not found.'}</p>
      </div>
    )
  }

  const [funder, builder, amount, deadline, , , statusNum, modeNum] = milestone as [
    `0x${string}`, `0x${string}`, bigint, bigint, `0x${string}`, `0x${string}`, number, number, string
  ]

  const status = Number(statusNum)
  const mode = Number(modeNum)
  const deadlineDate = new Date(Number(deadline) * 1000)
  const isPastDeadline = Date.now() > Number(deadline) * 1000

  const isBuilder = address?.toLowerCase() === builder.toLowerCase()
  const isFunder = address?.toLowerCase() === funder.toLowerCase()

  function handleSubmitProof() {
    if (!milestoneId || !proofInput) return
    const hash = keccak256(toHex(proofInput))
    submitProof.submit(milestoneId, hash)
  }

  function handleVerifyAuto() {
    if (!milestoneId || !expectedInput) return
    const hash = keccak256(toHex(expectedInput))
    verifyAuto.verify(milestoneId, hash)
  }

  function handleVotePeer() {
    if (!milestoneId) return
    votePeer.vote(milestoneId)
  }

  function handleRefund() {
    if (!milestoneId) return
    refund.refund(milestoneId)
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Milestone #{id}</h1>
        <p className={`text-sm font-mono mt-1 ${STATUS_COLORS[status]}`}>
          {STATUS_LABELS[status]}
        </p>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-3 text-sm">
        <Row label="Funder">
          <a href={`https://sepolia.etherscan.io/address/${funder}`} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white font-mono">
            {shortAddr(funder)}
          </a>
        </Row>
        <Row label="Builder">
          <a href={`https://sepolia.etherscan.io/address/${builder}`} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-white font-mono">
            {shortAddr(builder)}
          </a>
        </Row>
        <Row label="Amount">
          <span className="text-white font-mono">{formatEther(amount)} ETH</span>
        </Row>
        <Row label="Deadline">
          <span className={`font-mono ${isPastDeadline && status === 0 ? 'text-red-400' : 'text-gray-300'}`}>
            {deadlineDate.toLocaleString()}
          </span>
        </Row>
        <Row label="Mode">
          <span className="text-gray-300 font-mono">{mode === 0 ? 'AUTO' : 'PEER'}</span>
        </Row>
      </div>

      <div className="flex gap-2 text-xs font-mono">
        {['Funded', 'Proof Submitted', 'Verified', 'Paid Out'].map((label, i) => (
          <div key={i} className="flex items-center gap-1">
            <span className={`w-2 h-2 rounded-full ${status >= i ? 'bg-emerald-500' : 'bg-gray-700'}`} />
            <span className={status >= i ? 'text-gray-300' : 'text-gray-600'}>{label}</span>
            {i < 3 && <span className="text-gray-700 ml-1">→</span>}
          </div>
        ))}
      </div>

      {isBuilder && status === 0 && (
        <section className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-3">
          <h2 className="text-sm font-semibold text-gray-300">Submit proof</h2>
          <p className="text-xs text-gray-500">Paste the exact string you used (CI run ID, tx hash, etc). It will be hashed before submitting.</p>
          <input
            type="text"
            placeholder="github-actions-run-8834792013"
            value={proofInput}
            onChange={e => setProofInput(e.target.value)}
          />
          <button
            onClick={handleSubmitProof}
            disabled={submitProof.isPending || submitProof.isConfirming || !proofInput}
            className="w-full py-2 bg-blue-700 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            {submitProof.isPending ? 'Confirm...' : submitProof.isConfirming ? 'Confirming...' : 'Submit Proof'}
          </button>
          {submitProof.isSuccess && <TxLink hash={submitProof.hash} />}
          {submitProof.error && <p className="text-red-400 text-xs">{submitProof.error.message}</p>}
        </section>
      )}

      {isFunder && status === 1 && mode === 0 && (
        <section className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-3">
          <h2 className="text-sm font-semibold text-gray-300">Verify (AUTO)</h2>
          <p className="text-xs text-gray-500">Enter the expected proof string. Contract checks if the builder submitted the same hash.</p>
          <input
            type="text"
            placeholder="github-actions-run-8834792013"
            value={expectedInput}
            onChange={e => setExpectedInput(e.target.value)}
          />
          <button
            onClick={handleVerifyAuto}
            disabled={verifyAuto.isPending || verifyAuto.isConfirming || !expectedInput}
            className="w-full py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            {verifyAuto.isPending ? 'Confirm...' : verifyAuto.isConfirming ? 'Confirming...' : 'Verify & Release'}
          </button>
          {verifyAuto.isSuccess && <TxLink hash={verifyAuto.hash} />}
          {verifyAuto.error && <p className="text-red-400 text-xs">{verifyAuto.error.message}</p>}
        </section>
      )}

      {status === 1 && mode === 1 && (
        <section className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-3">
          <h2 className="text-sm font-semibold text-gray-300">Vouch (PEER)</h2>
          <p className="text-xs text-gray-500">Any wallet can vouch for this milestone. Quorum = 1 for MVP.</p>
          <button
            onClick={handleVotePeer}
            disabled={votePeer.isPending || votePeer.isConfirming}
            className="w-full py-2 bg-purple-700 hover:bg-purple-600 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            {votePeer.isPending ? 'Confirm...' : votePeer.isConfirming ? 'Confirming...' : 'Vouch'}
          </button>
          {votePeer.isSuccess && <TxLink hash={votePeer.hash} />}
          {votePeer.error && <p className="text-red-400 text-xs">{votePeer.error.message}</p>}
        </section>
      )}

      {isFunder && isPastDeadline && (status === 0 || status === 1) && (
        <section className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-3">
          <h2 className="text-sm font-semibold text-gray-300">Reclaim funds</h2>
          <p className="text-xs text-gray-500">Deadline has passed. You can recover the escrowed ETH.</p>
          <button
            onClick={handleRefund}
            disabled={refund.isPending || refund.isConfirming}
            className="w-full py-2 bg-red-800 hover:bg-red-700 text-white text-sm rounded-lg transition-colors disabled:opacity-50"
          >
            {refund.isPending ? 'Confirm...' : refund.isConfirming ? 'Confirming...' : 'Refund'}
          </button>
          {refund.isSuccess && <TxLink hash={refund.hash} />}
          {refund.error && <p className="text-red-400 text-xs">{refund.error.message}</p>}
        </section>
      )}
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-500 text-xs uppercase tracking-wider">{label}</span>
      <span>{children}</span>
    </div>
  )
}
