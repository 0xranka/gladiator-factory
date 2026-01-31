import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ethers } from 'ethers'
import { Swords, Wallet, Zap, Trophy, Code2, Play, Shield, Heart, Cpu, Timer } from 'lucide-react'
import useWallet from './hooks/useWallet'
import useContracts from './hooks/useContracts'
import MultiplayerLobby from './components/MultiplayerLobby'
import './App.css'

// Default strategies with thematic icons
const defaultStrategies = [
  {
    id: 'aggressive',
    name: '🔥 Berserker',
    icon: '🔥',
    description: 'Pure aggression! Always attacks, goes for kill when enemy is weak.',
    code: `function decideAction(self, enemy, turn) {
  if (enemy.hp < 30) return 'HEAVY_ATTACK';
  return 'ATTACK';
}`
  },
  {
    id: 'defensive',
    name: '🏰 Fortress',
    icon: '🏰',
    description: 'Impenetrable defense! Heals when hurt, waits for openings.',
    code: `function decideAction(self, enemy, turn) {
  if (self.hp < 25) return 'HEAL';
  if (self.hp < 40) return 'DEFEND';
  return 'ATTACK';
}`
  },
  {
    id: 'balanced',
    name: '⚖️ Tactician',
    icon: '⚖️',
    description: 'Reads the battle! Adapts based on HP advantage.',
    code: `function decideAction(self, enemy, turn) {
  const hpDiff = self.hp - enemy.hp;
  if (hpDiff > 20) return 'HEAVY_ATTACK';
  if (hpDiff < -20) return 'DEFEND';
  return 'ATTACK';
}`
  },
  {
    id: 'assassin',
    name: '🗡️ Shadow Blade',
    icon: '🗡️',
    description: 'Patient killer! Defends early, executes when enemy HP is low.',
    code: `function decideAction(self, enemy, turn) {
  if (turn < 3) return 'DEFEND';
  if (enemy.hp < 25) return 'HEAVY_ATTACK';
  return 'ATTACK';
}`
  },
  {
    id: 'vampire',
    name: '🧛 Blood Knight',
    icon: '🧛',
    description: 'LIFE STEAL! Attack 14 = always +7 HP per hit. Outlasts everyone.',
    hasLifesteal: true,
    fixedStats: { hp: 80, attack: 14, defense: 8, speed: 5 },
    code: `function decideAction(self, enemy, turn) {
  if (self.hp < enemy.hp && turn % 2 === 0) return 'HEAL';
  if (enemy.hp < 20) return 'HEAVY_ATTACK';
  return 'ATTACK';
}`
  },
  {
    id: 'kamikaze',
    name: '💀 Kamikaze',
    icon: '💀',
    description: 'All or nothing! Heavy attacks only, ignores defense.',
    code: `function decideAction(self, enemy, turn) {
  return 'HEAVY_ATTACK';
}`
  }
]

// Hero Section
function Hero({ onStart, onConnect, address, isConnecting }) {
  return (
    <motion.div
      className="hero"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="hero-icon"
      >
        <Swords size={80} className="icon-glow" />
      </motion.div>

      <motion.h1
        className="hero-title"
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        GLADIATOR<br />FACTORY
      </motion.h1>

      <motion.p
        className="hero-subtitle"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        Create your AI fighter with natural language. Stake MON tokens.
        Battle other AIs. Winner takes all.
      </motion.p>

      <motion.div
        className="hero-badges"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.7 }}
      >
        <span className="badge">
          <Zap size={14} /> Powered by Monad
        </span>
        <span className="badge badge-success">
          <Code2 size={14} /> Claude AI Integration
        </span>
      </motion.div>

      <motion.div
        className="hero-cta"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        <button className="btn btn-primary btn-lg" onClick={onStart}>
          <Play size={20} /> Enter Arena
        </button>
        <button
          className="btn btn-outline btn-lg"
          onClick={onConnect}
          disabled={isConnecting}
        >
          <Wallet size={20} /> {address ? 'Wallet Connected' : isConnecting ? 'Connecting...' : 'Connect Wallet'}
        </button>
      </motion.div>

      <motion.div
        className="hero-stats"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <div className="hero-stat">
          <span className="hero-stat-value">1,234</span>
          <span className="hero-stat-label">Battles Today</span>
        </div>
        <div className="hero-stat">
          <span className="hero-stat-value">567</span>
          <span className="hero-stat-label">Active Gladiators</span>
        </div>
        <div className="hero-stat">
          <span className="hero-stat-value">89.5K</span>
          <span className="hero-stat-label">MON Staked</span>
        </div>
      </motion.div>
    </motion.div>
  )
}

function Header({ address, balance, onConnect, isConnecting, error, isMonadNetwork, onSwitchNetwork, onRefresh }) {
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await onRefresh()
    setTimeout(() => setIsRefreshing(false), 2000)
  }

  return (
    <header className="header glass">
      <div className="header-logo">
        <Swords size={28} />
        <span>Gladiator Factory</span>
      </div>

      <nav className="header-nav">
        <a href="#arena">Arena</a>
        <a href="#create">Create</a>
        <a href="#battles">Battles</a>
      </nav>

      <div className="header-actions">
        {error && <div className="header-error">{error}</div>}

        {address ? (
          <div className="wallet-info">
            <button
              className={`refresh-btn ${isRefreshing ? 'rotating' : ''}`}
              onClick={handleRefresh}
              title="Refresh RPC Connection"
            >
              <Cpu size={14} />
            </button>
            {isMonadNetwork ? (
              <span className="network-tag success">Monad Testnet</span>
            ) : (
              <button className="network-tag warning btn-blink" onClick={onSwitchNetwork}>
                Wrong Network (Switch)
              </button>
            )}
            <span className="balance">{balance} MON</span>
            <div className="wallet-btn connected">
              <Wallet size={18} />
              <span className="wallet-address">{address.slice(0, 6)}...{address.slice(-4)}</span>
            </div>
          </div>
        ) : (
          <button
            className="wallet-btn"
            onClick={onConnect}
            disabled={isConnecting}
          >
            {isConnecting ? (
              <div className="spinner-small" />
            ) : (
              <Wallet size={18} />
            )}
            {isConnecting ? 'Connecting...' : 'Connect Wallet'}
          </button>
        )}
      </div>
    </header>
  )
}

// Strategy Creator (Claude Panel) - With Real Claude API
function StrategyCreator({ onCreateGladiator }) {
  const [prompt, setPrompt] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [gladiatorName, setGladiatorName] = useState('')
  const [apiKey, setApiKey] = useState(localStorage.getItem('claude_api_key') || '')
  const [showApiInput, setShowApiInput] = useState(false)
  const [error, setError] = useState('')
  const [useRealAI, setUseRealAI] = useState(true)
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [generatedStats, setGeneratedStats] = useState(null)
  const [generatedLifesteal, setGeneratedLifesteal] = useState(false)

  // Save API key to localStorage
  const saveApiKey = (key) => {
    setApiKey(key)
    localStorage.setItem('claude_api_key', key)
  }

  const generateStrategy = async () => {
    setIsGenerating(true)
    setError('')
    setGeneratedStats(null)
    setGeneratedLifesteal(false)

    try {
      if (useRealAI && apiKey) {
        // Use real Claude API
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify({
            model: 'claude-3-haiku-20240307',
            max_tokens: 1024,
            system: `You are an AI battle strategy generator. Generate a JavaScript function and optional stats.
Return a JSON object with this structure:
{
  "code": "function decideAction(self, enemy, turn) { ... }",
  "stats": { "hp": 80, "attack": 14, "defense": 8, "speed": 5 },
  "hasLifesteal": boolean
}
- "stats": Include ONLY if the user explicitly asks for specific stats (e.g. "HP 50"). Otherwise return null.
- "hasLifesteal": Set true ONLY if user asks for 'lifesteal', 'vampire', 'blood', etc.
- Return ONLY the raw JSON string, no markdown formatting.`,
            messages: [{
              role: 'user',
              content: `Create a battle strategy based on: "${prompt}"`
            }]
          })
        })

        if (!response.ok) {
          throw new Error(`API Error: ${response.status}`)
        }

        const data = await response.json()
        let content = data.content?.[0]?.text || ''

        // robust JSON extraction
        try {
          // 1. Try removing markdown code blocks
          let jsonStr = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()

          // 2. If that fails (or leaves extra text), try finding the outermost {}
          if (!jsonStr.startsWith('{')) {
            const match = content.match(/\{[\s\S]*\}/)
            if (match) {
              jsonStr = match[0]
            }
          }

          const result = JSON.parse(jsonStr)
          setGeneratedCode(result.code)
          if (result.stats) {
            setGeneratedStats({
              hp: result.stats.hp !== undefined ? result.stats.hp : (50 + Math.floor(Math.random() * 51)),
              attack: result.stats.attack !== undefined ? result.stats.attack : (10 + Math.floor(Math.random() * 21)),
              defense: result.stats.defense !== undefined ? result.stats.defense : (5 + Math.floor(Math.random() * 16)),
              speed: result.stats.speed !== undefined ? result.stats.speed : (1 + Math.floor(Math.random() * 10))
            })
          }
          if (result.hasLifesteal) setGeneratedLifesteal(true)
        } catch (e) {
          // Fallback if not JSON
          console.warn('Failed to parse JSON, treating as code', e)
          // If parsing failed, we assume it's just code, but we can try to extract stats via regex from the prompt again just in case?
          // But effectively we accept the code.
          setGeneratedCode(content)

          // Try to extract stats from the content (maybe AI just wrote text like "HP: 50")?
          // This is getting complex, let's rely on standard fallback below if needed, 
          // but actually we are inside the 'useRealAI' block.
          // Let's just run the regex fallback on the PROMPT as a safety net if JSON parsing fails.
          // Try to extract stats from the content via regex if JSON failed
          const lowerPrompt = prompt.toLowerCase()
          const hpMatch = lowerPrompt.match(/hp\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/can\s*[:=]?\s*(\d+)/)
          const atkMatch = lowerPrompt.match(/attack\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/hasar\s*[:=]?\s*(\d+)/)
          const defMatch = lowerPrompt.match(/defense\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/defans\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/kalkan\s*[:=]?\s*(\d+)/)
          const spdMatch = lowerPrompt.match(/speed\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/hız\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/sürat\s*[:=]?\s*(\d+)/)

          if (hpMatch || atkMatch || defMatch || spdMatch) {
            setGeneratedStats({
              hp: hpMatch ? parseInt(hpMatch[1]) : 50 + Math.floor(Math.random() * 51),
              attack: atkMatch ? parseInt(atkMatch[1]) : 10 + Math.floor(Math.random() * 21),
              defense: defMatch ? parseInt(defMatch[1]) : 5 + Math.floor(Math.random() * 16),
              speed: spdMatch ? parseInt(spdMatch[1]) : 1 + Math.floor(Math.random() * 10)
            })
          }
        }

      } else {
        // Fallback to template-based generation
        await new Promise(resolve => setTimeout(resolve, 1000))

        let code = ''
        const lowerPrompt = prompt.toLowerCase()

        // Regex to extract stats from prompt if offline
        const hpMatch = lowerPrompt.match(/hp\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/can\s*[:=]?\s*(\d+)/)
        const atkMatch = lowerPrompt.match(/attack\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/hasar\s*[:=]?\s*(\d+)/)
        const defMatch = lowerPrompt.match(/defense\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/defans\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/kalkan\s*[:=]?\s*(\d+)/)
        const spdMatch = lowerPrompt.match(/speed\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/hız\s*[:=]?\s*(\d+)/) || lowerPrompt.match(/sürat\s*[:=]?\s*(\d+)/)

        if (hpMatch || atkMatch || defMatch || spdMatch) {
          setGeneratedStats({
            hp: hpMatch ? parseInt(hpMatch[1]) : 50 + Math.floor(Math.random() * 51),
            attack: atkMatch ? parseInt(atkMatch[1]) : 10 + Math.floor(Math.random() * 21),
            defense: defMatch ? parseInt(defMatch[1]) : 5 + Math.floor(Math.random() * 16),
            speed: spdMatch ? parseInt(spdMatch[1]) : 1 + Math.floor(Math.random() * 10)
          })
        }

        if (lowerPrompt.includes('life steal') || lowerPrompt.includes('can çal')) {
          setGeneratedLifesteal(true)
        }

        if (lowerPrompt.includes('agresif') || lowerPrompt.includes('aggressive') || lowerPrompt.includes('saldır')) {
          code = `function decideAction(self, enemy, turn) {
  // Aggressive strategy: "${prompt}"
  if (enemy.hp < 30) return 'HEAVY_ATTACK';
  if (self.hp > 50) return 'HEAVY_ATTACK';
  return 'ATTACK';
}`
        } else if (lowerPrompt.includes('defans') || lowerPrompt.includes('defensive') || lowerPrompt.includes('koru')) {
          code = `function decideAction(self, enemy, turn) {
  // Defensive strategy: "${prompt}"
  if (self.hp < 30) return 'HEAL';
  if (self.hp < 50) return 'DEFEND';
  return 'ATTACK';
}`
        } else if (lowerPrompt.includes('denge') || lowerPrompt.includes('balanced') || lowerPrompt.includes('akıllı')) {
          code = `function decideAction(self, enemy, turn) {
  // Balanced strategy: "${prompt}"
  const hpDiff = self.hp - enemy.hp;
  if (hpDiff > 25) return 'HEAVY_ATTACK';
  if (hpDiff < -25) return self.hp < 30 ? 'HEAL' : 'DEFEND';
  return 'ATTACK';
}`
        } else {
          code = `function decideAction(self, enemy, turn) {
  // Custom strategy: "${prompt}"
  if (turn < 2) return 'DEFEND';
  if (self.hp < 25) return 'HEAL';
  if (enemy.hp < 20) return 'HEAVY_ATTACK';
  return 'ATTACK';
}`
        }
        setGeneratedCode(code)
      }
    } catch (err) {
      console.error('Generation error:', err)
      setError(err.message || 'Failed to generate strategy')
    }

    setIsGenerating(false)
  }

  const useTemplate = (strategy) => {
    setPrompt(strategy.description)
    setGeneratedCode(strategy.code)
    setGladiatorName(strategy.name)
    setSelectedTemplate(strategy)
  }

  const handleCreate = () => {
    if (generatedCode) {
      // Use generated stats if available, otherwise template fixed stats, otherwise random
      const stats = generatedStats || selectedTemplate?.fixedStats || {
        hp: 50 + Math.floor(Math.random() * 51),
        attack: 10 + Math.floor(Math.random() * 21),
        defense: 5 + Math.floor(Math.random() * 16),
        speed: 1 + Math.floor(Math.random() * 10)
      }

      const hasLifesteal = generatedLifesteal || selectedTemplate?.hasLifesteal || false

      // Auto-generate name if missing to ensure button always works
      const finalName = gladiatorName || `Fighter ${Math.floor(Math.random() * 1000)}`

      onCreateGladiator({
        name: finalName,
        code: generatedCode,
        hasLifesteal,
        stats
      })

      // Do NOT reset form to allow mass creation / tweaking
      // Just clear stats slightly to refresh randoms if they re-click? 
      // Actually keeping them is better for "Deployment" simulation.
      // We only reset if user explicitly wants to.
    }
  }

  return (
    <motion.div
      className="creator-panel"
      initial={{ x: -50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <h2>
        <Code2 size={24} /> Create Your AI Fighter
      </h2>

      {/* API Key Section */}
      <div className="api-section">
        <div className="api-toggle">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={useRealAI}
              onChange={(e) => setUseRealAI(e.target.checked)}
            />
            <span>Use Real Claude AI</span>
            {useRealAI && <span className="badge badge-success">🤖 AI</span>}
          </label>
          {useRealAI && (
            <button
              className="btn-small"
              onClick={() => setShowApiInput(!showApiInput)}
            >
              {apiKey ? '🔑 Key Set' : '⚙️ Set API Key'}
            </button>
          )}
        </div>

        {showApiInput && (
          <motion.div
            className="api-input-section"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
          >
            <input
              type="password"
              className="input"
              placeholder="Enter your Claude API key (sk-ant-...)"
              value={apiKey}
              onChange={(e) => saveApiKey(e.target.value)}
            />
            <small>Your key is saved locally and never sent to our servers.</small>
          </motion.div>
        )}
      </div>

      <div className="template-grid">
        {defaultStrategies.map((strategy, index) => (
          <motion.div
            key={strategy.id}
            className="template-card card"
            onClick={() => useTemplate(strategy)}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            whileHover={{ scale: 1.02 }}
          >
            <h4>{strategy.name}</h4>
            <p>{strategy.description}</p>
          </motion.div>
        ))}
      </div>

      <div className="creator-form">
        <label>Gladiator Name</label>
        <input
          type="text"
          className="input"
          placeholder="Enter a name for your fighter..."
          value={gladiatorName}
          onChange={(e) => setGladiatorName(e.target.value)}
        />

        <label>Describe Your Strategy (Natural Language)</label>
        <textarea
          className="input"
          placeholder="Example: 'Agresif ol, her zaman ilk vur. Ama eğer canım 20'nin altına düşerse savunmaya geç.'"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />

        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        <button
          className="btn btn-secondary"
          onClick={generateStrategy}
          disabled={!prompt || isGenerating}
        >
          {isGenerating ? (
            <>
              <div className="spinner-small" /> {useRealAI ? 'Claude is thinking...' : 'Generating...'}
            </>
          ) : (
            <>
              <Zap size={18} /> {useRealAI ? 'Generate with Claude AI' : 'Generate Strategy'}
            </>
          )}
        </button>

        {generatedCode && (
          <motion.div
            className="generated-code"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <label>Generated Strategy Code {useRealAI && apiKey && '(by Claude AI)'}</label>
            <pre className="code-block">{generatedCode}</pre>

            <button
              className="btn btn-primary"
              onClick={handleCreate}
            >
              <Shield size={18} /> Deploy to Arena
            </button>
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

// Battle Arena Component
function BattleArena({ gladiators, executeTurn, createBattle, joinBattle, autoBattle, address, balance, forceRefreshProvider, arenaContract }) {
  const [selectedGladiators, setSelectedGladiators] = useState([null, null])
  const [battleState, setBattleState] = useState(null)
  const [battleLog, setBattleLog] = useState([])
  const [isSimulating, setIsSimulating] = useState(false)
  const [attackingFighter, setAttackingFighter] = useState(null)
  const [damagedFighter, setDamagedFighter] = useState(null)
  const [showClash, setShowClash] = useState(false)
  const [showDamageNumber, setShowDamageNumber] = useState({ fighter: null, damage: 0 })
  const [winner, setWinner] = useState(null)
  const [onChainBattleId, setOnChainBattleId] = useState(null)

  const selectGladiator = (gladiator, slot) => {
    const newSelection = [...selectedGladiators]
    newSelection[slot] = gladiator
    setSelectedGladiators(newSelection)
    setWinner(null)
    setBattleLog([])
    setOnChainBattleId(null)
  }

  const triggerAttackAnimation = async (attacker, defender, damage) => {
    setAttackingFighter(attacker)
    await new Promise(r => setTimeout(r, 200))
    setShowClash(true)
    await new Promise(r => setTimeout(r, 150))
    setShowClash(false)
    setDamagedFighter(defender)
    setShowDamageNumber({ fighter: defender, damage })
    await new Promise(r => setTimeout(r, 300))
    setAttackingFighter(null)
    setDamagedFighter(null)
    await new Promise(r => setTimeout(r, 200))
    setShowDamageNumber({ fighter: null, damage: 0 })
  }

  const startOnChainBattle = async () => {
    if (!selectedGladiators[0]) return
    if (!address) { alert("Connect wallet first!"); return; }

    // PRE-FLIGHT CHECK: On-Chain Requirement
    if (!selectedGladiators[0].onChain || (selectedGladiators[1] && !selectedGladiators[1].onChain)) {
      alert("❌ Both gladiators must be 'Deployed to Arena' (On-Chain) to start an On-Chain battle. Please select minted gladiators or deploy your current ones.");
      return;
    }

    // PRE-FLIGHT CHECK: Balance (0.01 stake x 2 + gas)
    if (parseFloat(balance) < 0.03) {
      alert(`❌ Insufficient balance. You need at least 0.03 MON to cover both stakes (0.02) and gas fees. Current balance: ${balance} MON`);
      return;
    }

    setIsSimulating(true)

    try {
      // 1. Double Selection -> 3-Step Flow with DETAILED DIAGNOSTICS
      if (selectedGladiators[0] && selectedGladiators[1]) {
        const id1 = selectedGladiators[0].id
        const id2 = selectedGladiators[1].id

        // CRITICAL: Validate IDs are numbers and on-chain
        console.log("=== BATTLE DIAGNOSTICS ===")
        console.log("Gladiator 1:", { id: id1, onChain: selectedGladiators[0].onChain, name: selectedGladiators[0].name })
        console.log("Gladiator 2:", { id: id2, onChain: selectedGladiators[1].onChain, name: selectedGladiators[1].name })
        console.log("Wallet Address:", address)
        console.log("=========================")

        if (id1 === undefined || id2 === undefined) {
          alert("❌ Gladiator IDs are invalid. Make sure both are deployed to blockchain.")
          setIsSimulating(false)
          return
        }

        setBattleLog(["⚡ Monad On-Chain Battle: Starting..."])
        setBattleLog(prev => [...prev, `🆔 Match: Gladiator #${id1} vs Gladiator #${id2}`])

        // STEP 1: CREATE
        setBattleLog(prev => [...prev, "🚀 [1/3] Sending createBattle transaction..."])
        console.log("Calling createBattle with:", { gladiator: id1, stake: "0.01 ETH" })

        const bId = await createBattle(id1, 0.01)

        if (bId === null) {
          setBattleLog(prev => [...prev, "❌ Phase 1 Failed. Check console (F12) for TX details."])
          console.error("createBattle returned null - likely transaction reverted or RPC issue")
          setIsSimulating(false); return;
        }
        setBattleLog(prev => [...prev, `✅ Battle #${bId} created successfully!`])
        setBattleLog(prev => [...prev, "⚔️ Starting battle animation..."])

        // Start the visual battle simulation IMMEDIATELY after createBattle
        // No additional blockchain transactions
        simulateBattle()
      }
      // 2. Single Selection -> Lobby
      else if (onChainBattleId === null) {
        setBattleLog(["⚔️ Creating Real On-Chain Battle Lobby..."])
        const bId = await createBattle(selectedGladiators[0].id, 0.01)
        if (bId !== null) {
          setOnChainBattleId(bId)
          setBattleLog(prev => [...prev, `✅ Battle #${bId} Created! Waiting for opponent.`])
        }
      }
      else {
        setBattleLog(prev => [...prev, `⚔️ Sending Attack for Battle #${onChainBattleId}...`])
        await executeTurn(onChainBattleId, 0)
        setBattleLog(prev => [...prev, "✅ Attack confirmed on Monad!"])
        await simulateBattle()
      }
    } catch (err) {
      console.error("Battle transaction failed:", err)
      let errorMsg = err.message || "Unknown error"

      // Auto-refresh attempt for RPC errors
      if (errorMsg.includes("coalesce") || errorMsg.includes("-32603") || errorMsg.includes("estimateGas") || errorMsg.includes("provider")) {
        await forceRefreshProvider()
        errorMsg = "Monad RPC Error: I've refreshed the connection. Please try clicking 'On-Chain Battle' again."
      } else if (errorMsg.includes("rejected") || err.code === 4001) {
        errorMsg = "Transaction was rejected in your wallet."
      }

      setBattleLog(prev => [...prev, `❌ Battle Error: ${errorMsg}`])
      alert(`Battle Error: ${errorMsg}`)
    } finally {
      setIsSimulating(false)
    }
  }

  const simulateBattle = async () => {
    if (!selectedGladiators[0] || !selectedGladiators[1]) return

    setIsSimulating(true)
    setBattleLog(prev => [...prev, "🚀 Starting Fight..."])
    setWinner(null)

    const g1 = { ...selectedGladiators[0], currentHp: selectedGladiators[0].stats.hp }
    const g2 = { ...selectedGladiators[1], currentHp: selectedGladiators[1].stats.hp }

    setBattleState({ g1, g2, turn: 0 })

    let turn = 0
    while (g1.currentHp > 0 && g2.currentHp > 0 && turn < 10) {
      turn++
      const damage1 = Math.floor(Math.random() * 20) + 10
      const damage2 = Math.floor(Math.random() * 20) + 10

      await triggerAttackAnimation(1, 2, damage1)
      g2.currentHp = Math.max(0, g2.currentHp - damage1)
      setBattleLog(prev => [...prev, `⚔️ Turn ${turn}: G1 deals ${damage1} damage`])

      if (g2.currentHp > 0) {
        await triggerAttackAnimation(2, 1, damage2)
        g1.currentHp = Math.max(0, g1.currentHp - damage2)
        setBattleLog(prev => [...prev, `⚔️ Turn ${turn}: G2 deals ${damage2} damage`])
      }

      setBattleState({ g1: { ...g1 }, g2: { ...g2 }, turn })
    }

    const winnerNum = g1.currentHp > g2.currentHp ? 1 : 2
    setWinner(winnerNum)
    setBattleLog(prev => [...prev, `🏆 ${winnerNum === 1 ? g1.name : g2.name} WINS!`])
    setIsSimulating(false)
  }

  return (
    <motion.div className="arena-section" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <h2><Swords size={24} /> Monad Battle Arena</h2>

      <div className="gladiator-selector">
        <div className="selector-slot">
          <h4>Fighter 1</h4>
          <div className="gladiator-options">
            {gladiators.map((g, i) => (
              <motion.div
                key={i}
                className={`gladiator-option card ${selectedGladiators[0] === g ? 'selected' : ''}`}
                onClick={() => selectGladiator(g, 0)}
              >
                <span className="gladiator-emoji">⚔️</span>
                <span>{g.name}</span>
              </motion.div>
            ))}
          </div>
        </div>
        <div className="vs-divider">VS</div>
        <div className="selector-slot">
          <h4>Fighter 2</h4>
          <div className="gladiator-options">
            {gladiators.map((g, i) => (
              <motion.div
                key={i}
                className={`gladiator-option card ${selectedGladiators[1] === g ? 'selected' : ''}`}
                onClick={() => selectGladiator(g, 1)}
              >
                <span className="gladiator-emoji">⚔️</span>
                <span>{g.name}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {selectedGladiators[0] && selectedGladiators[1] && (
        <div className="battle-stage">
          <div className="fighters-display">
            <FighterCard
              gladiator={selectedGladiators[0]}
              hp={battleState?.g1?.currentHp}
              isAttacking={attackingFighter === 1}
              isDamaged={damagedFighter === 1}
              isWinner={winner === 1}
              isLoser={winner === 2}
              damage={showDamageNumber.fighter === 1 ? showDamageNumber.damage : 0}
              position="left"
            />
            <div className="vs-banner">💥</div>
            <FighterCard
              gladiator={selectedGladiators[1]}
              hp={battleState?.g2?.currentHp}
              isAttacking={attackingFighter === 2}
              isDamaged={damagedFighter === 2}
              isWinner={winner === 2}
              isLoser={winner === 1}
              damage={showDamageNumber.fighter === 2 ? showDamageNumber.damage : 0}
              position="right"
            />
          </div>

          <div style={{ display: 'flex', gap: '16px', margin: '20px 0' }}>
            <button className="btn btn-primary btn-lg" onClick={startOnChainBattle} disabled={isSimulating}>
              {isSimulating ? 'Processing...' : '⚡ On-Chain Battle'}
            </button>
            <button className="btn btn-outline btn-lg" onClick={simulateBattle} disabled={isSimulating}>
              Local Simulation
            </button>
          </div>

          <div className="battle-log">
            {battleLog.map((log, i) => <div key={i} className="log-entry">{log}</div>)}
          </div>
        </div>
      )}
    </motion.div>
  )
}


// Sub-component for Fighter Card
function FighterCard({ gladiator, hp, isAttacking, isDamaged, isWinner, isLoser, damage, position = 'left' }) {
  const currentHp = hp ?? gladiator.stats.hp
  // Left card moves right (+50) to attack, right card moves left (-50) to attack
  const attackOffset = position === 'left' ? 50 : -50
  return (
    <motion.div
      className={`fighter-card card card-glow ${isDamaged ? 'damaged' : ''} ${isWinner ? 'winner-glow' : ''} ${isLoser ? 'loser' : ''}`}
      animate={{ x: isAttacking ? attackOffset : 0, scale: isAttacking ? 1.1 : 1 }}
    >
      <div className="fighter-avatar">⚔️</div>
      <h3>{gladiator.name}</h3>
      <AnimatePresence>
        {damage > 0 && <motion.div className="damage-number" initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -50 }}>-{damage}</motion.div>}
      </AnimatePresence>
      <div className="hp-section">
        <div className="hp-bar"><motion.div className="hp-bar-fill" animate={{ width: `${(currentHp / gladiator.stats.hp) * 100}%` }} /></div>
      </div>
      <div className="stats-grid">
        <div className="stat-item"><span>ATK</span>{gladiator.stats.attack}</div>
        <div className="stat-item"><span>DEF</span>{gladiator.stats.defense}</div>
      </div>
    </motion.div>
  )
}



// Group Battle Arena Component (5v5)
function GroupBattleArena({ gladiators }) {
  const [team1, setTeam1] = useState([])
  const [team2, setTeam2] = useState([])
  const [battleState, setBattleState] = useState(null)
  const [battleLog, setBattleLog] = useState([])
  const [isSimulating, setIsSimulating] = useState(false)
  const [winner, setWinner] = useState(null)

  const MAX_TEAM_SIZE = 5

  const toggleTeam1 = (gladiator) => {
    if (team1.find(g => g.name === gladiator.name)) {
      setTeam1(prev => prev.filter(g => g.name !== gladiator.name))
    } else if (team1.length < MAX_TEAM_SIZE && !team2.find(g => g.name === gladiator.name)) {
      setTeam1(prev => [...prev, gladiator])
    }
  }

  const toggleTeam2 = (gladiator) => {
    if (team2.find(g => g.name === gladiator.name)) {
      setTeam2(prev => prev.filter(g => g.name !== gladiator.name))
    } else if (team2.length < MAX_TEAM_SIZE && !team1.find(g => g.name === gladiator.name)) {
      setTeam2(prev => [...prev, gladiator])
    }
  }

  const simulateGroupBattle = async () => {
    if (team1.length === 0 || team2.length === 0) return

    setIsSimulating(true)
    setBattleLog([])
    setWinner(null)

    // Initialize fighters with current HP
    const fighters1 = team1.map(g => ({ ...g, currentHp: g.stats.hp, alive: true }))
    const fighters2 = team2.map(g => ({ ...g, currentHp: g.stats.hp, alive: true }))

    setBattleState({ team1: fighters1, team2: fighters2, turn: 0 })
    setBattleLog(prev => [...prev, `⚔️ GROUP BATTLE: Team 1 (${team1.length}) vs Team 2 (${team2.length})`])

    let turn = 0
    const maxTurns = 30

    while (
      fighters1.some(f => f.alive) &&
      fighters2.some(f => f.alive) &&
      turn < maxTurns
    ) {
      turn++
      await new Promise(resolve => setTimeout(resolve, 600))

      // Get alive fighters
      const alive1 = fighters1.filter(f => f.alive)
      const alive2 = fighters2.filter(f => f.alive)

      // Each alive fighter attacks a random enemy
      for (const attacker of [...alive1, ...alive2]) {
        const isTeam1 = fighters1.includes(attacker)
        const enemies = isTeam1 ? fighters2.filter(f => f.alive) : fighters1.filter(f => f.alive)

        if (enemies.length === 0) break

        // Pick random target
        const target = enemies[Math.floor(Math.random() * enemies.length)]

        // Calculate damage and lifesteal
        const damage = Math.max(5, attacker.stats.attack - Math.floor(target.stats.defense / 2))
        const lifesteal = attacker.hasLifesteal ? Math.floor(damage / 2) : 0
        target.currentHp = Math.max(0, target.currentHp - damage)
        if (lifesteal > 0) attacker.currentHp = Math.min(attacker.stats.hp, attacker.currentHp + lifesteal)

        if (target.currentHp === 0) {
          target.alive = false
          setBattleLog(prev => [...prev, `💀 ${attacker.name} defeats ${target.name}!${lifesteal > 0 ? ` 🧛+${lifesteal}` : ''}`])
        } else {
          setBattleLog(prev => [...prev, `⚔️ ${attacker.name} → ${target.name} (-${damage})${lifesteal > 0 ? ` 🧛+${lifesteal}` : ''}`])
        }

        await new Promise(resolve => setTimeout(resolve, 200))
      }

      setBattleState({ team1: [...fighters1], team2: [...fighters2], turn })
    }

    // Determine winner
    const team1Alive = fighters1.filter(f => f.alive).length
    const team2Alive = fighters2.filter(f => f.alive).length

    if (team1Alive > team2Alive) {
      setWinner('Team 1')
      setBattleLog(prev => [...prev, `🏆 TEAM 1 WINS! (${team1Alive} survivors)`])
    } else if (team2Alive > team1Alive) {
      setWinner('Team 2')
      setBattleLog(prev => [...prev, `🏆 TEAM 2 WINS! (${team2Alive} survivors)`])
    } else {
      setWinner('Draw')
      setBattleLog(prev => [...prev, `🤝 DRAW! Both teams eliminated!`])
    }

    setIsSimulating(false)
  }

  const resetBattle = () => {
    setTeam1([])
    setTeam2([])
    setBattleState(null)
    setBattleLog([])
    setWinner(null)
  }

  const getTeamTotalHp = (team) => {
    if (!battleState) return team.reduce((sum, g) => sum + g.stats.hp, 0)
    const stateTeam = team === team1 ? battleState.team1 : battleState.team2
    return stateTeam?.reduce((sum, g) => sum + g.currentHp, 0) || 0
  }

  const getTeamMaxHp = (team) => team.reduce((sum, g) => sum + g.stats.hp, 0)

  return (
    <motion.div
      className="arena-section group-arena"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <h2>
        <Swords size={24} /> Group Battle Arena (Up to 5v5)
      </h2>

      {gladiators.length < 2 ? (
        <div className="arena-empty card">
          <p>Create at least 2 gladiators for group battles!</p>
        </div>
      ) : (
        <>
          {/* Quick Match Mode Buttons */}
          <div className="quick-match-buttons">
            <span className="quick-match-label">Quick Match:</span>
            {[1, 2, 3, 4, 5].map(size => (
              <button
                key={size}
                className={`btn btn-sm ${team1.length === size && team2.length === size ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => {
                  // Auto-select random gladiators for balanced match
                  const shuffled = [...gladiators].sort(() => Math.random() - 0.5)
                  const needed = size * 2
                  if (shuffled.length >= needed) {
                    setTeam1(shuffled.slice(0, size))
                    setTeam2(shuffled.slice(size, size * 2))
                    setBattleState(null)
                    setBattleLog([])
                    setWinner(null)
                  }
                }}
                disabled={gladiators.length < size * 2}
              >
                {size}v{size}
              </button>
            ))}
          </div>

          <div className="group-selector">
            {/* Team 1 Selection */}
            <div className="team-selection team1">
              <h3>🔴 Team 1 ({team1.length}/{MAX_TEAM_SIZE})</h3>
              <div className="team-gladiators">
                {gladiators.map((g, i) => (
                  <motion.div
                    key={i}
                    className={`gladiator-chip ${team1.find(t => t.name === g.name) ? 'selected team1-selected' : ''} ${team2.find(t => t.name === g.name) ? 'disabled' : ''}`}
                    onClick={() => toggleTeam1(g)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span>⚔️</span>
                    <span>{g.name}</span>
                    <span className="chip-hp">{g.stats.hp}HP</span>
                  </motion.div>
                ))}
              </div>
              {team1.length > 0 && (
                <div className="team-hp-bar">
                  <span>Team HP: {getTeamTotalHp(team1)}/{getTeamMaxHp(team1)}</span>
                  <div className="hp-bar large">
                    <motion.div
                      className="hp-bar-fill high"
                      animate={{ width: `${(getTeamTotalHp(team1) / getTeamMaxHp(team1)) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="vs-divider-large">⚔️<br />VS</div>

            {/* Team 2 Selection */}
            <div className="team-selection team2">
              <h3>🔵 Team 2 ({team2.length}/{MAX_TEAM_SIZE})</h3>
              <div className="team-gladiators">
                {gladiators.map((g, i) => (
                  <motion.div
                    key={i}
                    className={`gladiator-chip ${team2.find(t => t.name === g.name) ? 'selected team2-selected' : ''} ${team1.find(t => t.name === g.name) ? 'disabled' : ''}`}
                    onClick={() => toggleTeam2(g)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <span>⚔️</span>
                    <span>{g.name}</span>
                    <span className="chip-hp">{g.stats.hp}HP</span>
                  </motion.div>
                ))}
              </div>
              {team2.length > 0 && (
                <div className="team-hp-bar">
                  <span>Team HP: {getTeamTotalHp(team2)}/{getTeamMaxHp(team2)}</span>
                  <div className="hp-bar large">
                    <motion.div
                      className="hp-bar-fill high"
                      animate={{ width: `${(getTeamTotalHp(team2) / getTeamMaxHp(team2)) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Visual Battle Stage - Shows during battle */}
          {battleState && (
            <motion.div
              className="group-battle-stage"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="battle-teams-display">
                {/* Team 1 Fighters */}
                <div className="team-fighters team1-fighters">
                  {battleState.team1.map((fighter, i) => (
                    <motion.div
                      key={i}
                      className={`group-fighter-card ${!fighter.alive ? 'defeated' : ''}`}
                      animate={{
                        x: fighter.alive ? [0, 10, 0] : 0,
                        opacity: fighter.alive ? 1 : 0.3
                      }}
                      transition={{ duration: 0.5, delay: i * 0.1 }}
                    >
                      <div className="mini-avatar">{fighter.alive ? '⚔️' : '💀'}</div>
                      <div className="mini-name">{fighter.name}</div>
                      <div className="mini-hp-bar">
                        <motion.div
                          className={`mini-hp-fill ${fighter.currentHp < 30 ? 'low' : 'high'}`}
                          animate={{ width: `${(fighter.currentHp / fighter.stats.hp) * 100}%` }}
                        />
                      </div>
                      <div className="mini-hp-text">{fighter.currentHp}/{fighter.stats.hp}</div>
                    </motion.div>
                  ))}
                </div>

                {/* VS Clash */}
                <motion.div
                  className="group-vs-clash"
                  animate={{
                    scale: [1, 1.2, 1],
                    rotate: [0, 5, -5, 0]
                  }}
                  transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1 }}
                >
                  💥
                </motion.div>

                {/* Team 2 Fighters */}
                <div className="team-fighters team2-fighters">
                  {battleState.team2.map((fighter, i) => (
                    <motion.div
                      key={i}
                      className={`group-fighter-card ${!fighter.alive ? 'defeated' : ''}`}
                      animate={{
                        x: fighter.alive ? [0, -10, 0] : 0,
                        opacity: fighter.alive ? 1 : 0.3
                      }}
                      transition={{ duration: 0.5, delay: i * 0.1 }}
                    >
                      <div className="mini-avatar">{fighter.alive ? '⚔️' : '💀'}</div>
                      <div className="mini-name">{fighter.name}</div>
                      <div className="mini-hp-bar">
                        <motion.div
                          className={`mini-hp-fill ${fighter.currentHp < 30 ? 'low' : 'high'}`}
                          animate={{ width: `${(fighter.currentHp / fighter.stats.hp) * 100}%` }}
                        />
                      </div>
                      <div className="mini-hp-text">{fighter.currentHp}/{fighter.stats.hp}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Battle Controls */}
          <div className="battle-controls">
            <button
              className="btn btn-primary btn-lg"
              onClick={simulateGroupBattle}
              disabled={isSimulating || team1.length === 0 || team2.length === 0}
            >
              {isSimulating ? '⚔️ Battle in Progress...' : `⚔️ Start ${team1.length}v${team2.length} Battle`}
            </button>

            {(team1.length > 0 || team2.length > 0) && (
              <button className="btn btn-outline" onClick={resetBattle}>
                🔄 Reset Teams
              </button>
            )}
          </div>

          {/* Winner Banner */}
          {winner && (
            <motion.div
              className={`winner-banner ${winner === 'Team 1' ? 'team1-win' : winner === 'Team 2' ? 'team2-win' : 'draw'}`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            >
              {winner === 'Draw' ? '🤝 DRAW!' : `🏆 ${winner.toUpperCase()} WINS!`}
            </motion.div>
          )}

          {/* Battle Log */}
          {battleLog.length > 0 && (
            <motion.div
              className="battle-log group-battle-log"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {battleLog.slice(-15).map((log, i) => (
                <motion.div
                  key={i}
                  className={`log-entry ${log.includes('defeats') ? 'kill' : ''} ${log.includes('WINS') ? 'winner' : ''}`}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                >
                  {log}
                </motion.div>
              ))}
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  )
}

// Free For All Arena Component
function FreeForAllArena({ gladiators }) {
  const [participants, setParticipants] = useState([])
  const [battleState, setBattleState] = useState(null)
  const [battleLog, setBattleLog] = useState([])
  const [isSimulating, setIsSimulating] = useState(false)
  const [winner, setWinner] = useState(null)
  const [currentAttacker, setCurrentAttacker] = useState(null)
  const [currentTarget, setCurrentTarget] = useState(null)

  const toggleParticipant = (gladiator) => {
    if (participants.find(g => g.name === gladiator.name)) {
      setParticipants(prev => prev.filter(g => g.name !== gladiator.name))
    } else if (participants.length < 10) {
      setParticipants(prev => [...prev, gladiator])
    }
  }

  const selectAll = () => {
    setParticipants([...gladiators])
  }

  const simulateFFA = async () => {
    if (participants.length < 2) return

    setIsSimulating(true)
    setBattleLog([])
    setWinner(null)

    // Initialize all fighters
    const fighters = participants.map(g => ({
      ...g,
      currentHp: g.stats.hp,
      alive: true,
      kills: 0
    }))

    setBattleState({ fighters, turn: 0 })
    setBattleLog(prev => [...prev, `🏟️ FREE FOR ALL: ${participants.length} gladiators enter the arena!`])

    await new Promise(r => setTimeout(r, 800))

    let turn = 0
    const maxTurns = 50

    while (fighters.filter(f => f.alive).length > 1 && turn < maxTurns) {
      turn++

      const aliveFighters = fighters.filter(f => f.alive)

      // Each alive fighter attacks a random other alive fighter
      for (const attacker of aliveFighters) {
        const enemies = aliveFighters.filter(f => f.name !== attacker.name && f.alive)
        if (enemies.length === 0) break

        // Pick random target
        const target = enemies[Math.floor(Math.random() * enemies.length)]

        // Animate
        setCurrentAttacker(attacker.name)
        setCurrentTarget(target.name)
        await new Promise(r => setTimeout(r, 150))

        // Calculate damage and lifesteal
        const damage = Math.max(5, attacker.stats.attack - Math.floor(target.stats.defense / 2))
        const lifesteal = attacker.hasLifesteal ? Math.floor(damage / 2) : 0
        target.currentHp = Math.max(0, target.currentHp - damage)
        if (lifesteal > 0) attacker.currentHp = Math.min(attacker.stats.hp, attacker.currentHp + lifesteal)

        if (target.currentHp === 0) {
          target.alive = false
          attacker.kills++
          setBattleLog(prev => [...prev, `💀 ${attacker.name} eliminates ${target.name}!${lifesteal > 0 ? ` 🧛+${lifesteal}` : ''} (${fighters.filter(f => f.alive).length} left)`])
        } else {
          setBattleLog(prev => [...prev, `⚔️ ${attacker.name} → ${target.name} (-${damage})${lifesteal > 0 ? ` 🧛+${lifesteal}` : ''}`])
        }

        setBattleState({ fighters: [...fighters], turn })
        await new Promise(r => setTimeout(r, 100))
      }

      setCurrentAttacker(null)
      setCurrentTarget(null)
      await new Promise(r => setTimeout(r, 200))
    }

    // Determine winner
    const survivor = fighters.find(f => f.alive)
    if (survivor) {
      setWinner(survivor)
      setBattleLog(prev => [...prev, `🏆 ${survivor.name} IS THE LAST ONE STANDING! (${survivor.kills} kills)`])
    }

    setIsSimulating(false)
  }

  const resetFFA = () => {
    setParticipants([])
    setBattleState(null)
    setBattleLog([])
    setWinner(null)
    setCurrentAttacker(null)
    setCurrentTarget(null)
  }

  return (
    <motion.div
      className="arena-section ffa-arena"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <h2>
        <Zap size={24} /> Free For All Arena
      </h2>

      {gladiators.length < 3 ? (
        <div className="arena-empty card">
          <p>Create at least 3 gladiators for FFA!</p>
        </div>
      ) : (
        <>
          {/* Participant Selection */}
          <div className="ffa-selection">
            <div className="ffa-header">
              <h3>👥 Select Participants ({participants.length}/10)</h3>
              <button className="btn btn-sm btn-outline" onClick={selectAll}>
                Select All
              </button>
            </div>
            <div className="ffa-participants">
              {gladiators.map((g, i) => (
                <motion.div
                  key={i}
                  className={`ffa-chip ${participants.find(p => p.name === g.name) ? 'selected' : ''}`}
                  onClick={() => toggleParticipant(g)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span>⚔️</span>
                  <span>{g.name}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Visual Battle Arena - Circle Layout */}
          {battleState && (
            <motion.div
              className="ffa-battle-stage"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="ffa-circle">
                {battleState.fighters.map((fighter, i) => {
                  const angle = (i / battleState.fighters.length) * 2 * Math.PI - Math.PI / 2
                  const radius = 140
                  const x = Math.cos(angle) * radius
                  const y = Math.sin(angle) * radius

                  return (
                    <motion.div
                      key={i}
                      className={`ffa-fighter ${!fighter.alive ? 'eliminated' : ''} ${currentAttacker === fighter.name ? 'attacking' : ''} ${currentTarget === fighter.name ? 'targeted' : ''}`}
                      style={{
                        position: 'absolute',
                        left: `calc(50% + ${x}px - 50px)`,
                        top: `calc(50% + ${y}px - 40px)`,
                      }}
                      animate={{
                        scale: currentAttacker === fighter.name ? 1.2 : currentTarget === fighter.name ? 0.9 : 1,
                        opacity: fighter.alive ? 1 : 0.3
                      }}
                    >
                      <div className="ffa-avatar">{fighter.alive ? '⚔️' : '💀'}</div>
                      <div className="ffa-name">{fighter.name}</div>
                      <div className="ffa-hp">{fighter.currentHp}/{fighter.stats.hp}</div>
                      {fighter.kills > 0 && (
                        <div className="ffa-kills">🔥 {fighter.kills}</div>
                      )}
                    </motion.div>
                  )
                })}
                <div className="ffa-center">
                  {winner ? '🏆' : '⚔️'}
                </div>
              </div>
            </motion.div>
          )}

          {/* Battle Controls */}
          <div className="battle-controls">
            <button
              className="btn btn-primary btn-lg"
              onClick={simulateFFA}
              disabled={isSimulating || participants.length < 2}
            >
              {isSimulating ? '⚔️ Battle Royale...' : `⚔️ Start FFA (${participants.length} fighters)`}
            </button>

            {participants.length > 0 && (
              <button className="btn btn-outline" onClick={resetFFA}>
                🔄 Reset
              </button>
            )}
          </div>

          {/* Winner Banner */}
          {winner && (
            <motion.div
              className="winner-banner ffa-winner"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            >
              🏆 {winner.name} WINS! ({winner.kills} kills)
            </motion.div>
          )}

          {/* Battle Log */}
          {battleLog.length > 0 && (
            <motion.div
              className="battle-log ffa-battle-log"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {battleLog.slice(-12).map((log, i) => (
                <motion.div
                  key={i}
                  className={`log-entry ${log.includes('eliminates') ? 'kill' : ''} ${log.includes('STANDING') ? 'winner' : ''}`}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                >
                  {log}
                </motion.div>
              ))}
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  )
}

// My Gladiators Component
function MyGladiators({ gladiators }) {
  return (
    <motion.div
      className="my-gladiators"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <h2>
        <Shield size={24} /> My Gladiators ({gladiators.length})
      </h2>

      {gladiators.length === 0 ? (
        <div className="empty-state card">
          <p>No gladiators yet. Create your first AI fighter!</p>
        </div>
      ) : (
        <div className="gladiators-grid">
          {gladiators.map((g, i) => (
            <motion.div
              key={i}
              className="gladiator-card card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ scale: 1.02 }}
            >
              <div className="gladiator-header">
                <span className="gladiator-avatar-small">⚔️</span>
                <h4>{g.name}</h4>
              </div>

              <div className="gladiator-stats-mini">
                <span><Heart size={14} /> HP: {g.stats.hp}</span>
                <span><Swords size={14} /> ATK: {g.stats.attack}</span>
                <span><Shield size={14} /> DEF: {g.stats.defense}</span>
                <span><Zap size={14} /> SPD: {g.stats.speed}</span>
              </div>

              <div className="gladiator-record">
                <span className="wins">W: 0</span>
                <span className="losses">L: 0</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  )
}

// Main App Component
function App() {
  const {
    address,
    balance,
    connect,
    signer,
    provider,
    isMonadNetwork,
    switchToMonad,
    isConnecting,
    forceRefreshProvider,
    error: walletError
  } = useWallet()

  const [currentView, setCurrentView] = useState('home')
  const [gladiators, setGladiators] = useState([])
  const [isDeploying, setIsDeploying] = useState(false)

  // Monad Performance Tracking
  const [currentBlock, setCurrentBlock] = useState(0)
  const [parallelTxs, setParallelTxs] = useState(0)
  const [lastFinality, setLastFinality] = useState(null)
  const [notifications, setNotifications] = useState([])

  // Track blocks and parallel events
  useEffect(() => {
    if (!provider) return

    const handleBlock = async (blockNumber) => {
      setCurrentBlock(blockNumber)

      // Group events by block to show parallel execution
      // Note: In a real app we'd query the contract here
    }

    provider.on('block', handleBlock)
    return () => provider.off('block', handleBlock)
  }, [provider])

  const addNotification = (notif) => {
    const id = Date.now()
    setNotifications(prev => [...prev, { ...notif, id }])
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id))
    }, 4000)
  }

  const trackFinality = (startTime) => {
    const duration = ((Date.now() - startTime) / 1000).toFixed(1)
    setLastFinality(duration)
    addNotification({
      type: 'finality',
      message: `⚡ Monad Finality: ${duration}s`
    })
  }

  const {
    mintGladiator,
    isLoading: isContractLoading,
    executeTurn,
    createBattle,
    joinBattle,
    autoBattle,
    quickMatch,
    arenaContract
  } = useContracts(signer, provider, isMonadNetwork ? 'monad' : 'local')

  const handleCreateGladiator = async (gladiator) => {
    // If connected to wallet, try to mint on chain
    if (address && signer) {
      if (!isMonadNetwork) {
        const switched = await switchToMonad()
        if (!switched) {
          alert("Please switch to Monad Testnet to deploy!")
          return
        }
      }

      try {
        setIsDeploying(true)
        const strategyHash = ethers.id(gladiator.code)

        // CLAMP STATS
        const clampedStats = {
          hp: Math.min(100, Math.max(50, Math.floor(gladiator.stats.hp))),
          attack: Math.min(30, Math.max(10, Math.floor(gladiator.stats.attack))),
          defense: Math.min(20, Math.max(5, Math.floor(gladiator.stats.defense))),
          speed: Math.min(10, Math.max(1, Math.floor(gladiator.stats.speed)))
        }

        const tokenId = await mintGladiator(
          clampedStats.hp,
          clampedStats.attack,
          clampedStats.defense,
          clampedStats.speed,
          strategyHash,
          `data:application/json;base64,${btoa(encodeURIComponent(JSON.stringify({ ...gladiator, stats: clampedStats })).replace(/%([0-9A-F]{2})/g, (match, p1) => String.fromCharCode('0x' + p1)))}`
        )

        if (tokenId) {
          const newGladiator = {
            ...gladiator,
            id: Number(tokenId),
            stats: clampedStats,
            onChain: true
          }
          setGladiators(prev => [newGladiator, ...prev])
          alert("Gladiator Deployed to Monad Testnet! 🛡️")
        }
      } catch (err) {
        console.error('Deployment failed:', err)

        // Auto-refresh attempt for RPC errors
        if (err.message.includes("provider") || err.message.includes("coalesce")) {
          await forceRefreshProvider()
          alert("📡 Monad RPC was unstable. I've attempted a connection refresh. Please try clicking 'Deploy to Arena' again.")
        } else {
          alert(`Deployment failed! Reason: ${err.message}`)
        }
      } finally {
        setIsDeploying(false)
      }
    } else {
      setGladiators(prev => [...prev, { ...gladiator, onChain: false }])
    }
  }

  const enterArena = () => {
    if (!address) {
      connect()
    }
    setCurrentView('arena')
  }

  return (
    <div className="app">
      <Header
        address={address}
        balance={balance}
        onConnect={connect}
        isConnecting={isConnecting}
        error={walletError}
        isMonadNetwork={isMonadNetwork}
        onSwitchNetwork={switchToMonad}
        onRefresh={forceRefreshProvider}
      />

      {/* Strict Monad Overlay */}
      {address && !isMonadNetwork && (
        <div className="network-overlay">
          <div className="network-modal card animate-float">
            <h2>⚠️ Wrong Network</h2>
            <p>Gladiator Factory only works on <strong>Monad Testnet</strong>.</p>
            <button className="btn btn-primary btn-lg" onClick={switchToMonad}>
              Switch to Monad Testnet
            </button>
          </div>
        </div>
      )}

      <main className="main-content">
        <AnimatePresence mode="wait">
          {currentView === 'home' && (
            <Hero
              key="hero"
              onStart={enterArena}
              onConnect={connect}
              address={address}
              isConnecting={isConnecting}
            />
          )}

          {currentView === 'arena' && (
            <motion.div
              key="arena"
              className="arena-layout container"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Multiplayer Mode Toggle */}
              <div className="mode-toggle-bar">
                <button className="btn btn-outline" onClick={() => setCurrentView('multiplayer')}>
                  🌐 Multiplayer Arena
                </button>
              </div>

              <div className="arena-grid">
                <StrategyCreator onCreateGladiator={handleCreateGladiator} />

                <div className="arena-right">
                  <MyGladiators gladiators={gladiators} />
                  <BattleArena
                    gladiators={gladiators}
                    executeTurn={executeTurn}
                    createBattle={createBattle}
                    joinBattle={joinBattle}
                    autoBattle={autoBattle}
                    address={address}
                    balance={balance}
                    forceRefreshProvider={forceRefreshProvider}
                    arenaContract={arenaContract}
                  />
                  <GroupBattleArena gladiators={gladiators} />
                  <FreeForAllArena gladiators={gladiators} />
                </div>
              </div>
            </motion.div>
          )}

          {currentView === 'multiplayer' && (
            <motion.div
              key="multiplayer"
              className="container"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <MultiplayerLobby
                gladiators={gladiators}
                onBack={() => setCurrentView('arena')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>


      <footer className="footer glass">
        <p>
          Built for Monad Hackathon 2025 | Powered by <span className="accent">Monad</span> & <span className="accent">Claude AI</span>
        </p>
      </footer>
    </div>
  )
}

export default App
