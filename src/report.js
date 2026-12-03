import fs from 'node:fs/promises';
import path from 'node:path';

function safeName(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'finding';
}

export async function generateReport({ repo, ref, filesRead, candidates }) {
  await fs.mkdir('reports', { recursive: true });
  const counts = candidates.reduce((map, finding) => {
    map[finding.severity] = (map[finding.severity] || 0) + 1;
    return map;
  }, {});

  const summary = [
    '# Solana Auditor Report',
    '',
    `- Repository: \`${repo}\``,
    `- Ref: \`${ref}\``,
    `- Rust files analyzed: ${filesRead}`,
    `- Findings: ${candidates.length}`,
    '',
    '## Severity summary',
    '',
    ...['critical','high','medium','low','info'].map(severity => `- ${severity}: ${counts[severity] || 0}`),
    '',
    '## Findings',
    '',
    ...candidates.map((finding, index) => `${index + 1}. **${finding.id} — ${finding.title}** — ${finding.severity} — \`${finding.file}:${finding.line}\``),
    '',
  ].join('\n');
  await fs.writeFile(path.join('reports', 'SUMMARY.md'), summary, 'utf8');

  for (let index = 0; index < candidates.length; index++) {
    const finding = candidates[index];
    const llm = finding.llm ? `\n## LLM assessment\n\n- Severity: ${finding.llm.severity}\n- Confidence: ${finding.llm.confidence}%\n- Assessment: ${finding.llm.assessment}` : '';
    const report = `# ${finding.id}: ${finding.title}\n\n- Severity: ${finding.severity}\n- Repository: \`${repo}\`\n- File: \`${finding.file}\`\n- Line: ${finding.line}\n\n## Rationale\n\n${finding.rationale}\n\n## Evidence\n\n\`\`\`rust\n${finding.snippet.replace(/\n/g, '\n')}\n\`\`\`${llm}\n`;
    await fs.writeFile(path.join('reports', `${String(index + 1).padStart(3, '0')}-${safeName(finding.id + '-' + finding.title)}.md`), report, 'utf8');
  }
}
