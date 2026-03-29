import { QORD_LOG } from '../../../data/qord-log';
import { RECEIVE_PROMPT } from '../../../data/receive-prompt';

// Simple in-memory rate limiter
const rateLimitMap = new Map();
const RATE_LIMIT = 30;
const RATE_WINDOW = 60 * 1000;

function isRateLimited(ip) {
  const now = Date.now();
  const record = rateLimitMap.get(ip);
  if (!record) {
    rateLimitMap.set(ip, { count: 1, start: now });
    return false;
  }
  if (now - record.start > RATE_WINDOW) {
    rateLimitMap.set(ip, { count: 1, start: now });
    return false;
  }
  record.count++;
  return record.count > RATE_LIMIT;
}

const MAX_MESSAGE_LENGTH = 1000;
const MAX_CONVERSATION_TURNS = 5;

export async function POST(request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    if (isRateLimited(ip)) {
      return Response.json(
        { error: 'Too many requests. Try again in a minute.' },
        { status: 429 }
      );
    }

    const { messages, node } = await request.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    }

    const userMsgCount = messages.filter(m => m.role === 'user').length;
    if (userMsgCount > MAX_CONVERSATION_TURNS) {
      return Response.json(
        { text: "That's 5 pulls on this node. Click another node to keep exploring.", limited: true },
        { status: 200 }
      );
    }

    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.content && lastMsg.content.length > MAX_MESSAGE_LENGTH) {
      return Response.json(
        { error: 'Message too long. Keep it under 1000 characters.' },
        { status: 400 }
      );
    }

    const trimmedMessages = messages.slice(-10);

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: 'API key not configured. Add ANTHROPIC_API_KEY to your environment variables.' },
        { status: 500 }
      );
    }

    if (!QORD_LOG) {
      return Response.json(
        { error: 'No qord log found. Run npm run setup after adding your qord-log.md.' },
        { status: 500 }
      );
    }

    const systemPrompt = `${RECEIVE_PROMPT}\n\nHere is the full qord log for this project:\n\n---\n${QORD_LOG}\n---`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: systemPrompt,
        messages: trimmedMessages,
      }),
    });

    if (!response.ok) {
      return Response.json(
        { error: `API error: ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const text = data.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n');

    return Response.json({ text });
  } catch (err) {
    return Response.json(
      { error: 'Internal error' },
      { status: 500 }
    );
  }
}
