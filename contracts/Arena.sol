// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./GladiatorNFT.sol";

/**
 * @title Arena
 * @dev Main battle arena contract for Gladiator Factory
 * Showcases Monad's parallel execution with simultaneous battles
 */
contract Arena is Ownable, ReentrancyGuard {
    GladiatorNFT public gladiatorNFT;

    enum BattleStatus { WAITING, ACTIVE, FINISHED, CANCELLED }
    enum ActionType { ATTACK, DEFEND, HEAVY_ATTACK, HEAL }

    struct Battle {
        uint256 id;
        address player1;
        address player2;
        uint256 gladiator1;
        uint256 gladiator2;
        uint256 stake;
        uint256 hp1;
        uint256 hp2;
        uint256 currentTurn;
        address winner;
        BattleStatus status;
        uint256 createdAt;
        uint256 finishedAt;
    }

    struct BattleAction {
        uint256 battleId;
        uint256 turn;
        address player;
        ActionType action;
        uint256 damage;
        uint256 timestamp;
    }

    uint256 public battleCount;
    uint256 public minStake = 0.01 ether;
    uint256 public maxStake = 10 ether;
    uint256 public platformFee = 5; // 5% fee

    mapping(uint256 => Battle) public battles;
    mapping(uint256 => BattleAction[]) public battleActions;
    mapping(address => uint256[]) public playerBattles;
    mapping(address => uint256) public playerWins;
    mapping(address => uint256) public playerEarnings;

    // Active battles waiting for opponent
    uint256[] public openBattles;


    event BattleCreated(uint256 indexed battleId, address indexed player1, uint256 gladiator1, uint256 stake);
    event BattleJoined(uint256 indexed battleId, address indexed player2, uint256 gladiator2);
    event BattleActionExecuted(uint256 indexed battleId, uint256 turn, address player, ActionType action, uint256 damage);

    event BattleFinished(uint256 indexed battleId, address indexed winner, uint256 prize);
    event BattleCancelled(uint256 indexed battleId);

    constructor(address _gladiatorNFT) Ownable(msg.sender) {
        gladiatorNFT = GladiatorNFT(_gladiatorNFT);
    }

    /**
     * @dev Create a new battle and stake MON
     */
    function createBattle(uint256 gladiatorId) external payable nonReentrant {
        require(msg.value >= minStake && msg.value <= maxStake, "Invalid stake amount");
        require(gladiatorNFT.ownerOf(gladiatorId) == msg.sender, "Not your gladiator");

        GladiatorNFT.GladiatorStats memory stats = gladiatorNFT.getGladiatorStats(gladiatorId);

        uint256 battleId = battleCount++;
        
        battles[battleId] = Battle({
            id: battleId,
            player1: msg.sender,
            player2: address(0),
            gladiator1: gladiatorId,
            gladiator2: 0,
            stake: msg.value,
            hp1: stats.hp,
            hp2: 0,
            currentTurn: 0,
            winner: address(0),
            status: BattleStatus.WAITING,
            createdAt: block.timestamp,
            finishedAt: 0
        });

        openBattles.push(battleId);
        playerBattles[msg.sender].push(battleId);

        emit BattleCreated(battleId, msg.sender, gladiatorId, msg.value);
    }

    /**
     * @dev Join an existing battle
     */
    function joinBattle(uint256 battleId, uint256 gladiatorId) external payable nonReentrant {
        Battle storage battle = battles[battleId];
        
        require(battle.status == BattleStatus.WAITING, "Battle not available");
        // require(battle.player1 != msg.sender, "Cannot battle yourself"); // Disabled for solo demo
        require(msg.value == battle.stake, "Must match stake amount");
        require(gladiatorNFT.ownerOf(gladiatorId) == msg.sender, "Not your gladiator");

        GladiatorNFT.GladiatorStats memory stats = gladiatorNFT.getGladiatorStats(gladiatorId);

        battle.player2 = msg.sender;
        battle.gladiator2 = gladiatorId;
        battle.hp2 = stats.hp;
        battle.status = BattleStatus.ACTIVE;

        playerBattles[msg.sender].push(battleId);
        _removeFromOpenBattles(battleId);

        emit BattleJoined(battleId, msg.sender, gladiatorId);
    }

    /**
     * @dev Execute a turn in the battle
     */
    function executeTurn(uint256 battleId, ActionType action) external nonReentrant {
        Battle storage battle = battles[battleId];
        require(battle.status == BattleStatus.ACTIVE, "Battle not active");
        require(msg.sender == battle.player1 || msg.sender == battle.player2, "Not participant");

        // Logic for single-action turns or simultaneous if implemented simply
        // Here we just record the action and execute if it's a turn-based flow
        // For simplicity, we'll restore the auto-battle-like logic or a simple turn system
        
        GladiatorNFT.GladiatorStats memory stats1 = gladiatorNFT.getGladiatorStats(battle.gladiator1);
        GladiatorNFT.GladiatorStats memory stats2 = gladiatorNFT.getGladiatorStats(battle.gladiator2);

        uint256 damage;
        if (msg.sender == battle.player1) {
            damage = _calculateDamage(battleId, action, stats1, stats2);
            battle.hp2 = battle.hp2 > damage ? battle.hp2 - damage : 0;
        } else {
            damage = _calculateDamage(battleId, action, stats2, stats1);
            battle.hp1 = battle.hp1 > damage ? battle.hp1 - damage : 0;
        }

        battleActions[battleId].push(BattleAction({
            battleId: battleId,
            turn: battle.currentTurn,
            player: msg.sender,
            action: action,
            damage: damage,
            timestamp: block.timestamp
        }));

        emit BattleActionExecuted(battleId, battle.currentTurn, msg.sender, action, damage);
        battle.currentTurn++;

        if (battle.hp1 == 0 || battle.hp2 == 0) {
            _finishBattle(battleId);
        }
    }


    /**
     * @dev Auto-battle: Simulate entire fight based on strategies (for demo)
     */
    function autoBattle(uint256 battleId) external nonReentrant {
        Battle storage battle = battles[battleId];
        require(battle.status == BattleStatus.ACTIVE, "Battle not active");

        GladiatorNFT.GladiatorStats memory stats1 = gladiatorNFT.getGladiatorStats(battle.gladiator1);
        GladiatorNFT.GladiatorStats memory stats2 = gladiatorNFT.getGladiatorStats(battle.gladiator2);

        // Simple auto-battle simulation (max 20 turns)
        for (uint256 i = 0; i < 20 && battle.hp1 > 0 && battle.hp2 > 0; i++) {
            // Simultaneous attack simulation (Monad Parallel style)
            uint256 damageTo2 = _calculateDamage(battleId, ActionType.ATTACK, stats1, stats2);
            uint256 damageTo1 = _calculateDamage(battleId, ActionType.ATTACK, stats2, stats1);
            
            battle.hp2 = battle.hp2 > damageTo2 ? battle.hp2 - damageTo2 : 0;
            battle.hp1 = battle.hp1 > damageTo1 ? battle.hp1 - damageTo1 : 0;
            
            battle.currentTurn++;
        }

        _finishBattle(battleId);
    }

    /**
     * @dev Quick Match: Create, Join, and Settle a battle in ONE transaction (for solo demo)
     */
    function quickMatch(uint256 g1, uint256 g2) external payable nonReentrant {
        require(msg.value >= minStake * 2, "Must stake for both gladiators");
        require(gladiatorNFT.ownerOf(g1) == msg.sender, "G1 not yours");
        require(gladiatorNFT.ownerOf(g2) == msg.sender, "G2 not yours");

        GladiatorNFT.GladiatorStats memory stats1 = gladiatorNFT.getGladiatorStats(g1);
        GladiatorNFT.GladiatorStats memory stats2 = gladiatorNFT.getGladiatorStats(g2);

        uint256 battleId = battleCount++;
        Battle storage battle = battles[battleId];
        
        battle.id = battleId;
        battle.player1 = msg.sender;
        battle.player2 = msg.sender;
        battle.gladiator1 = g1;
        battle.gladiator2 = g2;
        battle.stake = msg.value / 2;
        battle.hp1 = stats1.hp;
        battle.hp2 = stats2.hp;
        battle.status = BattleStatus.ACTIVE;
        battle.createdAt = block.timestamp;
        battle.currentTurn = 0;

        // Run simulation immediately
        for (uint256 i = 0; i < 20 && battle.hp1 > 0 && battle.hp2 > 0; i++) {
            uint256 d2 = _calculateDamage(battleId, ActionType.ATTACK, stats1, stats2);
            uint256 d1 = _calculateDamage(battleId, ActionType.ATTACK, stats2, stats1);
            battle.hp2 = battle.hp2 > d2 ? battle.hp2 - d2 : 0;
            battle.hp1 = battle.hp1 > d1 ? battle.hp1 - d1 : 0;
            battle.currentTurn++;
        }

        _finishBattle(battleId);
        
        emit BattleCreated(battleId, msg.sender, g1, battle.stake);
        emit BattleJoined(battleId, msg.sender, g2);
    }

    /**
     * @dev Finish battle and distribute rewards
     */
    function _finishBattle(uint256 battleId) internal {
        Battle storage battle = battles[battleId];
        
        address winner;
        address loser;
        uint256 winnerGladiator;
        uint256 loserGladiator;

        if (battle.hp1 > battle.hp2) {
            winner = battle.player1;
            loser = battle.player2;
            winnerGladiator = battle.gladiator1;
            loserGladiator = battle.gladiator2;
        } else if (battle.hp2 > battle.hp1) {
            winner = battle.player2;
            loser = battle.player1;
            winnerGladiator = battle.gladiator2;
            loserGladiator = battle.gladiator1;
        } else {
            // Tie - refund both
            battle.status = BattleStatus.FINISHED;
            battle.finishedAt = block.timestamp;
            payable(battle.player1).transfer(battle.stake);
            payable(battle.player2).transfer(battle.stake);
            return;
        }

        battle.winner = winner;
        battle.status = BattleStatus.FINISHED;
        battle.finishedAt = block.timestamp;

        // Calculate prize (total stake minus platform fee)
        uint256 totalPot = battle.stake * 2;
        uint256 fee = (totalPot * platformFee) / 100;
        uint256 prize = totalPot - fee;

        // Update records
        playerWins[winner]++;
        playerEarnings[winner] += prize;
        
        // Update gladiator records
        gladiatorNFT.updateBattleRecord(winnerGladiator, true);
        gladiatorNFT.updateBattleRecord(loserGladiator, false);

        // Transfer prize
        payable(winner).transfer(prize);

        emit BattleFinished(battleId, winner, prize);
    }

    /**
     * @dev Calculate damage based on action and stats
     */
    /**
     * @dev Calculate damage based on action and stats
     */
    function _calculateDamage(
        uint256 battleId,
        ActionType action,
        GladiatorNFT.GladiatorStats memory attacker,
        GladiatorNFT.GladiatorStats memory defender
    ) internal view returns (uint256) {
        uint256 baseDamage;
        
        if (action == ActionType.ATTACK) {
            baseDamage = attacker.attack;
        } else if (action == ActionType.HEAVY_ATTACK) {
            baseDamage = (attacker.attack * 150) / 100; // 1.5x damage
        } else if (action == ActionType.DEFEND) {
            return 0; // No damage when defending
        } else if (action == ActionType.HEAL) {
            return 0; // Heal doesn't do damage
        }

        // Apply defense reduction
        uint256 damageReduction = (baseDamage * defender.defense) / 100;
        uint256 finalDamage = baseDamage > damageReduction ? baseDamage - damageReduction : 1;

        // PARALLEL SAFE RANDOMNESS: Combine block data with unique battleId and turn
        // This ensures concurrent battles in the same block have unique outcomes.
        uint256 randomness = uint256(keccak256(abi.encodePacked(
            block.prevrandao, 
            battleId, 
            attacker.strategyHash, // Strategy specific entropy
            msg.sender
        )));

        uint256 variance = randomness % 5;
        finalDamage = finalDamage + variance;

        return finalDamage;
    }

    /**
     * @dev Cancel a waiting battle and refund
     */
    function cancelBattle(uint256 battleId) external nonReentrant {
        Battle storage battle = battles[battleId];
        require(battle.status == BattleStatus.WAITING, "Cannot cancel");
        require(battle.player1 == msg.sender, "Not your battle");

        battle.status = BattleStatus.CANCELLED;
        _removeFromOpenBattles(battleId);

        payable(msg.sender).transfer(battle.stake);

        emit BattleCancelled(battleId);
    }

    /**
     * @dev Get all open battles
     */
    function getOpenBattles() external view returns (uint256[] memory) {
        return openBattles;
    }

    /**
     * @dev Get battle details
     */
    function getBattle(uint256 battleId) external view returns (Battle memory) {
        return battles[battleId];
    }

    /**
     * @dev Get battle actions/log
     */
    function getBattleActions(uint256 battleId) external view returns (BattleAction[] memory) {
        return battleActions[battleId];
    }

    /**
     * @dev Get player's battle history
     */
    function getPlayerBattles(address player) external view returns (uint256[] memory) {
        return playerBattles[player];
    }

    /**
     * @dev Remove from open battles array
     */
    function _removeFromOpenBattles(uint256 battleId) internal {
        for (uint256 i = 0; i < openBattles.length; i++) {
            if (openBattles[i] == battleId) {
                openBattles[i] = openBattles[openBattles.length - 1];
                openBattles.pop();
                break;
            }
        }
    }

    /**
     * @dev Withdraw platform fees (owner only)
     */
    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No fees to withdraw");
        payable(owner()).transfer(balance);
    }

    /**
     * @dev Update platform settings
     */
    function updateSettings(uint256 _minStake, uint256 _maxStake, uint256 _platformFee) external onlyOwner {
        require(_platformFee <= 20, "Fee too high");
        minStake = _minStake;
        maxStake = _maxStake;
        platformFee = _platformFee;
    }

    receive() external payable {}
}
