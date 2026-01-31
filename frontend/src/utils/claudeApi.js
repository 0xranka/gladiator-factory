/**
 * Claude API Service - Anthropic Claude Integration
 * Generates AI battle strategies from natural language prompts
 */

const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';

/**
 * Generate strategy code using Claude API
 * @param {string} prompt - Natural language strategy description
 * @param {string} apiKey - Anthropic API key
 * @returns {Promise<string>} Generated JavaScript strategy code
 */
export async function generateStrategyWithClaude(prompt, apiKey) {
    if (!apiKey) {
        throw new Error('Claude API key is required');
    }

    const systemPrompt = `You are an AI battle strategy generator for a blockchain fighting game called "Gladiator Factory".

Given a natural language description of a fighting strategy, generate JavaScript code for a battle decision function.

## Function Signature
\`\`\`javascript
function decideAction(self, enemy, turn) {
  // Your logic here
  return 'ACTION_TYPE';
}
\`\`\`

## Parameters
- \`self\`: Object with properties { hp: number, attack: number, defense: number, speed: number }
- \`enemy\`: Object with properties { hp: number, attack: number, defense: number, speed: number }
- \`turn\`: number (current turn count, starts at 0)

## Return Values (must be exactly one of these strings)
- \`'ATTACK'\` - Normal damage based on attack stat
- \`'HEAVY_ATTACK'\` - 1.5x damage but risky
- \`'DEFEND'\` - Reduces incoming damage, no damage dealt
- \`'HEAL'\` - Recover some HP, no damage dealt

## Rules
1. Return ONLY the JavaScript function code
2. No markdown formatting, no explanations
3. Code must be valid JavaScript
4. Always return one of the four valid action strings
5. Consider HP thresholds, turn count, and stat comparisons

## Example Output
function decideAction(self, enemy, turn) {
  if (enemy.hp < 30) return 'HEAVY_ATTACK';
  if (self.hp < 25) return 'HEAL';
  return 'ATTACK';
}`;

    try {
        const response = await fetch(CLAUDE_API_URL, {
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
                system: systemPrompt,
                messages: [
                    {
                        role: 'user',
                        content: `Generate a battle strategy function based on this description:\n\n"${prompt}"\n\nReturn only the JavaScript function code, nothing else.`
                    }
                ]
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API error: ${response.status}`);
        }

        const data = await response.json();

        // Extract the text content from Claude's response
        const content = data.content?.[0]?.text || '';

        // Clean up the response - remove any markdown code blocks if present
        let code = content
            .replace(/```javascript\n?/g, '')
            .replace(/```js\n?/g, '')
            .replace(/```\n?/g, '')
            .trim();

        return code;
    } catch (error) {
        console.error('Claude API error:', error);
        throw error;
    }
}

/**
 * Validate that the generated code is safe and correct
 */
export function validateGeneratedCode(code) {
    // Check for dangerous patterns
    const dangerousPatterns = [
        /eval\s*\(/,
        /Function\s*\(/,
        /import\s*\(/,
        /require\s*\(/,
        /fetch\s*\(/,
        /XMLHttpRequest/,
        /document\./,
        /window\./,
        /localStorage/,
        /sessionStorage/
    ];

    for (const pattern of dangerousPatterns) {
        if (pattern.test(code)) {
            return { valid: false, error: 'Code contains potentially dangerous patterns' };
        }
    }

    // Check for required function
    if (!code.includes('decideAction')) {
        return { valid: false, error: 'Missing decideAction function' };
    }

    // Try to execute and validate
    try {
        const fn = new Function('self', 'enemy', 'turn', `
      ${code}
      return decideAction(self, enemy, turn);
    `);

        // Test with sample data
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
        return { valid: false, error: `Code execution failed: ${error.message}` };
    }
}

/**
 * Generate and validate strategy in one call
 */
export async function generateAndValidateStrategy(prompt, apiKey) {
    const code = await generateStrategyWithClaude(prompt, apiKey);
    const validation = validateGeneratedCode(code);

    if (!validation.valid) {
        throw new Error(validation.error);
    }

    return {
        code,
        testResult: validation.testResult
    };
}

export default {
    generateStrategyWithClaude,
    validateGeneratedCode,
    generateAndValidateStrategy
};
