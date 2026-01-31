/**
 * Strategy Engine - Converts natural language prompts to battle strategies
 * Uses Claude/OpenAI API to generate strategy code
 */

import OpenAI from 'openai';

// Strategy action types (must match smart contract)
export const ActionType = {
    ATTACK: 0,
    DEFEND: 1,
    HEAVY_ATTACK: 2,
    HEAL: 3
};

// Default strategy templates
export const defaultStrategies = {
    aggressive: {
        name: "Aggressive Fighter",
        description: "Always attacks, never defends. High risk, high reward.",
        code: `
function decideAction(self, enemy, turn) {
  // Always go for heavy attack if enemy HP is low
  if (enemy.hp < 30) {
    return 'HEAVY_ATTACK';
  }
  // Regular attack otherwise
  return 'ATTACK';
}
    `.trim()
    },

    defensive: {
        name: "Defensive Tank",
        description: "Defends when HP is low, attacks when safe.",
        code: `
function decideAction(self, enemy, turn) {
  // Defend when HP is low
  if (self.hp < 40) {
    return 'DEFEND';
  }
  // Heal if very low HP
  if (self.hp < 25) {
    return 'HEAL';
  }
  // Attack when safe
  return 'ATTACK';
}
    `.trim()
    },

    balanced: {
        name: "Balanced Warrior",
        description: "Adapts strategy based on the situation.",
        code: `
function decideAction(self, enemy, turn) {
  const hpDiff = self.hp - enemy.hp;
  
  // Winning - be aggressive
  if (hpDiff > 20) {
    return 'HEAVY_ATTACK';
  }
  
  // Losing - be defensive
  if (hpDiff < -20) {
    return self.hp < 30 ? 'HEAL' : 'DEFEND';
  }
  
  // Close fight - standard attack
  return 'ATTACK';
}
    `.trim()
    },

    gambler: {
        name: "The Gambler",
        description: "Unpredictable. Sometimes brilliant, sometimes disastrous.",
        code: `
function decideAction(self, enemy, turn) {
  const random = Math.random();
  
  // 40% chance heavy attack
  if (random < 0.4) {
    return 'HEAVY_ATTACK';
  }
  // 30% chance regular attack
  if (random < 0.7) {
    return 'ATTACK';
  }
  // 20% chance defend
  if (random < 0.9) {
    return 'DEFEND';
  }
  // 10% chance heal
  return 'HEAL';
}
    `.trim()
    },

    assassin: {
        name: "Silent Assassin",
        description: "Waits for the perfect moment, then strikes hard.",
        code: `
function decideAction(self, enemy, turn) {
  // First few turns - build up (defend)
  if (turn < 3) {
    return 'DEFEND';
  }
  
  // When enemy is weak - finish them
  if (enemy.hp < 25) {
    return 'HEAVY_ATTACK';
  }
  
  // When we're healthy - heavy attack
  if (self.hp > 60) {
    return 'HEAVY_ATTACK';
  }
  
  // Otherwise - regular attack
  return 'ATTACK';
}
    `.trim()
    }
};

/**
 * Generate a strategy from natural language prompt using AI
 */
export async function generateStrategyFromPrompt(prompt, apiKey) {
    const openai = new OpenAI({ apiKey });

    const systemPrompt = `You are an AI battle strategy generator. Given a natural language description of a fighting strategy, generate JavaScript code for a battle decision function.

The function signature must be:
function decideAction(self, enemy, turn) { ... }

Parameters:
- self: { hp: number, attack: number, defense: number, speed: number }
- enemy: { hp: number, attack: number, defense: number, speed: number }
- turn: number (current turn count, starts at 0)

Return value must be one of: 'ATTACK', 'DEFEND', 'HEAVY_ATTACK', 'HEAL'

Action effects:
- ATTACK: Normal damage based on attack stat
- HEAVY_ATTACK: 1.5x damage but leaves you vulnerable
- DEFEND: No damage dealt, but reduces incoming damage
- HEAL: Recover some HP (no damage dealt)

Return ONLY the JavaScript function code, no explanations or markdown.`;

    const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 500
    });

    return response.choices[0].message.content.trim();
}

/**
 * Parse and validate strategy code
 */
export function validateStrategy(code) {
    try {
        // Check if it contains the required function
        if (!code.includes('decideAction')) {
            return { valid: false, error: "Missing decideAction function" };
        }

        // Try to create the function
        const fn = new Function('self', 'enemy', 'turn', `
      ${code}
      return decideAction(self, enemy, turn);
    `);

        // Test with dummy data
        const result = fn(
            { hp: 100, attack: 20, defense: 10, speed: 5 },
            { hp: 80, attack: 15, defense: 8, speed: 6 },
            0
        );

        const validActions = ['ATTACK', 'DEFEND', 'HEAVY_ATTACK', 'HEAL'];
        if (!validActions.includes(result)) {
            return { valid: false, error: `Invalid action returned: ${result}` };
        }

        return { valid: true, code, testResult: result };
    } catch (error) {
        return { valid: false, error: error.message };
    }
}

/**
 * Execute a strategy to get the next action
 */
export function executeStrategy(code, self, enemy, turn) {
    try {
        const fn = new Function('self', 'enemy', 'turn', `
      ${code}
      return decideAction(self, enemy, turn);
    `);

        return fn(self, enemy, turn);
    } catch (error) {
        console.error("Strategy execution error:", error);
        return 'ATTACK'; // Default fallback
    }
}

/**
 * Get strategy hash for blockchain storage
 */
export function getStrategyHash(code) {
    // Simple hash function (in production use proper hashing)
    let hash = 0;
    for (let i = 0; i < code.length; i++) {
        const char = code.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return '0x' + Math.abs(hash).toString(16).padStart(64, '0');
}

export default {
    ActionType,
    defaultStrategies,
    generateStrategyFromPrompt,
    validateStrategy,
    executeStrategy,
    getStrategyHash
};
