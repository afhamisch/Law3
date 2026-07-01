---
name: run-all-agents
description: >
  Run all three daily agents in sequence for Alan F. Hamisch.
  Triggers on: "run all agents", "run the full system", "morning run", 
  "run everything", "full daily run", "start the day", "run the agents".
---

# Run All Three Agents in Sequence

Run Agent 1, then Agent 2, then Agent 3 in order. Each agent feeds into the next.

## Execution order

1. **Run Agent 1 first** — court monitor. Let it complete fully before proceeding.
2. **Run Agent 2 second** — morning briefing. Pass Agent 1 output in. Let it complete.
3. **Run Agent 3 third** — email response. Runs independently of Agent 1 and 2.

## Schedule context

- **Morning run (7:30am):** Run Agent 1 and Agent 2 together. Optionally run Agent 3 if emails need processing.
- **Afternoon run (1:30pm):** Run Agent 3 only.
- **Evening run (5:30pm):** Run Agent 3 only.

## Output

Deliver a combined summary at the end showing:
- Agent 1: filings logged, new matters created, dates calendared
- Agent 2: briefing delivered, attention items flagged
- Agent 3: emails classified, holding responses sent, scheduling drafts queued

Keep the combined summary to one screen. Alan reads this in under 2 minutes.

## If any agent fails

Note which agent failed and why, then continue with the remaining agents. Never stop the full run because one agent hit an error. Always complete all three and report failures at the end.
