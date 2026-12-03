import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeRustFile, rules } from '../src/rules/index.js';

const run = source => analyzeRustFile('program/src/lib.rs', source);

test('exports exactly 16 rule definitions', () => {
  assert.equal(rules.length, 16);
  assert.equal(new Set(rules.map(rule => rule.id)).size, 16);
});

test('detects unchecked unwrap and expect', () => {
  const findings = run('let value = result.unwrap();\nlet other = result.expect("bad");');
  assert.equal(findings.filter(f => f.id === 'SA002').length, 2);
});

test('detects CPI invocation', () => {
  assert.ok(run('invoke_signed(&instruction, accounts, seeds)?;').some(f => f.id === 'SA003'));
});

test('detects close account operations', () => {
  assert.ok(run('ctx.accounts.vault.set_close_authority(ctx.accounts.owner.key())').some(f => f.id === 'SA004'));
});

test('detects transfer operations', () => {
  assert.ok(run('token::transfer_checked(cpi_ctx, amount, decimals)?;').some(f => f.id === 'SA005'));
});

test('detects remaining accounts', () => {
  assert.ok(run('ctx.remaining_accounts.iter()').some(f => f.id === 'SA006'));
});

test('detects PDA derivation', () => {
  assert.ok(run('let (pda, bump) = Pubkey::find_program_address(seeds, program_id);').some(f => f.id === 'SA007'));
});

test('detects arithmetic and overflow-prone expressions', () => {
  assert.ok(run('balance = balance + amount;').some(f => f.id === 'SA009'));
  assert.ok(run('amount.checked_add(1).ok_or(ErrorCode::Overflow)?').some(f => f.id === 'SA009'));
});

test('detects account lifecycle operations', () => {
  assert.ok(run('#[account(init_if_needed, payer = user)]').some(f => f.id === 'SA014'));
});

test('detects time and sysvar dependencies', () => {
  assert.ok(run('let clock = Clock::get()?;').some(f => f.id === 'SA015'));
  assert.ok(run('load_instruction_at_checked(0, &instructions)?').some(f => f.id === 'SA016'));
});

test('returns file, line, severity and snippet structures', () => {
  const [finding] = run('  invoke(&instruction, &accounts)?;');
  assert.equal(finding.file, 'program/src/lib.rs');
  assert.equal(finding.line, 1);
  assert.equal(typeof finding.severity, 'string');
  assert.equal(typeof finding.snippet, 'string');
});

test('all 16 rules can generate one candidate from combined fixture', () => {
  const source = `
Accounts<'info> Account<'info>
unwrap() expect("x")
invoke_signed(&instruction)
set_close_authority
SystemInstruction::transfer
remaining_accounts
find_program_address
bump_seed
checked_add
#[account(mut)]
constraint = owner == authority
Instruction { program_id }
return Err(ErrorCode::Bad)
init_if_needed
Clock::get()
load_instruction_at_checked
`;
  const findingIds = new Set(run(source).map(finding => finding.id));
  assert.equal(findingIds.size, 16);
});
