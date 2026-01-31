class BattleEngine {
    constructor() {
        this.actions = ['ATTACK', 'HEAVY_ATTACK', 'DEFEND', 'HEAL']
    }

    async simulateBattle(gladiator1, gladiator2, onTurn) {
        const g1 = {
            ...gladiator1,
            currentHp: gladiator1.stats?.hp || 100,
            maxHp: gladiator1.stats?.hp || 100
        }
        const g2 = {
            ...gladiator2,
            currentHp: gladiator2.stats?.hp || 100,
            maxHp: gladiator2.stats?.hp || 100
        }

        const turns = []
        let turn = 0
        const maxTurns = 15

        while (g1.currentHp > 0 && g2.currentHp > 0 && turn < maxTurns) {
            turn++

            // Determine who attacks first based on speed
            const g1Speed = g1.stats?.speed || 5
            const g2Speed = g2.stats?.speed || 5
            const g1First = g1Speed >= g2Speed

            const attackOrder = g1First ? [g1, g2] : [g2, g1]

            for (let i = 0; i < 2; i++) {
                const attacker = attackOrder[i]
                const defender = attackOrder[1 - i]

                if (attacker.currentHp <= 0) continue

                // Calculate damage
                const attackPower = attacker.stats?.attack || 15
                const defensePower = defender.stats?.defense || 10

                const baseDamage = Math.floor(attackPower * (0.8 + Math.random() * 0.4))
                const defense = Math.floor(defensePower * 0.3)
                const damage = Math.max(5, baseDamage - defense)

                defender.currentHp = Math.max(0, defender.currentHp - damage)

                const turnData = {
                    turn,
                    attacker: attacker.name,
                    defender: defender.name,
                    damage,
                    attackerHp: attacker.currentHp,
                    defenderHp: defender.currentHp,
                    isG1Attacking: attacker === g1
                }

                turns.push(turnData)

                // Send turn update with delay for animation
                if (onTurn) {
                    onTurn(turnData)
                    await this.delay(800) // Delay between attacks for animation
                }

                if (defender.currentHp <= 0) break
            }

            await this.delay(500) // Delay between turns
        }

        // Determine winner
        const winner = g1.currentHp > g2.currentHp ? gladiator1 : gladiator2
        const loser = g1.currentHp > g2.currentHp ? gladiator2 : gladiator1

        return {
            winner: {
                name: winner.name,
                remainingHp: g1.currentHp > g2.currentHp ? g1.currentHp : g2.currentHp
            },
            loser: {
                name: loser.name
            },
            turns
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms))
    }
}

module.exports = BattleEngine
