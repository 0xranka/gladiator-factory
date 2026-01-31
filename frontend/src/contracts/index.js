// Contract ABIs - Generated from compiled contracts
// These are the interfaces needed to interact with the smart contracts

export const ARENA_ABI = [
    // Read functions
    "function battleCount() view returns (uint256)",
    "function minStake() view returns (uint256)",
    "function maxStake() view returns (uint256)",
    "function platformFee() view returns (uint256)",
    "function getOpenBattles() view returns (uint256[])",
    "function getBattle(uint256 battleId) view returns (tuple(uint256 id, address player1, address player2, uint256 gladiator1, uint256 gladiator2, uint256 stake, uint256 hp1, uint256 hp2, uint256 currentTurn, address winner, uint8 status, uint256 createdAt, uint256 finishedAt))",
    "function getBattleActions(uint256 battleId) view returns (tuple(uint256 battleId, uint256 turn, address player, uint8 action, uint256 damage, uint256 timestamp)[])",
    "function getPlayerBattles(address player) view returns (uint256[])",
    "function playerWins(address) view returns (uint256)",
    "function playerEarnings(address) view returns (uint256)",

    // Write functions
    "function createBattle(uint256 gladiatorId) payable",
    "function joinBattle(uint256 battleId, uint256 gladiatorId) payable",
    "function executeTurn(uint256 battleId, uint8 action)",
    "function autoBattle(uint256 battleId)",
    "function cancelBattle(uint256 battleId)",

    // Events
    "event BattleCreated(uint256 indexed battleId, address indexed player1, uint256 gladiator1, uint256 stake)",
    "event BattleJoined(uint256 indexed battleId, address indexed player2, uint256 gladiator2)",
    "event BattleActionExecuted(uint256 indexed battleId, uint256 turn, address player, uint8 action, uint256 damage)",
    "event BattleFinished(uint256 indexed battleId, address indexed winner, uint256 prize)",
    "event BattleCancelled(uint256 indexed battleId)"
];

export const GLADIATOR_NFT_ABI = [
    // Read functions
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function ownerOf(uint256 tokenId) view returns (address)",
    "function balanceOf(address owner) view returns (uint256)",
    "function tokenURI(uint256 tokenId) view returns (string)",
    "function getGladiatorStats(uint256 tokenId) view returns (tuple(uint256 hp, uint256 attack, uint256 defense, uint256 speed, bytes32 strategyHash, uint256 wins, uint256 losses, uint256 createdAt))",
    "function getOwnedGladiators(address owner) view returns (uint256[])",
    "function getWinRate(uint256 tokenId) view returns (uint256)",

    // Write functions
    "function mintGladiator(address to, uint256 hp, uint256 attack, uint256 defense, uint256 speed, bytes32 strategyHash, string uri) returns (uint256)",
    "function quickMint(address to, bytes32 strategyHash, string uri) returns (uint256)",
    "function updateBattleRecord(uint256 tokenId, bool won)",
    "function approve(address to, uint256 tokenId)",
    "function setApprovalForAll(address operator, bool approved)",

    // Events
    "event GladiatorCreated(uint256 indexed tokenId, address indexed owner, uint256 hp, uint256 attack, uint256 defense, uint256 speed, bytes32 strategyHash)",
    "event GladiatorStatsUpdated(uint256 indexed tokenId, uint256 wins, uint256 losses)",
    "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"
];

// Contract addresses - Update these after deployment
export const CONTRACT_ADDRESSES = {
    // Local Hardhat network
    local: {
        arena: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
        gladiatorNFT: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"
    },
    // Monad testnet - Hardcoded fallbacks for reliability
    monad: {
        arena: import.meta.env.VITE_ARENA_ADDRESS || "0xAD092115ef644333C033B4Df9Ba28F5745B24969",
        gladiatorNFT: import.meta.env.VITE_GLADIATOR_NFT_ADDRESS || "0xd48B71E77faCE6420d7e955eF2dbA640dDDD17e0"
    }
};

// Monad testnet configuration
export const MONAD_TESTNET = {
    chainId: 10143,
    chainIdHex: "0x279F",
    chainName: "Monad Testnet",
    nativeCurrency: {
        name: "MON",
        symbol: "MON",
        decimals: 18
    },
    rpcUrls: [
        "https://testnet-rpc.monad.xyz",
        "https://monad-testnet.rpcstack.com",
        "https://testnet-rpc2.monad.xyz"
    ],
    blockExplorerUrls: ["https://testnet.monadexplorer.com"]
};

// Action type mapping
export const ActionType = {
    ATTACK: 0,
    DEFEND: 1,
    HEAVY_ATTACK: 2,
    HEAL: 3
};

export const ActionTypeNames = ["ATTACK", "DEFEND", "HEAVY_ATTACK", "HEAL"];

// Battle status mapping
export const BattleStatus = {
    WAITING: 0,
    ACTIVE: 1,
    FINISHED: 2,
    CANCELLED: 3
};

export const BattleStatusNames = ["Waiting", "Active", "Finished", "Cancelled"];
