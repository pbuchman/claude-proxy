import { describe, it, expect } from 'vitest';

function stripThinkingBlocks(body: any): any {
  if (!body?.messages?.length) return body;

  const messages = body.messages.map((msg: any) => {
    if (msg.role !== 'assistant' || !Array.isArray(msg.content)) return msg;

    const filtered = msg.content.filter((block: any) => {
      if (block.type === 'thinking') return false;

      // Remove text blocks that are empty or contain only whitespace
      if (block.type === 'text') {
        return block.text && block.text.trim().length > 0;
      }

      return true;
    });

    if (filtered.length === msg.content.length) return msg;

    return { ...msg, content: filtered };
  });

  return { ...body, messages };
}

describe('stripThinkingBlocks', () => {
  it('returns body unchanged when no messages', () => {
    const result = stripThinkingBlocks({});
    expect(result).toEqual({});
  });

  it('returns body unchanged when messages array is empty', () => {
    const result = stripThinkingBlocks({ messages: [] });
    expect(result).toEqual({ messages: [] });
  });

  it('returns message unchanged for non-assistant role', () => {
    const body = {
      messages: [
        {
          role: 'user',
          content: [{ type: 'text', text: 'Hello' }],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result).toEqual(body);
  });

  it('returns message unchanged when content is not an array', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: 'Plain text content',
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result).toEqual(body);
  });

  it('removes thinking blocks from assistant messages', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'thinking', text: 'Internal reasoning...' },
            { type: 'text', text: 'Actual response' },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0].content).toEqual([{ type: 'text', text: 'Actual response' }]);
  });

  it('removes empty text blocks', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'text', text: '' },
            { type: 'text', text: 'Valid response' },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0].content).toEqual([{ type: 'text', text: 'Valid response' }]);
  });

  it('removes whitespace-only text blocks', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'text', text: '   ' },
            { type: 'text', text: '\n\t' },
            { type: 'text', text: 'Valid response' },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0].content).toEqual([{ type: 'text', text: 'Valid response' }]);
  });

  it('removes both thinking blocks and empty text blocks', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'thinking', text: 'Reasoning...' },
            { type: 'text', text: '' },
            { type: 'text', text: '   ' },
            { type: 'text', text: 'Valid response' },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0].content).toEqual([{ type: 'text', text: 'Valid response' }]);
  });

  it('preserves non-text, non-thinking blocks', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'thinking', text: 'Reasoning...' },
            { type: 'text', text: 'Response' },
            { type: 'image', source: { type: 'url', url: 'https://example.com/image.png' } },
            { type: 'tool_use', id: 'tool_123', name: 'calculator', input: {} },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0].content).toEqual([
      { type: 'text', text: 'Response' },
      { type: 'image', source: { type: 'url', url: 'https://example.com/image.png' } },
      { type: 'tool_use', id: 'tool_123', name: 'calculator', input: {} },
    ]);
  });

  it('handles multiple messages independently', () => {
    const body = {
      messages: [
        {
          role: 'user',
          content: [{ type: 'text', text: 'User message' }],
        },
        {
          role: 'assistant',
          content: [
            { type: 'thinking', text: 'Reasoning...' },
            { type: 'text', text: '   ' },
            { type: 'text', text: 'Assistant response' },
          ],
        },
        {
          role: 'user',
          content: [{ type: 'text', text: 'Follow-up' }],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0]).toEqual(body.messages[0]);
    expect(result.messages[1].content).toEqual([{ type: 'text', text: 'Assistant response' }]);
    expect(result.messages[2]).toEqual(body.messages[2]);
  });

  it('returns message unchanged when no filtering needed', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'text', text: 'Valid response 1' },
            { type: 'text', text: 'Valid response 2' },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    // Should return the same object reference since no changes
    expect(result.messages[0]).toBe(body.messages[0]);
  });

  it('handles message with only thinking blocks (results in empty array)', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'thinking', text: 'Reasoning...' },
            { type: 'thinking', text: 'More reasoning...' },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0].content).toEqual([]);
  });

  it('handles text block with only newlines and tabs', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'text', text: '\n\n\n\t\t\t' },
            { type: 'text', text: 'Valid' },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0].content).toEqual([{ type: 'text', text: 'Valid' }]);
  });

  it('preserves text with meaningful content including whitespace', () => {
    const body = {
      messages: [
        {
          role: 'assistant',
          content: [
            { type: 'text', text: '  Hello world  ' },
            { type: 'text', text: '\nParagraph 1\n\nParagraph 2' },
          ],
        },
      ],
    };
    const result = stripThinkingBlocks(body);
    expect(result.messages[0].content).toEqual(body.messages[0].content);
  });
});
