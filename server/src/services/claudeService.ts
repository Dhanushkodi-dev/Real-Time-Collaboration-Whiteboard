import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY
});

export const claudeService = {

    /**
     * Feature 1: Auto-generate a creative whiteboard session name.
     * Called when a user creates a new room and wants a generated name.
     */
    async generateSessionName(): Promise<string> {
        try {
            const message = await client.messages.create({
                model: 'claude-sonnet-4-5',
                max_tokens: 64,
                messages: [{
                    role: 'user',
                    content:
                        'Generate one creative, fun whiteboard session name (2-4 words, title-cased). ' +
                        'Examples: "Ocean Dreams", "Neon City Sketch", "Cosmic Blueprint". ' +
                        'Respond with ONLY the name, nothing else.'
                }]
            });
            const text =
                message.content[0].type === 'text' ? message.content[0].text.trim() : '';
            return text || 'Untitled Board';
        } catch (err) {
            console.error('Claude generateSessionName error:', err);
            return 'Untitled Board';
        }
    },

    /**
     * Feature 2: Return drawing suggestions for a given theme/prompt.
     * Helps users who don't know what to draw on a blank canvas.
     */
    async getDrawingSuggestions(prompt: string): Promise<string[]> {
        try {
            const message = await client.messages.create({
                model: 'claude-sonnet-4-5',
                max_tokens: 512,
                system: `You are a creative drawing assistant for a collaborative whiteboard app.
Given a theme, suggest 5 specific, drawable elements.
Return ONLY a valid JSON array of short strings (each ≤ 60 chars).
Example: ["Draw a sun with radiating lines","Add fluffy clouds top-right","Sketch a sailboat below"]`,
                messages: [{
                    role: 'user',
                    content: `Theme: "${prompt.slice(0, 200)}"`
                }]
            });
            const text =
                message.content[0].type === 'text' ? message.content[0].text : '[]';
            // Strip markdown code fences if Claude wraps it
            const cleaned = text.replace(/```json|```/g, '').trim();
            const parsed = JSON.parse(cleaned);
            return Array.isArray(parsed)
                ? (parsed as unknown[]).slice(0, 5).map(String)
                : [];
        } catch (err) {
            console.error('Claude getDrawingSuggestions error:', err);
            return [];
        }
    },

    /**
     * Feature 3: Chat message moderation.
     * Returns true if the message is safe, false if it should be blocked.
     * Designed to be fast and non-blocking – failures default to safe.
     */
    async moderateMessage(content: string): Promise<boolean> {
        try {
            const message = await client.messages.create({
                model: 'claude-sonnet-4-5',
                max_tokens: 10,
                system:
                    'You are a content moderator for a collaborative workspace chat. ' +
                    'Reply ONLY with "SAFE" or "BLOCK". ' +
                    'Block hate speech, threats, explicit content, and severe harassment.',
                messages: [{
                    role: 'user',
                    content: `Is this message appropriate?\n"${content.slice(0, 300)}"`
                }]
            });
            const verdict =
                message.content[0].type === 'text'
                    ? message.content[0].text.trim().toUpperCase()
                    : 'SAFE';
            return verdict !== 'BLOCK';
        } catch (err) {
            // On Claude API failure, default to allowing the message
            console.error('Claude moderateMessage error:', err);
            return true;
        }
    }
};
