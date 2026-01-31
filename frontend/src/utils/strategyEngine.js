import { ethers } from 'ethers';

/**
 * Strategy Engine - Converts natural language prompts to battle strategies
 * Can use Claude/OpenAI API for real generation or fallback to templates
 */

// Default strategy templates
export const defaultStrategies = {
    aggressive: {
        id: 'aggressive',
        name: '🔥 Aggressive Fighter',
        description: 'Always attacks, never defends. High risk, high reward.',
        code: `function decideAction(self, enemy, turn) {
  if (enemy.hp < 30) return 'HEAVY_ATTACK';
  return 'ATTACK';
}`
    },
    defensive: {
        id: 'defensive',
        name: '🛡️ Defensive Tank',
        description: 'Defends when HP is low, attacks when safe.',
        code: `function decideAction(self, enemy, turn) {
  if (self.hp < 40) return 'DEFEND';
  if (self.hp < 25) return 'HEAL';
  return 'ATTACK';
}`
    },
    balanced: {
        id: 'balanced',
        name: '⚖️ Balanced Warrior',
        description: 'Adapts strategy based on the situation.',
        code: `function decideAction(self, enemy, turn) {
  const hpDiff = self.hp - enemy.hp;
  if (hpDiff > 20) return 'HEAVY_ATTACK';
  if (hpDiff < -20) return 'DEFEND';
  return 'ATTACK';
}`
    },
    assassin: {
        id: 'assassin',
        name: '🗡️ Silent Assassin',
        description: 'Waits for the perfect moment, then strikes hard.',
        code: `function decideAction(self, enemy, turn) {
  if (turn < 3) return 'DEFEND';
  if (enemy.hp < 25) return 'HEAVY_ATTACK';
  return 'ATTACK';
}`
    },
    gambler: {
        id: 'gambler',
        name: '🎲 The Gambler',
        description: 'Unpredictable. Sometimes brilliant, sometimes disastrous.',
        code: `function decideAction(self, enemy, turn) {
  const random = Math.random();
  if (random < 0.4) return 'HEAVY_ATTACK';
  if (random < 0.7) return 'ATTACK';
  if (random < 0.9) return 'DEFEND';
  return 'HEAL';
}`
    }
};

/**
 * Generate strategy code from natural language prompt
 * Falls back to template matching if API not available
 */
export async function generateStrategyFromPrompt(prompt, apiKey = null) {
    // If API key provided, use real AI generation
    if (apiKey) {
        try {
            return await generateWithAPI(prompt, apiKey);
        } catch (err) {
            console.warn('API generation failed, falling back to template:', err);
        }
    }

    // Fallback to template matching
    return generateFromTemplate(prompt);
}

/**
 * Generate strategy using OpenAI API
 */
async function generateWithAPI(prompt, apiKey) {
    const systemPrompt = `You are an AI battle strategy generator. Given a natural language description of a fighting strategy, generate JavaScript code for a battle decision function.

The function signature must be:
function decideAction(self, enemy, turn) { ... }

Parameters:
- self: { hp: number, attack: number, defense: number, speed: number }
- enemy: { hp: number, attack: number, defense: number, speed: number }
- turn: number (current turn count, starts at 0)

Return value must be one of: 'ATTACK', 'DEFEND', 'HEAVY_ATTACK', 'HEAL'

Return ONLY the JavaScript function code, no explanations or markdown.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: prompt }
            ],
            temperature: 0.7,
            max_tokens: 500
        })
    });

    const data = await response.json();
    return data.choices[0].message.content.trim();
}

/**
 * Generate strategy from template based on keywords
 */
export function generateFromTemplate(prompt) {
    const lowerPrompt = prompt.toLowerCase();

    // Aggressive keywords
    if (
        lowerPrompt.includes('agresif') ||
        lowerPrompt.includes('aggressive') ||
        lowerPrompt.includes('saldır') ||
        lowerPrompt.includes('attack') ||
        lowerPrompt.includes('vuruş')
    ) {
        return `function decideAction(self, enemy, turn) {
  // Aggressive strategy based on: "${prompt}"
  if (enemy.hp < 30) {
    return 'HEAVY_ATTACK'; // Finish them!
  }
  if (self.hp > 50) {
    return 'HEAVY_ATTACK'; // We're healthy, go hard
  }
  return 'ATTACK'; // Keep attacking
}`;
    }

    // Defensive keywords
    if (
        lowerPrompt.includes('defans') ||
        lowerPrompt.includes('defensive') ||
        lowerPrompt.includes('savun') ||
        lowerPrompt.includes('koru') ||
        lowerPrompt.includes('tank')
    ) {
        return `function decideAction(self, enemy, turn) {
  // Defensive strategy based on: "${prompt}"
  if (self.hp < 30) {
    return 'HEAL'; // Critical HP, must heal
  }
  if (self.hp < 50) {
    return 'DEFEND'; // Play it safe
  }
  return 'ATTACK'; // Attack when safe
}`;
    }

    // Balanced keywords
    if (
        lowerPrompt.includes('denge') ||
        lowerPrompt.includes('balanced') ||
        lowerPrompt.includes('akıllı') ||
        lowerPrompt.includes('smart') ||
        lowerPrompt.includes('adapt')
    ) {
        return `function decideAction(self, enemy, turn) {
  // Balanced strategy based on: "${prompt}"
  const hpDiff = self.hp - enemy.hp;
  
  if (hpDiff > 25) {
    return 'HEAVY_ATTACK'; // Winning, be aggressive
  }
  if (hpDiff < -25) {
    return self.hp < 30 ? 'HEAL' : 'DEFEND';
  }
  return 'ATTACK'; // Even fight
}`;
    }

    // Assassin keywords
    if (
        lowerPrompt.includes('assassin') ||
        lowerPrompt.includes('suikast') ||
        lowerPrompt.includes('bekle') ||
        lowerPrompt.includes('wait') ||
        lowerPrompt.includes('sabır')
    ) {
        return `function decideAction(self, enemy, turn) {
  // Assassin strategy based on: "${prompt}"
  
  // Early game: build up
  if (turn < 3) {
    return 'DEFEND';
  }
  
  // Enemy weak: finish
  if (enemy.hp < 25) {
    return 'HEAVY_ATTACK';
  }
  
  // When we're healthy
  if (self.hp > 60) {
    return 'HEAVY_ATTACK';
  }
  
  return 'ATTACK';
}`;
    }

    // Default smart strategy
    return `function decideAction(self, enemy, turn) {
  // Custom strategy based on: "${prompt}"
  
  // Early game: build up
  if (turn < 2) {
    return 'DEFEND';
  }
  
  // Low HP: survive
  if (self.hp < 25) {
    return Math.random() > 0.5 ? 'HEAL' : 'DEFEND';
  }
  
  // Enemy weak: finish
  if (enemy.hp < 20) {
    return 'HEAVY_ATTACK';
  }
  
  // Default: attack
  return 'ATTACK';
}`;
}

/**
 * Validate strategy code
 */
export function validateStrategy(code) {
    try {
        if (!code.includes('decideAction')) {
            return { valid: false, error: 'Missing decideAction function' };
        }

        // Try to create and test the function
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
        console.error('Strategy execution error:', error);
        return 'ATTACK'; // Default fallback
    }
}

/**
 * Get strategy hash for blockchain storage
 */
export function getStrategyHash(code) {
    return ethers.keccak256(ethers.toUtf8Bytes(code));
}

/**
 * Generate random stats for a gladiator
 */
export function generateRandomStats() {
    return {
        hp: 50 + Math.floor(Math.random() * 51),      // 50-100
        attack: 10 + Math.floor(Math.random() * 21),   // 10-30
        defense: 5 + Math.floor(Math.random() * 16),   // 5-20
        speed: 1 + Math.floor(Math.random() * 10)      // 1-10
    };
}

export default {
    defaultStrategies,
    generateStrategyFromPrompt,
    generateFromTemplate,
    validateStrategy,
    executeStrategy,
    getStrategyHash,
    generateRandomStats
};
