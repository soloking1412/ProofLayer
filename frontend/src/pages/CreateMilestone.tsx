import { useState } from 'react'
import { keccak256, toHex } from 'viem'
import { useCreateMilestone } from '../hooks/useEscrow'

const ECOSYSTEMS = ['EVM', 'Solana', 'Cairo', 'Rust', 'Move']

async function uploadSpec(spec: object): Promise<string> {
  const { create } = await import('@web3-storage/w3up-client')
  const client = await create()
  const blob = new Blob([JSON.stringify(spec)], { type: 'application/json' })
  const file = new File([blob], 'spec.json')
  const cid = await client.uploadFile(file)
  return cid.toString()
}

export default function CreateMilestone() {
  const { create, hash, isPending, isConfirming, isSuccess, error } = useCreateMilestone()

  const [builder, setBuilder] = useState('')
  const [deadline, setDeadline] = useState('')
  const [ecosystem, setEcosystem] = useState('EVM')
  const [mode, setMode] = useState<0 | 1>(0)
  const [amount, setAmount] = useState('')
  const [title, setTitle] = useState('')
  const [deliverable, setDeliverable] = useState('')
  const [proofType, setProofType] = useState('')
  const [criteria, setCriteria] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setUploadError('')

    if (!builder || !deadline || !amount) return

    setUploading(true)
    let specHash: `0x${string}`

    try {
      const spec = { title, deliverable, proofType, criteria, ecosystem }
      const cid = await uploadSpec(spec)
      specHash = keccak256(toHex(cid))
    } catch {
      const spec = { title, deliverable, proofType, criteria, ecosystem }
      specHash = keccak256(toHex(JSON.stringify(spec)))
      setUploadError('IPFS upload failed — spec hashed locally.')
    } finally {
      setUploading(false)
    }

    const deadlineTs = BigInt(Math.floor(new Date(deadline).getTime() / 1000))

    create({
      builder: builder as `0x${string}`,
      deadline: deadlineTs,
      specHash,
      mode,
      ecosystemTag: ecosystem,
      amountEth: amount,
    })
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold text-white mb-2">Create Milestone</h1>
      <p className="text-gray-400 text-sm mb-8">
        Funds are locked until proof is verified. No intermediaries.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Parties</h2>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Builder address</label>
            <input
              type="text"
              placeholder="0x..."
              value={builder}
              onChange={e => setBuilder(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Deadline</label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Amount (ETH)</label>
              <input
                type="number"
                placeholder="0.1"
                step="0.001"
                min="0"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Ecosystem</label>
              <select
                value={ecosystem}
                onChange={e => setEcosystem(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 text-gray-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
              >
                {ECOSYSTEMS.map(e => <option key={e}>{e}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Verification</label>
              <div className="flex gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => setMode(0)}
                  className={`flex-1 py-2 text-sm rounded-md border transition-colors ${
                    mode === 0
                      ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                      : 'border-gray-700 text-gray-400'
                  }`}
                >
                  AUTO
                </button>
                <button
                  type="button"
                  onClick={() => setMode(1)}
                  className={`flex-1 py-2 text-sm rounded-md border transition-colors ${
                    mode === 1
                      ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                      : 'border-gray-700 text-gray-400'
                  }`}
                >
                  PEER
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-gray-900 border border-gray-800 rounded-lg p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Spec</h2>
          <p className="text-xs text-gray-500">Stored on IPFS. The hash goes on-chain as the spec commitment.</p>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Title</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Deploy indexer to mainnet" />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Deliverable</label>
            <textarea value={deliverable} onChange={e => setDeliverable(e.target.value)} placeholder="What exactly gets built or shipped?" />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Proof type</label>
            <input type="text" value={proofType} onChange={e => setProofType(e.target.value)} placeholder="GitHub Actions run hash / deployment tx / audit report hash" />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Acceptance criteria</label>
            <textarea value={criteria} onChange={e => setCriteria(e.target.value)} placeholder="How do we know it's done?" />
          </div>
        </section>

        {uploadError && (
          <p className="text-yellow-500 text-xs">{uploadError}</p>
        )}

        {error && (
          <p className="text-red-400 text-xs">{error.message}</p>
        )}

        {isSuccess && hash && (
          <div className="bg-emerald-900/20 border border-emerald-800 rounded-lg p-4">
            <p className="text-emerald-400 text-sm font-semibold mb-1">Milestone created</p>
            <a
              href={`https://sepolia.etherscan.io/tx/${hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-gray-400 hover:text-white break-all"
            >
              {hash}
            </a>
          </div>
        )}

        <button
          type="submit"
          disabled={isPending || isConfirming || uploading}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50"
        >
          {uploading
            ? 'Uploading spec...'
            : isPending
            ? 'Confirm in wallet...'
            : isConfirming
            ? 'Waiting for confirmation...'
            : 'Create & Fund'}
        </button>
      </form>
    </div>
  )
}
