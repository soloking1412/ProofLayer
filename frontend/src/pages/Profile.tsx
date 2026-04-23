import { useParams, Link } from 'react-router-dom'
import { useCredsOf, useMultipleCredData } from '../hooks/useProofCred'
import { PROOFCRED_ADDRESS } from '../contracts'

function shortAddr(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

function CredCard({ tokenId, data }: {
  tokenId: bigint
  data: [bigint, string, `0x${string}`, bigint, string] | undefined
}) {
  if (!data) return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 animate-pulse h-40" />
  )

  const [milestoneId, funder, , timestamp, ecosystemTag] = data
  const date = new Date(Number(timestamp) * 1000)

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-5 space-y-3">
      <div className="flex justify-between items-start">
        <span className="inline-block bg-emerald-900/40 border border-emerald-800 text-emerald-400 text-xs px-2 py-1 rounded font-mono">
          {ecosystemTag}
        </span>
        <span className="text-gray-600 text-xs font-mono">#{tokenId.toString()}</span>
      </div>

      <div className="space-y-1 text-xs font-mono">
        <div className="flex justify-between">
          <span className="text-gray-500">Milestone</span>
          <Link to={`/milestone/${milestoneId}`} className="text-gray-300 hover:text-white">
            #{milestoneId.toString()}
          </Link>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Funder</span>
          <a
            href={`https://sepolia.etherscan.io/address/${funder}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-300 hover:text-white"
          >
            {shortAddr(funder)}
          </a>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Verified</span>
          <span className="text-gray-300">{date.toLocaleDateString()}</span>
        </div>
      </div>

      <a
        href={`https://sepolia.etherscan.io/token/${PROOFCRED_ADDRESS}?a=${tokenId}`}
        target="_blank"
        rel="noopener noreferrer"
        className="block text-xs text-emerald-600 hover:text-emerald-400 font-mono"
      >
        View on Etherscan →
      </a>
    </div>
  )
}

function CredList({ tokenIds }: { tokenIds: bigint[] }) {
  const { data: results } = useMultipleCredData(tokenIds)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {tokenIds.map((id, i) => {
        const result = results?.[i]
        const data = result?.status === 'success' ? result.result as [bigint, string, `0x${string}`, bigint, string] : undefined
        return <CredCard key={id.toString()} tokenId={id} data={data} />
      })}
    </div>
  )
}

export default function Profile() {
  const { address } = useParams<{ address: string }>()
  const { data: tokenIds, isLoading } = useCredsOf(address as `0x${string}` | undefined)

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Builder profile</h1>
        <p className="text-gray-500 font-mono text-sm mt-1 break-all">{address}</p>
      </div>

      {isLoading && (
        <p className="text-gray-500 text-sm">Loading credentials...</p>
      )}

      {!isLoading && tokenIds && tokenIds.length === 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-8 text-center">
          <p className="text-gray-400 text-sm">No verified milestones yet.</p>
        </div>
      )}

      {tokenIds && tokenIds.length > 0 && (
        <>
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold text-white">{tokenIds.length}</span>
            <span className="text-gray-400 text-sm">verified milestone{tokenIds.length !== 1 ? 's' : ''}</span>
          </div>
          <CredList tokenIds={[...tokenIds]} />
        </>
      )}
    </div>
  )
}
