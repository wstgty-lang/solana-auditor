const line = (source, index) => source.slice(0, index).split('\n').length;

function candidates(source, file) {
  const found = [];
  const match = (pattern, rule) => {
    for (const re of pattern instanceof Array ? pattern : [pattern]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(source)) !== null) {
        found.push({ ...rule, file, line: line(source, m.index), snippet: m[0].slice(0, 240) });
      }
    }
  };

  match(/Accounts<'?([_a-zA-Z][_a-zA-Z0-9]*)?>/g, { id: 'SA001', title: 'Unchecked account collection', severity: 'medium', rationale: 'Account collection types require explicit constraints and ownership checks.' });
  match(/unwrap\s*\(\)|expect\s*\(/g, { id: 'SA002', title: 'Unchecked panic path', severity: 'medium', rationale: 'unwrap/expect can abort instruction processing on malformed state.' });
  match(/invoke(_signed)?\s*\(/g, { id: 'SA003', title: 'CPI invoked without visible guard', severity: 'high', rationale: 'Cross-program invocations need program-ID and signer validation.' });
  match(/set_close_authority|close\s*=/g, { id: 'SA004', title: 'Account close authority', severity: 'high', rationale: 'Closing accounts can destroy state or redirect lamports.' });
  match(/SystemInstruction::transfer|transfer_checked?|invoke_signed/g, { id: 'SA005', title: 'Lamport or token transfer', severity: 'high', rationale: 'Transfer logic should validate signer, mint, destination, and balances.' });
  match(/remaining_accounts/g, { id: 'SA006', title: 'Remaining accounts used', severity: 'high', rationale: 'Remaining accounts are untyped and require strict boundary validation.' });
  match(/Pubkey::default\(\)|try_find_program_address|find_program_address/g, { id: 'SA007', title: 'PDA derivation or default key', severity: 'medium', rationale: 'PDAs and default pubkeys require canonical seeds and bump validation.' });
  match(/bump_seed|bump\s*=/g, { id: 'SA008', title: 'Bump seed handling', severity: 'medium', rationale: 'PDA bumps should be canonical and stored safely.' });
  match(/(?:u64|u128|usize)\s*[+\-*]\s*|checked_add|checked_sub|checked_mul|\b[a-zA-Z_]\w*\s*[+\-*\/]\s*[a-zA-Z_]\w*/g, { id: 'SA009', title: 'Arithmetic operation', severity: 'medium', rationale: 'Arithmetic can overflow or lose precision.' });
  match(/#[^\n]*account[^\n]*\n/g, { id: 'SA010', title: 'Anchor account declaration', severity: 'low', rationale: 'Anchor account constraints merit manual owner and signer review.' });
  match(/owner\s*:\s*[^,}\n]+|constraint\s*=\s*[^,}\n]+/g, { id: 'SA011', title: 'Weak or missing account constraint', severity: 'medium', rationale: 'Account constraints should enforce identity, ownership, and state invariants.' });
  match(/solana_program::instruction|Instruction\s*\{|AccountMeta/g, { id: 'SA012', title: 'Raw instruction construction', severity: 'medium', rationale: 'Raw instructions can omit required meta flags or validation.' });
  match(/ProgramError::Custom|return Err|Result<[^>]+>/g, { id: 'SA013', title: 'Custom error or fallible path', severity: 'low', rationale: 'Review custom errors and ensure state changes are transactional.' });
  match(/init_if_needed|realloc\s*=|payer\s*=|rent_exempt/g, { id: 'SA014', title: 'Account lifecycle or rent operation', severity: 'medium', rationale: 'Initialization, realloc, payer, and rent operations need invariants.' });
  match(/Clock::get\(\)|unix_timestamp|Slot/g, { id: 'SA015', title: 'Time or slot dependency', severity: 'medium', rationale: 'On-chain timing can affect liveness and ordering assumptions.' });
  match(/load_instruction_at_checked|verify|ed25519|secp256k1|sysvar/g, { id: 'SA016', title: 'Cryptographic or sysvar dependency', severity: 'high', rationale: 'Verify instruction ordering, account ownership, and replay protections.' });

  return found;
}

export const rules = Array.from(new Map([
  ['SA001','Unchecked account collection'],['SA002','Unchecked panic path'],['SA003','CPI invoked without visible guard'],
  ['SA004','Account close authority'],['SA005','Lamport or token transfer'],['SA006','Remaining accounts used'],
  ['SA007','PDA derivation or default key'],['SA008','Bump seed handling'],['SA009','Arithmetic operation'],
  ['SA010','Anchor account declaration'],['SA011','Weak or missing account constraint'],['SA012','Raw instruction construction'],
  ['SA013','Custom error or fallible path'],['SA014','Account lifecycle or rent operation'],['SA015','Time or slot dependency'],
  ['SA016','Cryptographic or sysvar dependency'],
].map(([id,title]) => [id,{ id,title}]))).map(([,rule]) => rule);

export function analyzeRustFile(file, source) {
  return candidates(source, file);
}
