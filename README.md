# solana-auditor

Static, read-only heuristic auditor for Solana and Anchor Rust programs. It is intended only for repositories explicitly listed as authorized in `programs.json`.

## Requirements

- Node.js 20 or newer
- A public GitHub repository
- Optional: Groq API key (free tier) or Anthropic API key for LLM-assisted review

## Setup

```sh
npm install
cp .env.example .env
```

Set `GITHUB_TOKEN` and/or `GROQ_API_KEY` in `.env`. Public repositories may be audited without a GitHub token, subject to GitHub rate limits.

Create a free Groq API key at <https://console.groq.com/keys>, then add it to `.env`:

```dotenv
GROQ_API_KEY=gsk_tu_clave_aqui
GROQ_MODEL=llama-3.3-70b-versatile
```

Groq is used automatically when `GROQ_API_KEY` is configured. `ANTHROPIC_API_KEY` remains supported as a fallback if Groq is not configured.

Add an authorized public bug-bounty repository to `programs.json`:

```json
[{ "name": "project", "repo": "owner/repository", "ref": "main", "authorized": true }]
```

## Usage

```sh
npm run audit -- --repo owner/repository --ref main
npm run audit -- --repo owner/repository --no-llm
npm test
```

Use `--no-llm` for offline heuristic-only analysis. Reports are written to `reports/SUMMARY.md` and one Markdown file per finding.

## Safety rules

- Audits only public repositories explicitly authorized in `programs.json`.
- Uses GitHub read APIs and never executes audited programs.
- Never modifies source repositories or deployed programs.
- Limits file count, file size, total size, findings, and network timeouts.
- Excludes dependency, test, target, build, and fixture directories.
- Secrets are loaded from `.env`, ignored by Git, and are never written to reports.
- LLM cache may retain sanitized candidate metadata locally in `cache/`; API keys are not stored there.

The tool reports heuristic candidates, not confirmed vulnerabilities. Human review is required.
