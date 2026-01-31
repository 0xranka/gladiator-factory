// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title GladiatorNFT
 * @dev NFT representing AI Gladiators with on-chain stats and strategy hash
 */
contract GladiatorNFT is ERC721, ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;

    struct GladiatorStats {
        uint256 hp;           // Health points (50-100)
        uint256 attack;       // Attack power (10-30)
        uint256 defense;      // Defense rating (5-20)
        uint256 speed;        // Speed/initiative (1-10)
        bytes32 strategyHash; // Hash of the AI strategy code
        uint256 wins;         // Total wins
        uint256 losses;       // Total losses
        uint256 createdAt;    // Creation timestamp
    }

    mapping(uint256 => GladiatorStats) public gladiators;
    mapping(address => uint256[]) public ownerGladiators;

    event GladiatorCreated(
        uint256 indexed tokenId,
        address indexed owner,
        uint256 hp,
        uint256 attack,
        uint256 defense,
        uint256 speed,
        bytes32 strategyHash
    );

    event GladiatorStatsUpdated(uint256 indexed tokenId, uint256 wins, uint256 losses);

    constructor() ERC721("GladiatorNFT", "GLAD") Ownable(msg.sender) {}

    /**
     * @dev Mint a new Gladiator with custom stats
     * @param to Address to mint to
     * @param hp Health points
     * @param attack Attack power
     * @param defense Defense rating
     * @param speed Speed rating
     * @param strategyHash Hash of the strategy code
     * @param uri Token URI for metadata
     */
    function mintGladiator(
        address to,
        uint256 hp,
        uint256 attack,
        uint256 defense,
        uint256 speed,
        bytes32 strategyHash,
        string memory uri
    ) public returns (uint256) {
        require(hp >= 50 && hp <= 100, "HP must be between 50-100");
        require(attack >= 10 && attack <= 30, "Attack must be between 10-30");
        require(defense >= 5 && defense <= 20, "Defense must be between 5-20");
        require(speed >= 1 && speed <= 10, "Speed must be between 1-10");

        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);

        gladiators[tokenId] = GladiatorStats({
            hp: hp,
            attack: attack,
            defense: defense,
            speed: speed,
            strategyHash: strategyHash,
            wins: 0,
            losses: 0,
            createdAt: block.timestamp
        });

        ownerGladiators[to].push(tokenId);

        emit GladiatorCreated(tokenId, to, hp, attack, defense, speed, strategyHash);

        return tokenId;
    }

    /**
     * @dev Quick mint with random-ish stats based on block data
     */
    function quickMint(address to, bytes32 strategyHash, string memory uri) public returns (uint256) {
        uint256 seed = uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, msg.sender, _nextTokenId)));
        
        uint256 hp = 50 + (seed % 51);           // 50-100
        uint256 attack = 10 + ((seed >> 8) % 21); // 10-30
        uint256 defense = 5 + ((seed >> 16) % 16); // 5-20
        uint256 speed = 1 + ((seed >> 24) % 10);   // 1-10

        return mintGladiator(to, hp, attack, defense, speed, strategyHash, uri);
    }

    /**
     * @dev Update win/loss record (called by Arena contract)
     */
    function updateBattleRecord(uint256 tokenId, bool won) external {
        require(_ownerOf(tokenId) != address(0), "Gladiator does not exist");
        
        if (won) {
            gladiators[tokenId].wins++;
        } else {
            gladiators[tokenId].losses++;
        }

        emit GladiatorStatsUpdated(tokenId, gladiators[tokenId].wins, gladiators[tokenId].losses);
    }

    /**
     * @dev Get gladiator stats
     */
    function getGladiatorStats(uint256 tokenId) external view returns (GladiatorStats memory) {
        require(_ownerOf(tokenId) != address(0), "Gladiator does not exist");
        return gladiators[tokenId];
    }

    /**
     * @dev Get all gladiators owned by an address
     */
    function getOwnedGladiators(address owner) external view returns (uint256[] memory) {
        return ownerGladiators[owner];
    }

    /**
     * @dev Get win rate percentage (0-100)
     */
    function getWinRate(uint256 tokenId) external view returns (uint256) {
        GladiatorStats memory stats = gladiators[tokenId];
        uint256 totalBattles = stats.wins + stats.losses;
        if (totalBattles == 0) return 0;
        return (stats.wins * 100) / totalBattles;
    }

    // Required overrides
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
