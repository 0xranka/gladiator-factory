/**
 * Battle Simulator - Runs battles between AI gladiators
 * Simulates the on-chain battle logic for frontend preview
 */

import { executeStrategy, ActionType } from './strategyEngine.js';

/**
 * Gladiator class for battle simulation
 */
export class Gladiator {
    constructor(id, stats, strategyCode, owner) {
        this.id = id;
        this.owner = owner;
        this.maxHp = stats.hp;
        this.hp = stats.hp;
        this.attack = stats.attack;
        this.defense = stats.defense;
        this.speed = stats.speed;
        this.strategyCode = strategyCode;
    }

    getStats() {
        return {
            hp: this.hp,
            attack: this.attack,
            defense: this.defense,
            speed: this.speed
        };
    }

    takeDamage(amount) {
        const actualDamage = Math.max(1, amount - Math.floor(this.defense / 2));
        this.hp = Math.max(0, this.hp - actualDamage);
        return actualDamage;
    }

    heal(amount) {
        const healAmount = Math.min(amount, this.maxHp - this.hp);
        this.hp += healAmount;
        return healAmount;
    }

    isAlive() {
        return this.hp > 0;
    }

    decideAction(enemy, turn) {
        return executeStrategy(this.strategyCode, this.getStats(), enemy.getStats(), turn);
    }
}

/**
 * Battle action log entry
 */
class BattleLogEntry {
    constructor(turn, gladiatorId, action, damage, targetHp, message) {
        this.turn = turn;
        this.gladiatorId = gladiatorId;
        this.action = action;
        this.damage = damage;
        this.targetHp = targetHp;
        this.message = message;
        this.timestamp = Date.now();
    }
}

/**
 * Battle Simulator class
 */
export class BattleSimulator {
    constructor(gladiator1, gladiator2, maxTurns = 50) {
        this.gladiator1 = gladiator1;
        this.gladiator2 = gladiator2;
        this.maxTurns = maxTurns;
        this.currentTurn = 0;
        this.log = [];
        this.isFinished = false;
        this.winner = null;
    }

    /**
     * Calculate damage based on action type
     */
    calculateDamage(attacker, defender, action) {
        let baseDamage = 0;

        switch (action) {
            case 'ATTACK':
                baseDamage = attacker.attack;
                break;
            case 'HEAVY_ATTACK':
                baseDamage = Math.floor(attacker.attack * 1.5);
                break;
            case 'DEFEND':
            case 'HEAL':
                return 0;
            default:
                baseDamage = attacker.attack;
        }

        // Add some randomness (±20%)
        const variance = 0.8 + Math.random() * 0.4;
        baseDamage = Math.floor(baseDamage * variance);

        // Critical hit chance (10%)
        if (Math.random() < 0.1) {
            baseDamage = Math.floor(baseDamage * 1.5);
            this.log.push(new BattleLogEntry(
                this.currentTurn,
                attacker.id,
                'CRITICAL',
                0,
                defender.hp,
                `💥 Critical hit!`
            ));
        }

        return baseDamage;
    }

    /**
     * Execute single turn
     */
    executeTurn() {
        if (this.isFinished) return null;

        this.currentTurn++;

        // Determine turn order based on speed
        let first, second;
        if (this.gladiator1.speed >= this.gladiator2.speed) {
            first = this.gladiator1;
            second = this.gladiator2;
        } else {
            first = this.gladiator2;
            second = this.gladiator1;
        }

        // First gladiator's action
        const action1 = first.decideAction(second, this.currentTurn);
        this.processAction(first, second, action1);

        // Check if battle ended
        if (!second.isAlive()) {
            this.finishBattle(first);
            return this.log[this.log.length - 1];
        }

        // Second gladiator's action (if still alive)
        const action2 = second.decideAction(first, this.currentTurn);
        this.processAction(second, first, action2);

        // Check if battle ended
        if (!first.isAlive()) {
            this.finishBattle(second);
        }

        // Check max turns
        if (this.currentTurn >= this.maxTurns && !this.isFinished) {
            // Determine winner by remaining HP
            if (this.gladiator1.hp > this.gladiator2.hp) {
                this.finishBattle(this.gladiator1);
            } else if (this.gladiator2.hp > this.gladiator1.hp) {
                this.finishBattle(this.gladiator2);
            } else {
                // True tie
                this.isFinished = true;
                this.winner = null;
                this.log.push(new BattleLogEntry(
                    this.currentTurn, null, 'TIE', 0, 0, "⚔️ The battle ends in a draw!"
                ));
            }
        }

        return this.log[this.log.length - 1];
    }

    /**
     * Process a single action
     */
    processAction(attacker, defender, action) {
        let message = '';
        let damage = 0;

        switch (action) {
            case 'ATTACK':
                damage = this.calculateDamage(attacker, defender, action);
                const actualDamage = defender.takeDamage(damage);
                message = `⚔️ Gladiator #${attacker.id} attacks for ${actualDamage} damage!`;
                break;

            case 'HEAVY_ATTACK':
                damage = this.calculateDamage(attacker, defender, action);
                const heavyDamage = defender.takeDamage(damage);
                message = `💪 Gladiator #${attacker.id} unleashes a HEAVY ATTACK for ${heavyDamage} damage!`;
                break;

            case 'DEFEND':
                attacker.defense += 5; // Temporary defense boost
                message = `🛡️ Gladiator #${attacker.id} takes a defensive stance!`;
                break;

            case 'HEAL':
                const healAmount = attacker.heal(15);
                message = `💚 Gladiator #${attacker.id} heals for ${healAmount} HP!`;
                break;

            default:
                damage = this.calculateDamage(attacker, defender, 'ATTACK');
                defender.takeDamage(damage);
                message = `⚔️ Gladiator #${attacker.id} attacks for ${damage} damage!`;
        }

        this.log.push(new BattleLogEntry(
            this.currentTurn,
            attacker.id,
            action,
            damage,
            defender.hp,
            message
        ));
    }

    /**
     * Finish the battle
     */
    finishBattle(winner) {
        this.isFinished = true;
        this.winner = winner;
        this.log.push(new BattleLogEntry(
            this.currentTurn,
            winner.id,
            'VICTORY',
            0,
            winner.hp,
            `🏆 Gladiator #${winner.id} wins the battle with ${winner.hp} HP remaining!`
        ));
    }

    /**
     * Run entire battle simulation
     */
    runFullBattle() {
        while (!this.isFinished && this.currentTurn < this.maxTurns) {
            this.executeTurn();
        }

        return {
            winner: this.winner,
            turns: this.currentTurn,
            log: this.log,
            gladiator1FinalHp: this.gladiator1.hp,
            gladiator2FinalHp: this.gladiator2.hp
        };
    }

    /**
     * Get current battle state
     */
    getState() {
        return {
            turn: this.currentTurn,
            isFinished: this.isFinished,
            winner: this.winner ? this.winner.id : null,
            gladiator1: {
                id: this.gladiator1.id,
                hp: this.gladiator1.hp,
                maxHp: this.gladiator1.maxHp
            },
            gladiator2: {
                id: this.gladiator2.id,
                hp: this.gladiator2.hp,
                maxHp: this.gladiator2.maxHp
            },
            log: this.log
        };
    }
}

/**
 * Run a quick test battle
 */
export function testBattle() {
    const strategy1 = `
    function decideAction(self, enemy, turn) {
      if (enemy.hp < 30) return 'HEAVY_ATTACK';
      return 'ATTACK';
    }
  `;

    const strategy2 = `
    function decideAction(self, enemy, turn) {
      if (self.hp < 40) return 'DEFEND';
      return 'ATTACK';
    }
  `;

    const g1 = new Gladiator(1, { hp: 100, attack: 20, defense: 10, speed: 5 }, strategy1, '0x123');
    const g2 = new Gladiator(2, { hp: 90, attack: 25, defense: 8, speed: 6 }, strategy2, '0x456');

    const battle = new BattleSimulator(g1, g2);
    const result = battle.runFullBattle();

    console.log("\n🏟️  BATTLE SIMULATION RESULT\n");
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    result.log.forEach(entry => {
        console.log(`[Turn ${entry.turn}] ${entry.message}`);
    });
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`Winner: Gladiator #${result.winner?.id || 'TIE'}`);
    console.log(`Total Turns: ${result.turns}`);
    console.log(`Final HP - G1: ${result.gladiator1FinalHp}, G2: ${result.gladiator2FinalHp}`);

    return result;
}

// Run test if called directly
if (process.argv[1].includes('battleSimulator')) {
    testBattle();
}

export default {
    Gladiator,
    BattleSimulator,
    testBattle
};
