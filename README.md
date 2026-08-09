# AFH Daily Agents

Three-agent daily workflow system for The Law Office of Alan F. Hamisch, Esq.

## What this plugin does

Automates the daily practice workflow across Gmail, Clio, and Google Calendar using three coordinated agents.

## The three agents

### Agent 1: Court and Document Intelligence
Runs every morning. Pulls court notices from Gmail, extracts dates and deadlines from filings, logs everything to Clio, and creates calendar entries for every date found. Creates new Clio matters automatically when a filing arrives with no existing match.

**Trigger:** "run Agent 1" or "run court monitor"

### Agent 2: Morning Briefing Digest
Runs after Agent 1. Collects court filing output, pulls Clio tasks and upcoming deadlines, checks the calendar for conflicts, and delivers one structured briefing email covering everything that needs attention.

**Trigger:** "run Agent 2" or "run morning briefing"

### Agent 3: Email Response and Scheduling
Runs at 1:30pm and 5:30pm. Classifies every non-court email by sender type. Clients get a reply offering real available calendar slots. Opposing counsel gets a professional holding response. Unknown senders get flagged for review. Nothing goes unanswered.

**Trigger:** "run Agent 3" or "run email agent"

### Run all agents
Runs all three in sequence with a combined summary at the end.

**Trigger:** "run all agents" or "morning run"

## Audio Extractor app

The `audio-extractor/` folder contains a standalone web app that extracts the
audio from any video — upload a file or paste a URL (YouTube, direct links,
etc.) and get back an MP3 or M4A. See `audio-extractor/README.md` for setup
and usage.

## Required connections

- Gmail (Google MCP)
- Google Calendar (Google MCP)
- Clio API (Bearer token — see skill files for current token)

## Schedule

| Time | Agents |
|---|---|
| 7:30am daily | Agent 1 + Agent 2 |
| 1:30pm daily | Agent 3 |
| 5:30pm daily | Agent 3 |

## Clio token

Current token expires July 27, 2026. To refresh: go to app.clio.com, authorize Claude CoWork June (App ID 33113), exchange the code for a new token, and update the token value in each skill file.

## Built

June 27, 2026
