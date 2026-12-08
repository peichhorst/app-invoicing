# Choosing a Codex model for ClientWave

| Work | Suggested setting | Example |
| --- | --- | --- |
| Small, well-defined edit | GPT-6.2 Sol, Low | Rename a label or adjust table spacing. |
| Everyday feature work | GPT-6.2 Sol, Medium | Add a filter to Sitewide Users. |
| Changes affecting access, money, or existing data | GPT-6.2 Astra, High | Change trial expiry or Stripe onboarding permissions. |
| Several flows interact | GPT-6.2 Astra, Extra High | Before releasing email confirmation, trace signup, invitations, Google sign-in and existing sessions together. |
| One especially difficult unresolved question | GPT-6.2 Astra, Max | Investigate a recurring billing discrepancy after the first review leaves its cause unclear. |
| A broad task with independent parts | GPT-6.2 Astra, Ultra | Review authentication, billing and scheduling in parallel for a release. |

Higher effort can take longer and use more of the Pro allowance. Ultra uses subagents for parallel work. Once Vercel starts a build, its build environment and cache determine build time independently of the Codex setting. [OpenAI model guide](https://learn.chatgpt.com/docs/models)

## When to suggest a switch

During active ClientWave work, give a brief in-chat heads-up when changing the model or effort would materially help. Name the suggested setting and the specific reason. For example, ?I'd use Astra on Extra High for this review because an existing session and a new signup reach onboarding through different paths.?

The user controls the current conversation's model and effort in the picker under the composer, or with `/model` in the CLI. [Codex model controls](https://learn.chatgpt.com/docs/models)
