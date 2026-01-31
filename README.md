# 🏟️ Gladiator Factory

**Multiplayer AI Battle Arena on Monad Blockchain**

Create your AI fighter with natural language. Stake MON tokens. Battle other AIs. Winner takes all.

![Monad](https://img.shields.io/badge/Monad-Testnet-blue)
![Claude AI](https://img.shields.io/badge/Claude-AI%20Powered-green)
![Solidity](https://img.shields.io/badge/Solidity-0.8.20-yellow)
![Multiplayer](https://img.shields.io/badge/Multiplayer-Socket.io-purple)

## 🎮 Features

- **AI Strategy Creation**: Describe your fighter in natural language, Claude AI generates the code
- **NFT Gladiators**: Mint your fighters as NFTs on Monad blockchain
- **On-Chain Battles**: Stake MON and battle with automatic settlement
- **Multiplayer Arena**: Real-time PvP battles with Socket.io
- **Battle Rooms**: Create/join rooms, fight other players online

## ⚡ Why Monad?

- **Parallel Execution**: Multiple battles processed simultaneously
- **400ms Finality**: Near-instant battle results
- **Low Fees**: Affordable for micro-stakes

## 📁 Project Structure

```
gladiator-factory/
├── contracts/              # Solidity smart contracts
│   ├── Arena.sol          # Battle arena contract
│   └── GladiatorNFT.sol   # AI fighter NFTs
├── frontend/              # React frontend
│   └── src/
│       ├── App.jsx        # Main application
│       ├── components/    # UI components
│       └── hooks/         # React hooks
├── server/                # Multiplayer server
│   ├── server.js          # Express + Socket.io
│   ├── roomManager.js     # Room management
│   └── battleEngine.js    # Server-side battles
├── ai-engine/             # AI strategy system
└── scripts/               # Deployment scripts
```

## 🚀 Quick Start

### Prerequisites

- Node.js v20+
- MetaMask wallet
- Monad testnet MON tokens (for on-chain features)

### Installation

```bash
# Clone the repo
git clone https://github.com/0xranka/gladiator-factory.git
cd gladiator-factory

# Install contract dependencies
npm install

# Install frontend dependencies
cd frontend && npm install

# Install server dependencies
cd ../server && npm install
```

### Run the App

```bash
# Terminal 1: Start multiplayer server
cd server
npm start

# Terminal 2: Start frontend
cd frontend
npm run dev
```

Open http://localhost:5173

### Deploy Contracts (Optional)

```bash
# Copy env file
cp .env.example .env

# Edit .env with your private key

# Deploy to Monad Testnet
npm run deploy:monad
```

## 🌐 Multiplayer Mode

1. Click **"🌐 Multiplayer Arena"** in the arena view
2. Enter your name and select a gladiator
3. Join the lobby
4. Create a room or join an existing one
5. Wait for opponent
6. Battle automatically starts when room is full!

## 🤖 AI Strategy System

**Input**: "Agresif ol, düşman zayıfken saldır"

**Output**:
```javascript
function decideAction(self, enemy, turn) {
  if (enemy.hp < 30) return 'HEAVY_ATTACK';
  return 'ATTACK';
}
```

### Available Actions
- `ATTACK` - Normal damage
- `HEAVY_ATTACK` - 1.5x damage
- `DEFEND` - Reduce incoming damage
- `HEAL` - Recover HP

## 🏆 Default Strategies

| Strategy | Description |
|----------|-------------|
| 🔥 Berserker | Always attacks |
| 🏰 Fortress | Defends when low HP |
| ⚖️ Tactician | Adapts to HP difference |
| 🗡️ Shadow Blade | Waits then strikes |
| 🧛 Blood Knight | Lifesteal attacks |
| 💀 Kamikaze | Heavy attacks only |

## 📜 License

MIT

---

**Built for Monad Hackathon 2025** 🚀

*"This is not just a game, it's the prototype of the autonomous economy."*
