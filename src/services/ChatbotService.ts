import { findSupportPlaybookResponse } from './supportPlaybooks';

/** Provides specific, deterministic guidance when the model is unavailable. */
class ChatbotService {
  public getResponse(input: string): string {
    const playbook = findSupportPlaybookResponse(input);
    if (playbook) return playbook.text;
    // Match only a standalone greeting: "hi" inside "this" is not a greeting.
    if (/^(hello|hi|hey|greetings)[!.,\s]*$/i.test(input.trim())) {
      return 'Hello! What would you like to do in ClientWave?';
    }
    return "I don't have a verified answer for that question yet. Which ClientWave screen are you using, what action are you trying to take, and are you the workspace owner, a team member, or a client?";
  }
}

const chatbotService = new ChatbotService();
export default chatbotService;
