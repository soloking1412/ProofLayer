import { BrowserRouter, Routes, Route, Link, NavLink, useNavigate } from 'react-router-dom'
import { WagmiProvider, useAccount, useConnect, useDisconnect } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { config } from './wagmi'
import CreateMilestone from './pages/CreateMilestone'
import SubmitProof from './pages/SubmitProof'
import Profile from './pages/Profile'
import './index.css'

const queryClient = new QueryClient()

function WalletButton() {
  const { address, isConnected } = useAccount()
  const { connect, connectors } = useConnect()
  const { disconnect } = useDisconnect()
  const navigate = useNavigate()

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(`/profile/${address}`)}
          className="text-xs text-gray-400 hover:text-white font-mono transition-colors"
        >
          {address.slice(0, 6)}...{address.slice(-4)}
        </button>
        <button
          onClick={() => disconnect()}
          className="text-xs text-gray-600 hover:text-gray-400 transition-colors"
        >
          disconnect
        </button>
      </div>
    )
  }

  return (
    <button
      onClick={() => connect({ connector: connectors[0] })}
      className="text-xs bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1.5 rounded transition-colors"
    >
      Connect wallet
    </button>
  )
}

function Nav() {
  return (
    <nav className="border-b border-gray-800 px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <Link to="/" className="text-white font-bold text-sm tracking-tight">
          ProofLayer
        </Link>
        <NavLink
          to="/create"
          className={({ isActive }) =>
            `text-xs transition-colors ${isActive ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`
          }
        >
          create
        </NavLink>
      </div>
      <WalletButton />
    </nav>
  )
}

function Landing() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 space-y-12">
      <div className="space-y-4">
        <p className="text-emerald-500 text-xs font-mono uppercase tracking-widest">On-chain milestone verification</p>
        <h1 className="text-4xl font-bold text-white leading-tight">
          No managers.<br />No lawyers.<br />No trust required.
        </h1>
        <p className="text-gray-400 text-base leading-relaxed max-w-lg">
          Lock funds in escrow. Builder submits proof. Contract verifies — automatically or by peer quorum.
          Every completed milestone mints a soulbound credential to the builder's wallet.
        </p>
      </div>

      <div className="flex gap-3">
        <Link
          to="/create"
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          Create milestone
        </Link>
        <a
          href="https://sepolia.etherscan.io"
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 border border-gray-700 hover:border-gray-500 text-gray-300 text-sm rounded-lg transition-colors"
        >
          Sepolia Etherscan
        </a>
      </div>

      <div className="grid grid-cols-3 gap-4 text-sm">
        {[
          { label: 'Escrow', desc: 'Funds locked until verified' },
          { label: 'Proof', desc: 'Hash match or peer quorum' },
          { label: 'Credential', desc: 'Soulbound NFT, on-chain' },
        ].map(({ label, desc }) => (
          <div key={label} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
            <p className="text-white font-semibold text-xs mb-1">{label}</p>
            <p className="text-gray-500 text-xs">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function AppInner() {
  return (
    <div className="min-h-screen bg-gray-950">
      <Nav />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/create" element={<CreateMilestone />} />
        <Route path="/milestone/:id" element={<SubmitProof />} />
        <Route path="/profile/:address" element={<Profile />} />
      </Routes>
    </div>
  )
}

export default function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppInner />
        </BrowserRouter>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
