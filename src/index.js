#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { createLogger } from './lib/logger.js';
import { createGithubClient } from './lib/github.js';
import { createLlmClient } from './lib/llm.js';
import { analyzeRustFile } from './rules/index.js';
import { generateReport } from './report.js';

function parseArgs(argv) {
  const args = { noLlm: argv.includes('--no-llm'), verbose: argv.includes('--verbose'), repo: null, ref: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--repo') args.repo = argv[++i];
    if (argv[i] === '--ref') args.ref = argv[++i];
  }
  return args;
}

async function readAllowlist() {
  return JSON.parse(await fs.readFile('programs.json', 'utf8'));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const logger = createLogger(args.verbose ? 'debug' : 'info');
  const allowlist = await readAllowlist();

  if (!args.repo) {
    console.error('Usage: npm run audit -- --repo owner/repository [--ref main] [--no-llm]');
    process.exitCode = 2;
    return;
  }
  const authorized = allowlist.find(entry => entry.authorized && entry.repo.toLowerCase() === args.repo.toLowerCase());
  if (!authorized) throw new Error(`Repository is not in programs.json: ${args.repo}`);

  const github = createGithubClient(config.githubToken, config.limits.timeoutMs);
  const tree = await github.getRepository(args.repo, args.ref || authorized.ref || 'HEAD');
  const candidates = [];
  let filesRead = 0;
  let bytesRead = 0;

  for (const item of tree.tree || []) {
    if (item.type !== 'blob') continue;
    if (!config.rustExtensions.some(ext => item.path.endsWith(ext))) continue;
    if (config.exclusions.some(excluded => item.path.startsWith(excluded) || item.path.includes(`/${excluded}`))) continue;
    if (item.size > config.limits.maxFileBytes) continue;
    if (filesRead >= config.limits.maxFiles || bytesRead + item.size > config.limits.maxTotalBytes) break;

    const source = await github.getBlob(args.repo, item.sha);
    bytesRead += Buffer.byteLength(source);
    filesRead++;
    candidates.push(...analyzeRustFile(item.path, source));
  }

  const llm = args.noLlm ? null : createLlmClient(config.groqApiKey
    ? {
        provider: 'groq',
        apiKey: config.groqApiKey,
        model: config.groqModel,
        timeoutMs: config.limits.timeoutMs,
        cacheDir: config.cache.dir,
        ttlMs: config.cache.ttlMs,
      }
    : config.anthropicApiKey
      ? {
          provider: 'anthropic',
          apiKey: config.anthropicApiKey,
          model: config.anthropicModel,
          timeoutMs: config.limits.timeoutMs,
          cacheDir: config.cache.dir,
          ttlMs: config.cache.ttlMs,
        }
      : null);

  const findings = [];
  for (const candidate of candidates.slice(0, config.limits.maxFindings)) {
    let llmResult = null;
    if (llm && findings.length < config.limits.maxLlmFindings) {
      try { llmResult = await llm.review(candidate); } catch (error) { logger.debug(error.message); }
    }
    findings.push({ ...candidate, llm: llmResult });
  }

  await generateReport({ repo: args.repo, ref: args.ref || authorized.ref || 'HEAD', filesRead, candidates: findings });
  logger.info(`Analyzed ${filesRead} Rust files; generated ${findings.length} findings for ${args.repo}.`);
}

try { await main(); } catch (error) {
  console.error(`[error] ${error.message}`);
  process.exitCode = 1;
}
