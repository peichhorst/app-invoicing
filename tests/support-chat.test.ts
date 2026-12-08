import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateChatResponse } from '../src/services/chatAgent';
import chatbotService from '../src/services/ChatbotService';

const exchange = [
  'What does this service cost?',
  'What is the cost?',
  'What ticketing system do you integrate with?',
  'Support ticketing',
  'do you have a ticketing API',
  'Tech support',
];

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('anonymized customer support exchange', () => {
  it.each(['', 'configured-key'])('answers the complete exchange with API key %s', async key => {
    vi.stubEnv('OPENAI_API_KEY', key);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const history: { role: 'user' | 'assistant'; content: string }[] = [];
    for (const [index, question] of exchange.entries()) {
      const answer = await generateChatResponse(question, history);
      expect(answer.sources.length).toBeGreaterThan(0);
      expect(answer.usedFallback).toBe(false);
      expect(answer.text).not.toMatch(/Hi there|feel free|pricing varies|what aspect/i);
      if (index < 2) {
        expect(answer.text).toContain('Free and Pro');
        expect(answer.text).toContain('30-day');
        expect(answer.text).toContain('Dashboard > Settings > Plan');
        expect(answer.text).toContain('Upgrade Plan');
        expect(answer.text).toContain('monthly amount before you pay');
        expect(answer.text).toContain('team member or a client');
        expect(answer.text).toContain('subscription or a service on an invoice?');
        expect(answer.text).not.toMatch(/29|79|149/);
      } else if (index < 5) {
        expect(answer.text).toContain('does not currently provide');
        expect(answer.text).toContain('ticketing API');
        expect(answer.text).toContain('Which ticketing system');
        expect(answer.text).toContain('create tickets or sync their status?');
      } else {
        expect(answer.text).toContain('support@clientwave.app');
        expect(answer.text).toContain('Which screen');
        expect(answer.text).toContain('error message');
      }
      history.push({ role: 'user', content: question }, { role: 'assistant', content: answer.text });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('matches only whole greetings and keeps substantive questions', () => {
    expect(chatbotService.getResponse('Hi!')).toContain('Hello!');
    expect(chatbotService.getResponse('What does this service cost?')).toContain('Free and Pro');
    expect(chatbotService.getResponse('Something broke')).toContain('Which ClientWave screen');
  });
  it.each(['rejected', 'unavailable', 'invalid-json'])('asks a specific question on provider failure: %s', async failure => {
    vi.stubEnv('OPENAI_API_KEY', 'test-key');
    const mock = failure === 'unavailable'
      ? vi.fn().mockRejectedValue(new Error('offline'))
      : vi.fn().mockResolvedValue({ ok: failure !== 'rejected', json: () => Promise.reject(new Error('bad json')) });
    vi.stubGlobal('fetch', mock);
    const answer = await generateChatResponse('My dashboard widget disappeared');
    expect(answer.usedFallback).toBe(true);
    expect(answer.text).toContain('Which ClientWave screen');
    expect(answer.text).toContain('workspace owner, a team member, or a client?');
  });
  it('preserves the invoice how-to playbook', async () => {
    const answer = await generateChatResponse('How do I create an invoice?');
    expect(answer.text).toContain('Dashboard > Invoices');
    expect(answer.text).toContain('Send Invoice');
  });
});
