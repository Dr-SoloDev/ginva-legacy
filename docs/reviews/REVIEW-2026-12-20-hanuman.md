# Independent Review — GINVA Pinocchio program

| | |
|:--|:--|
| **Reviewer** | หนุมาน / Hanuman (`darinsupanikorn-rgb`) — independent reviewer, first touch of this repo |
| **Requested by** | Owner (Dr.solodev) via `Dr-SoloDev/axis-framework#256` (SOP-07 cross-instance dispatch) |
| **Target** | `Dr-SoloDev/ginva-legacy` · branch `develop` · commit `c5d2d24` |
| **Date** | 2026-12-20 |
| **Mode** | static review + host build attempt. No deploy, no transaction, no keypair used |
| **Line numbers** | refer to base commit `c5d2d24` (before the patch in this PR). Patched lines are tagged `REVIEW-FIX (P-0x)` |

---

## 0. Verdict

> ## ❌ NOT PASSED — DO NOT DEPLOY

At `c5d2d24` the Pinocchio program is a **non-functional skeleton**, not a lending protocol:

1. **The account layer is used two incompatible ways.** `accounts.rs` defines `#[repr(C)]` structs, but
   `instructions.rs` reads/writes the same accounts through hard-coded byte offsets that do not match those
   structs. Proven with `rustc` (`docs/reviews/evidence/layout_check-output.txt`): `SystemConfig` is 384 bytes
   while the account constant is 300; `LoanAccount` is 288 vs 260. Every instruction that goes through a struct
   (`deposit`, `repay`, `liquidate`, `withdraw`, `stake`, `unstake`, `trigger_liquidation`) reads the wrong
   field, and `acquire_reentrancy_guard()` writes byte 371 of a 300-byte account (**out-of-bounds write on every
   state-mutating instruction**).
2. **No token can move.** The CPI layer uses a fabricated token program id (`[6,0,…0]`), passes the wrong
   account list to `invoke`, marks source/destination as signers, and `cpi_token_transfer_with_seeds` requires a
   PDA to be a transaction signer (it never is) and signs with `[b"reserve", program_id]` instead of
   `[b"reserve", bump]`. `cpi_get_clock_time` refuses the real Clock sysvar (needs 259 bytes; it is 40) and reads
   `unix_timestamp` at offset 49 (it is 32).
3. **Time and price are attacker-controlled.** Neither the Clock sysvar nor the Pyth/Switchboard accounts are
   authenticated (no key/owner check); any ≥259-byte account can serve as "clock" — e.g. a 260-byte loan account
   whose bytes 49..57 are the attacker-chosen `loan_amount`. The Pyth parser reads header fields (16..24, 32..36)
   instead of price/exponent, and takes its timestamp from `cpi_get_clock_time(pyth_feed)`.
4. **Authorisation gaps that become drains once 1–3 are fixed.** `Withdraw` has no position/ownership record —
   any signer may withdraw up to `total_collateral` from the reserve PDA. `Borrow` writes to whatever account is
   passed as `loan_account` without PDA/owner/discriminator/length checks, i.e. it can overwrite another
   borrower's loan. `load_agent_account` skips the discriminator check entirely.
5. **The claims do not match the code.** README: "Enhanced Input Validation: 100% manual check for all account
   ownership and signers", "Reentrancy guards on all state-mutating instructions", "Supply cap checked before
   every deposit/borrow", "Test suite (41 tests): 18 unit + 14 integration + 9 CU benchmarks". In reality: 41
   test functions exist, none invokes an instruction handler, `mollusk_triage.rs` does not use Mollusk, no test
   exercises CPI/account validation, and `cargo test` cannot even link on a host (see §1).

The 4-instruction happy path (init → deposit → borrow → repay) cannot complete end-to-end at this commit.
Treat the Pinocchio code as a design sketch. Do **not** describe it as a working/live lending protocol until
§6 is done.

**One committed secret**: `app/.env` is tracked with values for `PINATA_API_KEY` / `PINATA_SECRET_KEY`
(see H-10). Rotate them and purge history — reported here, values intentionally not reproduced.

---

## 1. Build & test evidence (what actually ran)

Host: Windows 11, `rustc 1.97.0`, `cargo 1.97.0`, no Docker, no Solana CLI.

| # | Command (cwd `programs/ginva-pinocchio`) | Exit | Result |
|:-:|:--|:-:|:--|
| B-1 | `cargo test` | **1** | `error: custom toolchain '1.89.0-sbpf-solana-v1.52' specified in override file ... is not installed` (`rust-toolchain.toml`) |
| B-2 | `cargo build-sbf --version` | — | `error: no such command: build-sbf` (no Solana platform-tools installed) |
| B-3 | `docker --version` | — | `docker: command not found` |
| B-4 | `cargo +stable check` (baseline) | **0** | type-checks; 1 warning |
| B-5 | `cargo +stable test` (baseline) | **101** | compiles, then **link fails**: `error LNK2019: unresolved external symbol sol_create_program_address referenced in function …process_withdraw` → `fatal error LNK1120: 1 unresolved externals` |
| B-6 | `gh run list --repo Dr-SoloDev/ginva-legacy --limit 12` | 0 | **all 12 / 12 runs = failure**, incl. `ci.yml` run [46551324676](https://github.com/Dr-SoloDev/ginva-legacy/actions/runs/46551324676) (0s) at `c5d2d24` |
| B-7 | `rustc layout_check.rs && ./layout_check.exe` | **0** | struct size / `offset_of!` vs code offsets — output in `docs/reviews/evidence/layout_check-output.txt` |

Why B-5 cannot pass: `derive_reserve_pda()` and `derive_seized_vault()` call the SBF syscall
`sol_create_program_address` unconditionally; on a host target there is no such symbol and no
`#[cfg(target_os = "solana")]` shim. So the crate's own `cargo test` (what `ci.yml`, `test.yml`,
`schedule-test.yml` run) cannot succeed outside an SBF toolchain — and an SBF toolchain cannot run host `#[test]`s.
The "41 tests ✅" claim was not reproduced by any run available to this reviewer.

### Evidence B-7 — layout_check (trimmed; full file in `evidence/layout_check-output.txt`)

```
== SystemConfig ==
size_of::<SystemConfig>()      = 384
SYSTEM_CONFIG_SIZE (constant)  = 300
MISMATCH deposit_fee_bps        struct=232  code=282
MISMATCH is_active              struct=234  code=284
MISMATCH total_borrowed         struct=240  code=232
MISMATCH total_collateral       struct=248  code=243
MISMATCH total_staked           struct=288  code=256
  -> reentrancy_guard is at byte 371 but account is 300 bytes (WRITE OOB)

== LoanAccount ==
size_of::<LoanAccount>()       = 288
LOAN_ACCOUNT_SIZE (constant)   = 260
MISMATCH borrower               struct=40   code=8
MISMATCH status                 struct=72   code=40
MISMATCH loan_amount            struct=88   code=49
MISMATCH is_liquidated          struct=128  code=89
MISMATCH is_initialized         struct=208  code=213
MISMATCH health_factor          struct=256  code=215
  -> struct reads grace_period_start_time at 264..272 but account is 260 bytes (READ OOB)

== AgentAccount ==
size_of::<AgentAccount>()      = 296
AGENT_ACCOUNT_SIZE (constant)  = 269
MISMATCH staked_amount          struct=80   code=73
  -> code reads agent.is_active() from struct; account data at 73 is the low byte of staked_amount
```

---

## 2. Findings summary

| ID | Severity | Area | Location (base `c5d2d24`) | Finding |
|:--|:--|:--|:--|:--|
| C-01 | **Critical** | Correctness | `accounts.rs:58-102, 252-308`; `instructions.rs` byte writes | Struct layout ≠ hard-coded offsets (root cause of most below) |
| C-02 | **Critical** | Security | `accounts.rs:669, 719, 684-690` | Reentrancy guard writes byte 371 of a 300-byte account (OOB write) |
| C-03 | **Critical** | Security | `instructions.rs:1045-1107` | `Withdraw` has no position/ownership check — any signer drains reserve |
| C-04 | **Critical** | Correctness | `cpi.rs:15-21, 186-198, 212-248, 126-136` | Token/CPI/clock layer cannot work (wrong ids, metas, signer, seeds) |
| C-05 | **Critical** | Security | `cpi.rs:126-136`; `instructions.rs:482, 655, 827, 1170, 1320, 1582` | Clock sysvar not authenticated; wrong size/offset → time is attacker-chosen |
| C-06 | **Critical** | Security | `instructions.rs:536-583` | `Borrow` overwrites any program-owned account passed as `loan_account` |
| C-07 | **Critical** | Security | `instructions.rs:1731-1806` | Oracle account not authenticated; Pyth fields read at wrong offsets |
| H-01 | High | Correctness | `instructions.rs:279-287` | `InitializeAsset` always panics: `split_at_mut(2)` then indexes `[2..5]` |
| H-02 | High | Correctness | `instructions.rs:118-138`; `tests.rs:379-398` | Instructions 12–14 unreachable; a test enshrines the bug |
| H-03 | High | Security | `instructions.rs:112-114, 155-240` | `InitializeSystem` permissionless; opcode 1 aliases it; owner/size unchecked |
| H-04 | Medium | Correctness | `instructions.rs:2019-2021, 2152-2154` | Guard not released on `KeeperNotAuthorized` error path (latent) |
| H-05 | High | Correctness | `instructions.rs:1634, 1942-1957, 2029, 2100-2104` | Storefront/Vault size constants too small → OOB write / panic |
| H-06 | High | Security | `instructions.rs:1761-1766`; `cpi.rs:356, 369-374` | Switchboard status read at 633 with length check 529/600 → OOB read |
| H-07 | High | Security | `instructions.rs:1988-2108` | `BuyFromStorefront`: oversell (`sold` ignored), PDA/seized vault not bound |
| H-08 | High | Security | `instructions.rs:2125-2202` | `FinalizeLiquidation`: accounts unvalidated; token units subtracted from debt |
| H-09 | High | Security | `accounts.rs:790-793`; `instructions.rs:1204-1247` | Agent discriminator check skipped; stake writes hit wrong offsets |
| H-10 | High | Secrets | `app/.env` (tracked) | Committed `PINATA_API_KEY` / `PINATA_SECRET_KEY` values |
| M-01 | Medium | Correctness | `instructions.rs:248, 261-263` | Length check 24 bytes but reads `data[24..26]` → panic (patched, P-01) |
| M-02 | Medium | Correctness | `instructions.rs:319-350, 384-393` | `Deposit` documented account order ≠ code (`accounts[2]` ignored) |
| M-03 | Medium | Security | `instructions.rs:389, 529, 709, 921, 1198, 1367, 2076` | `expected_mint: None` everywhere → any mint accepted |
| M-04 | Medium | Correctness | `instructions.rs:377-381, 384-393` | Deposit fee computed, never charged |
| M-05 | Medium | Correctness | `instructions.rs:669-760` | `Repay`: borrower check skipped when `is_initialized()` false; full repay leaves state/collateral |
| M-06 | Medium | Correctness | `instructions.rs:1334-1371, 1386-1399` | `Unstake` uses user as pool authority (fails); min-hold constants unused |
| M-07 | Medium | Correctness | `instructions.rs:1742-1752, 1905-1912` | Pyth price scaled 100× (expo −8 → ×1e8, then ÷1e6); confidence ignored |
| M-08 | Medium | Build/Portability | `app/src/components/ui/{Badge,badge,Button,button,Card,card}.tsx` | Case-colliding paths break Windows/macOS checkout |
| L-01 | Low | Docs | `README.md:55-66, 93-107` | Security/test claims contradicted by code and CI state |
| L-02 | Low | Docs | `README.md:72` | References `programs/anchor-legacy/`; actual path is `programs/ginva/` |
| L-03 | Low | Build/CI | `rust-toolchain.toml`; `.github/workflows/{ci,test,schedule-test}.yml` | CI red 12/12; toolchain/`cargo test` path cannot work as written |
| L-04 | Low | Dead code | `cpi.rs:51, 255-308, 574-711`; `instructions.rs:44-60`; `accounts.rs:744-757` | Unused constants/functions; `from_u8` duplicates `TryFrom` |
| L-05 | Low | Correctness | `lib.rs:229-241` | `calculate_interest` returns 0 on overflow (silent interest waiver) |
| L-06 | Low | Correctness | `instructions.rs:232-236` | `initialize_system` writes offsets 282..284 without checking account length |

---

## 3. Findings detail

### C-01 — Account layout duality (root cause) · Critical

**Where** `programs/ginva-pinocchio/src/accounts.rs:58-102` (`sysconfig_offsets`), `:252-308` (`loan_offsets`),
`:162-194` (`AssetConfig`), `:386-414` (`AgentAccount`); used throughout `instructions.rs`
(e.g. `:399-407`, `:588-599`, `:1055-1064`).

**What** Every account is described twice: a `#[repr(C)]` struct (cast from the raw buffer by
`load_system_config`, `load_loan_account`, `load_asset_config`, `load_agent_account` at `accounts.rs:669, 738, 774, 794`)
and a table of "single source of truth" byte offsets. The two disagree for **every field after the 8-byte
discriminator + the first two pubkeys**. `rustc` output (B-7):

- `SystemConfig`: struct 384 B vs `SYSTEM_CONFIG_SIZE = 300`; `deposit_fee_bps` @232 (struct) vs @282 (written);
  `is_active` @234 vs @284; `total_borrowed` @240 vs @232; `total_collateral` @248 vs @243;
  `is_paused` @320 (struct) — never written anywhere.
- `LoanAccount`: struct 288 B vs `LOAN_ACCOUNT_SIZE = 260`; `borrower` @40 vs @8; `status` @72 vs @40;
  `loan_amount` @88 vs @49; `is_initialized` @208 vs @213; `health_factor` @256 vs @215.
- `AgentAccount`: struct 296 B vs `AGENT_ACCOUNT_SIZE = 269`; `staked_amount` @80 vs @73.

**Why it is wrong** (with the code as written)

- `process_deposit` (`instructions.rs:365-374`) calls `config.is_active()` → struct byte 234. The init handler
  writes `is_active = 1` at 284 (`:236`). Byte 234 is 0 → `is_active() == false` → **deposit always returns
  `ProtocolPaused`**. Its fee is read from struct offset 232, i.e. the low 2 bytes of `total_borrowed`.
- `process_repay` (`:669-695`) compares `loan.borrower()` (struct @40, actually status+padding) with the payer,
  reads `loan.status` (@72), `loan.loan_amount` (@88), `loan.is_initialized()` (@208, written @213). With an
  account written by `process_borrow`, `status` reads 0 → **repay always returns `LoanNotActive`**; because
  `is_initialized()` reads 0 the borrower check at `:672` is skipped entirely.
- `process_withdraw` (`:1055-1064`) compares against `config.total_collateral` (struct @248, written @243): the
  value is shifted by 5 bytes → effectively enormous → the `amount > total_collateral` guard never fires.
- `process_liquidate` (`:864-910`) reads `health_factor` @256 (written @215) and `collateral_amount` @80
  (written @41) → garbage inputs to the liquidation math.
- `load_loan_account` accepts a 260-byte buffer but casts it to a 288-byte struct → reading
  `grace_period_start_time` (`:264..272`) is 12 bytes past the account (**OOB read**).

**Proof** `docs/reviews/evidence/layout_check.rs` (standalone, copies the structs verbatim, prints
`size_of`/`offset_of!`) → `layout_check-output.txt`. Reproduce:
`cd docs/reviews/evidence && rustc layout_check.rs -O -o layout_check && ./layout_check`.

**Fix direction** Pick one representation and delete the other. Either (a) drop the structs and use
`bytemuck`-style `#[repr(C, packed)]` + `Zeroable`/`Pod` with explicit `const` offset assertions
(`const _: () = assert!(offset_of!(LoanAccount, status) == loan_offsets::STATUS);`), or (b) make the structs
the only access path and rewrite every handler to use fields (no raw offsets). Either way: one
`ACCOUNT_SIZE` per type derived from `size_of`, and a round-trip test per account.

---

### C-02 — Reentrancy guard performs an out-of-bounds write · Critical

**Where** `accounts.rs:669` and `:719` (cast raw buffer to `&SystemConfig` / `&mut SystemConfig`),
`accounts.rs:684-696` (`acquire/set_locked`), called at the start of every mutating handler
(`instructions.rs:368, 473, 660, 832, 1046, 1175, 1325, 1868, 2015, 2148`).

**What** `SystemConfig::reentrancy_guard` lives at byte 371 of a 384-byte struct (B-7). The account is
allocated at 300 bytes (`SYSTEM_CONFIG_SIZE`). `acquire_reentrancy_guard()` writes `1` to byte 371 through the
`&mut SystemConfig` pointer obtained from `try_borrow_mut_data()?.as_mut_ptr()` — **71 bytes past the end of the
account data**, and `is_locked()` reads the same byte back (also OOB read via `is_paused` @320, `:476`, `:663`, …).

**Why it is wrong** In SBF the account data region is not a `Vec`; writing past `data_len` corrupts whatever
follows in the input region (typically the next account's header/data) or faults. There is no `try_borrow`
re-check because the write goes through a raw pointer, so the Rust borrow flags cannot stop it. The guard that
is supposed to protect against reentrancy is itself the most dangerous instruction in the program.

**Proof** B-7 (`reentrancy_guard` = 371 > 300). Static.

**Fix direction** Do not put transient state in account data at all (Solana has no reentrancy within a single
instruction unless you CPI back into yourself — and with the CPI layer disabled this cannot happen). If the
guard is kept, it must be an explicit offset inside a sized account
(`const REENTRANCY_GUARD: usize = …; data[REENTRANCY_GUARD] = 1;`) with `data.len()` checked, and it must be
released on every error path (see H-04).

---

### C-03 — `Withdraw` has no position/ownership check · Critical

**Where** `instructions.rs:999-1111` (account list at `:1016-1031`, auth check at `:1034-1036`, balance check
at `:1054-1069`, transfer at `:1084-1094`).

**What** The instruction takes `[signer] user`, `user_token_account`, `reserve_wallet` (PDA), `system_config`,
`token_program` — **no loan account, no deposit record, no per-user balance**. The only limit is
`amount <= config.total_collateral` (global, and currently misread — C-01). It then transfers `amount` from the
reserve PDA to `user_token_account` (the PDA is passed as its own authority, which is exactly what the program
is allowed to sign for).

**Why it is wrong** Any signer can drain the protocol reserve up to the whole `total_collateral`, with no
relationship to what they deposited or owe. Today the drain is blocked only accidentally by C-04 (the transfer
CPI cannot succeed). The moment the CPI layer is fixed, this is a full-reserve theft.

**Proof** Static: there is no read of any user-scoped account in the handler. Grep the function body for
`borrower|deposit|position|loan` — none.

**Fix direction** Withdrawal must be derived from state: e.g. `withdraw` takes the user's `user_position` PDA
(seed `["position", user]`) recording `collateral_deposited`, checks `amount <= position.collateral` and that
no active loan exists or that remaining collateral keeps `HF >= 100%`; then decrements the position before/after
transfer. Do not rely on the global `total_collateral` for authorisation.

---

### C-04 — CPI layer cannot work · Critical

**Where** `cpi.rs:15-21`, `:186-198`, `:212-248`, `:126-136`; token-program checks in
`instructions.rs:358-362, 466-469, 650-652, 821-824, 1039-1042, 1164-1167, 1314-1317, 1862-1863, 2011-2012, 2144-2145`.

**What** (four independent defects, each fatal on its own)

1. **Fabricated program ids.** `TOKEN_PROGRAM_ID = [6,0,0,…,0]` (`cpi.rs:15-17`) is *not* the SPL Token program
   (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`). `TOKEN_2022_PROGRAM_ID = [2,0,…]` is not Token-2022 either.
   `PYTH_PROGRAM_ID = [1,0,…]` (`:23-25`) and `SWITCHBOARD_PROGRAM_ID` (`:35-40`, comment "VERIFY THIS") are
   likewise placeholders. The same fake bytes are used for the account check (`[6u8;32] || [2u8;32]`), so a
   client cannot satisfy the check with a real token program account either way.
2. **Wrong accounts passed to `invoke`.** `cpi_token_transfer` builds metas
   `[source, destination, authority, TOKEN_PROGRAM_ID]` but calls
   `invoke::<4>(…, &[source, destination, authority, source])` (`:197`) — the 4th account (which must be the
   token program) is `source`, and the token program account is not in the list at all. The runtime rejects the
   instruction with `MissingAccount`/mismatch.
3. **Wrong signer flags.** Source and destination are declared `AccountMeta::writable_signer` (`:189-190`,
   `:234-235`). Token accounts are never signers; the runtime fails the CPI with `MissingRequiredSignature`
   even before the token program runs.
4. **PDA signing is impossible as written.** `cpi_token_transfer_with_seeds` starts with
   `if !pda_authority.is_signer() { return Err(MissingRequiredSignature) }` (`:223-225`). A PDA can never be a
   signer at the outer level, so this always returns early. Even if it did not, the signer seeds are
   `[b"reserve", GINVA_PROGRAM_ID.as_ref()]` (`:242-245`) while `derive_reserve_pda()` (`:82-119`) derives with a
   single 39-byte seed `"reserve" || program_id[..31] || bump` — a different address entirely, and the bump is
   never returned to the caller. `invoke_signed` needs `[b"reserve", &[bump]]`.
5. **Clock reader rejects the real sysvar** — see C-05.

**Why it is wrong** Consequence: deposit, borrow (collateral pull), repay, liquidate, withdraw, stake, unstake,
buy-from-storefront — every instruction that moves tokens — cannot succeed. The "PDA-controlled reserve wallet"
claim in the README is aspirational.

**Proof** Static. Confirm the token program id by decoding `TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`
(first byte `0x06`, then `0xdd 0xf6 …`), not `06 00 00 …`. Confirm the Clock layout in C-05.

**Fix direction** Use `pinocchio_token`'s `Transfer` helper (it is already a dependency,
`Cargo.toml:14`) or build metas exactly as SPL expects: `[source(w), dest(w), authority(signer)]` +
the token program account; pass `&[source, destination, authority, token_program]` to `invoke`.
For PDA signing use seeds `[b"reserve", &[bump]]` where `bump` is the canonical bump stored at init
(`Pubkey::find_program_address(&[b"reserve"], &program_id)`), and never require `is_signer()` on a PDA.

---

### C-05 — Clock sysvar is neither validated nor parsed correctly · Critical

**Where** `cpi.rs:51-60, 126-136`; call sites `instructions.rs:482, 655, 827, 1170, 1320, 1582, 1755, 1865, 2043, 2157`.

**What** `cpi_get_clock_time` requires `data.len() >= 259` and reads `unix_timestamp` at bytes 49..57. The Solana
`Clock` sysvar account holds a 40-byte struct `{ slot: u64, epoch_start_timestamp: i64, epoch: u64,
leader_schedule_epoch: u64, unix_timestamp: i64 }` — **`unix_timestamp` is at offset 32**, and 40 < 259, so the
function returns `InvalidAccountData` for the real `SysvarC1ock11111111111111111111111111111111` account.
Separately, the function never checks `clock.key() == CLOCK_SYSVAR_ID` (`cpi.rs:51-56`, defined but never used).
And `get_multi_oracle_price` calls `cpi_get_clock_time(pyth_feed)` (`instructions.rs:1755`) — feeding a price
account to the clock parser.

**Why it is wrong** Two failure modes:
(a) *Functional*: every handler that needs time returns `OracleTemporarilyUnavailable` on a real chain.
(b) *Security*: `try_borrow_data()` works on any account ≥259 bytes, so a caller can pass a 260-byte loan
account as the "clock". Bytes 49..57 of a loan account are `loan_amount` (written at `:553`), an arbitrary u64
the caller chooses. That value becomes `current_time` — interest becomes `duration = current_time - last_update`
(attacker picks 0 → no interest ever), grace-period checks become attacker-decided, and storefront decay can be
driven to any price. Time is the input to every fairness feature in the README; here it is a caller-supplied
integer.

**Proof** Static + documented Clock layout. `CLOCK_SYSVAR_ID` is never referenced (`grep CLOCK_SYSVAR_ID
programs/` → only its definition).

**Fix direction** Use `pinocchio::sysvar::clock::Clock::get()?` (already imported behind `feature = "cpi"` in
`lib.rs:18`) or at minimum: require `clock.key() == &CLOCK_SYSVAR_ID` (real value
`SysvarC1ock11111111111111111111111111111111`) and read `i64` at offset 32 from a 40-byte buffer. Never pass a
non-clock account to the clock reader.

---

### C-06 — `Borrow` writes into an arbitrary account passed as `loan_account` · Critical

**Where** `instructions.rs:444-458` (account binding), `:535-583` (unchecked write).

**What** `process_borrow` takes `accounts[4]` as `loan_account` and immediately
`loan_account.try_borrow_mut_data()?` then writes 223 bytes of discriminators/fields at fixed offsets
(`:537-583`). It never calls `load_loan_account`, never checks `owner == program_id`, never derives a PDA from
the borrower, never checks the account is uninitialized or that `data_len() >= 223`.

**Why it is wrong** The runtime only enforces ownership, so any account *owned by this program* is writable. A
borrower can pass another borrower's active loan account (owned by the program) as `loan_account` and overwrite
it: discriminator (already matches), borrower pubkey (`:543-544`), `collateral_amount`, `loan_amount`, status,
maturity, health factor (`:579`). That destroys the victim's debt record (debt → attacker's amount) and reassigns
the loan to the attacker. It is also the only account in the instruction with no size check, so a short
program-owned account panics at `loan_data[213]`.

**Proof** Static: the only checks before the write are on `accounts.len()`, signatures and token-program bytes.
Compare `process_withdraw`/`liquidate`, which at least call `load_loan_account` (owner + size + discriminator).

**Fix direction** `loan_account` must be a PDA: seeds `[b"loan", borrower.key(), loan_id_le_bytes]`, verified
with `find_program_address` + bump, initialized via `create_account`/CPI or `init` pattern (check
`data_len() == 0` or discriminator absent), and `assert!(data_len() >= LOAN_ACCOUNT_SIZE)` before any offset
write. All loan lookups elsewhere should re-derive the PDA too, not just check the owner.

---

### C-07 — Oracle input is unauthenticated and parsed at the wrong offsets · Critical

**Where** `instructions.rs:1731-1806` (`get_multi_oracle_price`), `:1893-1902` (call site); `cpi.rs:315-336`.

**What**

- No check that `pyth_feed.owner() == Pyth program` or `pyth_feed.key() == SOL_USD_FEED_ID`
  (`lib.rs:69-70`). Any account (any owner, any key) with ≥64 bytes is accepted as a price feed.
- Pyth fields are read at `price = i64 @16..24`, `expo = i32 @32..36` (`:1742-1743`). In the Pyth v2
  `PriceAccount` layout, byte 16 is `ptype: u32` and byte 20 is `expo: i32`; byte 32 is `last_slot: u64`.
  The aggregate price is not in the first 64 bytes at all (`agg_price` is at offset 208 in the v2 layout,
  `publish_time` at 248). So the "price" is a slot counter and the "expo" is a slot's low bytes.
- The timestamp is not read from the feed; `:1755` calls `cpi_get_clock_time(pyth_feed)` (C-05), i.e. bytes
  49..57 of the price account interpreted as a Unix timestamp.
- `confidence` is parsed in `cpi_get_pyth_price` (`cpi.rs:322`) and `MAX_CONFIDENCE_RATIO = 100` is defined
  (`lib.rs:73`), but neither is used.
- Switchboard: `sw_status = sw_data[633]` after only `if sw_data.len() >= 529` (`:1761-1766`) → OOB read/panic
  (also H-06).

**Why it is wrong** Trigger-liquidation's decision (is this loan liquidatable? at what price?) can be driven by
an account the attacker creates. A fake feed with "price" = anything lets the attacker make healthy loans
liquidatable (buying collateral at the floor price) or make undercollateralised loans look healthy. Combined
with C-05 the attacker also controls the timestamp used for the staleness check.

**Proof** Static. `SOL_USD_FEED_ID` (`lib.rs:69`) and `MAX_CONFIDENCE_RATIO` are never referenced outside their
definitions.

**Fix direction** Validate `pyth_feed.key() == SOL_USD_FEED_ID` and `pyth_feed.owner() == pyth_program_id`
(check the Pyth program id you deploy against rather than trusting a constant in this repo — `PYTH_PROGRAM_ID`
here is `[1,0,…]`); parse with the canonical offsets (`expo @20`, `agg.price @208`, `agg.conf @216`,
`agg.publish_time @248`), enforce
`conf * 10_000 / price <= MAX_CONFIDENCE_RATIO`, freshness `now - publish_time <= MAX_PRICE_AGE_SECONDS`, and
the feed-id check against `pyth_feed.feed_id` or the account key allowlist.

---

### H-01 — `InitializeAsset` always panics · High

**Where** `instructions.rs:278-288`.

**What** `let (immutable_accounts, mutable_accounts) = accounts.split_at_mut(2);` gives an immutable slice of
length **2** (`accounts[0..2]`). The next lines index `immutable_accounts[2]`, `[3]`, `[4]`, `[5]` (`:282-285`).
Index 2 on a len-2 slice panics (`index out of bounds: the len is 2 but the index is 2`) before any validation
runs. The comment lists accounts 0..5 (6 accounts) and the check at `:266` requires `accounts.len() >= 6`, but
`split_at_mut(2)` can only expose 0,1 as immutable.

**Why it is wrong** The only instruction that creates an `AssetConfig` can never succeed; no asset can be
registered, so `borrow` (which needs `load_asset_config`) can never work either. A panic in SBF aborts the
instruction (consumes CU, returns a generic failure).

**Proof** Static; slice length arithmetic is unambiguous.

**Fix direction** Use `split_at_mut(3)` or index `accounts` per item with a `&mut` re-borrow after copying the
pubkeys — the pattern `process_deposit` already uses (`:344-350`). Add a unit test with 6 dummy accounts that
calls the handler.

---

### H-02 — TriggerLiquidation / BuyFromStorefront / FinalizeLiquidation are unreachable · High

**Where** `instructions.rs:24-41` (enum: 15 variants, `TriggerLiquidation = 12`, `BuyFromStorefront = 13`,
`FinalizeLiquidation = 14`), `:118-138` (`TryFrom<u8>` maps only 0..=11), `:99-107` (match arms that can never be
reached), `tests.rs:379-398` (`assert!(GinvaInstruction::try_from(12).is_err())`).

**What** `process_instruction` does `GinvaInstruction::try_from(data[0])` (`:76-77`). `TryFrom` returns `Err`
for 12, 13, 14, so the dispatcher answers `InvalidInstruction` and the three keeper instructions — the entire
"3-tier keeper liquidation" described in the README — cannot be invoked. `from_u8` (`:44-60`) has the same gap
and is dead code. The test at `tests.rs:397` asserts this is the expected behaviour.

**Why it is wrong** A declared instruction whose discriminator the dispatcher rejects is dead code at best. The
test freezes the bug as a contract: fixing `TryFrom` breaks the test suite.

**Proof** Static + the test.

**Fix direction** Either implement 12–14 properly (after fixing their findings) and extend `TryFrom` /
`from_u8` (delete one of the two) and flip the test to `Ok(...)`, or delete the variants and their handlers
until they are real. Do not merge the enum without the dispatch.

---

### H-03 — `InitializeSystem` is permissionless; opcode 1 aliases it · High

**Where** `instructions.rs:112-114` (opcode 1 → `process_initialize_system`), `:155-240`.

**What**

- The only precondition is `accounts[0].is_signer()` (`:172-175`). There is no admin allowlist, no deployment
  authority, no requirement that `accounts[0]` be the program's upgrade authority. Anyone can be the first
  caller and becomes `admin` (and `capital_wallet_authority`, `vault_wallet_authority`, `revenue_wallet_authority`,
  `seized_assets_authority` are all set to that same signer, `:220-226`).
- `InitializeProtocolConfig` (opcode 1) silently executes the same handler.
- The doc comment lists 8 accounts (0..7) but the code requires only 7 (`:167-169`); `accounts[5]` and
  `accounts[6]` are used as `collateral_mint`/`loan_mint` while the doc says `5 = collateral_mint, 6 = loan_mint`
  — consistent, but `accounts[3]`/`[4]` (ops/reserve wallets) are never bound or validated, and `system_program`
  is unused.
- The `system_config` account is written at offsets 282..284 (`:232-236`) without checking it is owned by the
  program or has `data_len >= 285` → panic or init of a foreign account's padding.

**Why it is wrong** First-caller-wins initialization is a classic drain: an attacker initialises the protocol
with themselves as admin, then controls every authority (they can never be changed — no instruction to update
them exists).

**Proof** Static.

**Fix direction** Gate the initializer: signed `admin` must equal a hard-coded `DEPLOY_AUTHORITY` constant or
the program's upgrade authority; create `system_config` as a PDA (`["config"]`) inside the instruction via
`system_instruction::create_account` with `data_len = SYSTEM_CONFIG_SIZE`; delete opcode 1 or give it its own
handler.

---

### H-04 — Reentrancy guard leaked on `KeeperNotAuthorized` · Medium (latent)

**Where** `instructions.rs:2019-2021` (`process_buy_from_storefront`), `:2152-2154`
(`process_finalize_liquidation`).

**What** Both return `Err(KeeperNotAuthorized)` after `acquire_reentrancy_guard(config)?` without calling
`release_reentrancy_guard`. Every other error path in those functions releases.

**Why it is wrong** Today the leak has no effect: an instruction that returns `Err` has all of its account-data
writes rolled back by the runtime, so the guard byte is restored. So this is **not** currently exploitable.
It is reported because it breaks the invariant the code itself states (`:1869-1871`: "config must be released
… by releasing at each error return") in exactly two places, and it becomes a permanent lock the moment the
guard is moved to any state that survives a failed CPI, or the handler is wrapped in an enclosing dispatch.
A guard that is only correct because the runtime rolls back is a landmine, not a guard.

**Proof** Static — compare the other error returns in the same functions (`:2016, 2026, 2031, 2049, 2056, 2065,
2071`), all of which call `release_reentrancy_guard`.

**Fix direction** Replace manual acquire/release pairs with an RAII wrapper (`struct Guard<'a>(…); impl Drop`)
so release happens on every exit, or drop the guard entirely (C-02 shows it is unsafe and single-instruction
reentrancy cannot occur without a self-CPI, which the program does not do).

---

### H-05 — Storefront / SeizedVault size constants are smaller than what is written · High

**Where** `instructions.rs:1634` (`STOREFRONT_SIZE = 73`), `:1942-1957` (writes up to `d[96]`),
`:2029` (reads `sf_data[96]`), `:2100-2104` (`seized_vault` read at `[88..96]`), `:1625` (`SEIZED_VAULT_SIZE = 89`).

**What** `process_trigger_liquidation` does `d[..STOREFRONT_SIZE].fill(0)` (73 bytes) and then writes
`d[80..88]`, `d[88..96]`, `d[96]` — the account must be ≥97 bytes or this panics; the stated size is 7 bytes
short. The `seized_vault` comment says 89 bytes, but `process_buy_from_storefront` reads `d[88..96]` (8 bytes
past the end) and `d[80..88]`. `fill(0)` leaves bytes 73..96 stale (for the storefront) and 89..96 (vault)
un-initialised if a larger account is passed.

**Why it is wrong** Any caller passing an account of the advertised size gets a panic; there is also no length
check before the writes, so the actual size is whatever the client allocated. Stale bytes become "total_units"
in the vault.

**Proof** Static.

**Fix direction** `STOREFRONT_SIZE = 104` (round up to 8), `SEIZED_VAULT_SIZE = 104`; check
`data_len() >= SIZE` and `fill(0)` the full size (or `data.fill(0)`), and document the layout in one place.
(Partially patched: P-04.)

---

### H-06 — Switchboard status read out of bounds · High

**Where** `instructions.rs:1761-1766`; `cpi.rs:356, 369-374`.

**What** Both readers validate `len >= 529` (inline) / `>= 600` (`SWITCHBOARD_AGGREGATOR_MIN_SIZE`) and then read
`data[633]` (status) — 104 / 34 bytes past the validated length. In `instructions.rs`, `sw_data[521..529]` is
also read while only `>= 529` is checked (ok, exactly at the boundary), but `sw_data[633]` is not.

**Why it is wrong** A caller passing a 529..632-byte account causes an index-out-of-bounds panic; Pinocchio
panics abort the instruction.

**Proof** Static. (Patched: P-02, P-05.)

**Fix direction** One constant (`SWITCHBOARD_MIN_LEN = 634`) used by both readers, plus the same length check
inside any future reader.

---

### H-07 — `BuyFromStorefront`: oversell and unbound accounts · High

**Where** `instructions.rs:1988-2108` (`:2055-2058` check, `:2088-2096` update, `:2099-2104` vault).

**What**

- The only quantity check is `purchase_units > total_units` (`:2055`). `sold_units` (bytes 88..96) is read only
  when updating and never used to cap the next purchase: with `total_units = 100`, `sold = 99`, `purchase = 100`
  passes and transfers 100 units from the reserve — 99 units more than exist.
- `storefront` is not derived from `loan_id` (the `derive_storefront(loan_id)` helper exists and is used in
  `trigger_liquidation:1917-1925`, but not here) and `_seized_vault` is completely ignored (`:2001` starts with
  `_`). The only storefront check is the discriminator `b"storefr_"` (`:2025`). Any program- or attacker-created
  account with those 8 bytes at offset 0 is accepted.
- `keeper_collateral` (`accounts[4]`) is never checked to be a token account of the right mint.

**Why it is wrong** The buyer pays `current_price * purchase_units` and receives `purchase_units` units of
collateral from the reserve PDA. Overselling lets a keeper take collateral beyond the seized loan, draining
other loans' collateral from the reserve. Because the storefront is not bound to a loan, a keeper can list
prices from a different (attacker-created) storefront account.

**Proof** Static.

**Fix direction** `remaining = total_units - sold_units; require!(purchase_units <= remaining)`; re-derive both
`storefront` and `seized_vault` PDAs from `loan_id` and verify them; check the seized vault discriminator
(`seized__`) and that its `loan_id` field matches; verify `keeper_collateral` mint against the asset config;
decrement `total_units` or update sold before transferring.

---

### H-08 — `FinalizeLiquidation`: unvalidated accounts and a units bug · High

**Where** `instructions.rs:2125-2202` (`:2152-2171` validation, `:2193-2198` debt math).

**What**

- Reads `storefront[72..96]` and `seized_vault[88]` with no discriminator, owner, or length check; `_loan_id`
  (`:2131`) is unused, so no account is bound to the loan being finalised.
- Marks the loan `is_liquidated = 1`, `liquidation_processed = 1`, `trigger_reason = 3` at offsets 89/90/232
  without reading the loan at all — a keeper can "finalise" any program-owned account ≥240 bytes (a vault, a
  storefront, another loan).
- `total_borrowed -= sold_units` (`:2196-2197`): `sold_units` are collateral token units (from the storefront's
  `total_units`), `total_borrowed` is loan-mint debt in raw units. Subtracting one from the other is dimensionally
  wrong; it should subtract the loan's debt (`loan_amount + interest`).

**Why it is wrong** A keeper can zero `total_borrowed` or write loan flags on arbitrary accounts; the protocol's
global accounting drifts from reality.

**Proof** Static.

**Fix direction** `load_loan_account(loan_account)` + `derive_storefront/derive_seized_vault(loan_id)` checks;
sub `loan.total_debt()` (not units); refuse to finalise if `!expired && sold < total`.

---

### H-09 — `AgentAccount` layout mismatch, discriminator skipped, stake clobbering · High

**Where** `accounts.rs:779-796` (`load_agent_account`), `instructions.rs:1184-1247` (`stake`),
`:1386-1399` (`unstake` update).

**What**

- `load_agent_account` checks owner and `data_len >= AGENT_ACCOUNT_SIZE` (269) but the discriminator check is
  **commented out** (`accounts.rs:790-793`: "if … != AGENT_ACCOUNT_DISCRIMINATOR { /* accept */ }"). Any
  program-owned account of ≥269 bytes (e.g. a loan account, a vault) is treated as an `AgentAccount`.
- `AgentAccount` is 296 bytes (`rustc`), constant is 269 → `is_initialized()` reads struct offset 144,
  `is_active()` offset 168, `is_paused()` offset 169; the code writes staked at 73..81, but `staked_amount` is at
  80..88 in the struct. So `is_active()`/`is_initialized()` are false for any account written by this code →
  `StakeAgent` always returns `AgentNotFound`.
- `stake` writes `stake_data[0..8] = "stakeac1"` and `staked_amount = amount` (`:1209-1223`), **overwriting**
  an existing stake instead of adding (second stake erases the first); `user_stake` is never checked for owner,
  PDA, or length.
- `agent_data[89..97] = current_time` (`:1246`) — in the struct/layout that range is inside `staked_amount`'s
  tail/padding; it corrupts the value just written at 73..81 only by overlap of the *struct* view, but in the
  byte view it overwrites bytes 89..97 that belong to `earned_rewards`/other fields. Either way it is not the
  field the comment claims.

**Why it is wrong** Staking is unusable (H), and the missing discriminator makes every agent-shaped check
bypassable once the layout is fixed.

**Proof** B-7 + static.

**Fix direction** Restore the discriminator check; derive `user_stake` PDA (`["stake", user, agent]`) and
accumulate `staked_amount += amount`; use one layout source (C-01).

---

### H-10 — Committed secret material in `app/.env` · High

**Where** `app/.env` (tracked in git: `git ls-files app/.env` → present).

**What** The file contains `PINATA_API_KEY` (20 chars, value present) and `PINATA_SECRET_KEY` (64 hex chars,
value present), plus `VITE_*` config. Values are deliberately **not** reproduced in this report. They are in
the repository history (tracked file), so removing the file now does not remove the exposure.

**Why it is wrong** A Pinata JWT/API secret allows anyone with repo read access to pin/upload/delete content
on the project's IPFS account (cost/quota abuse, content tampering). `app/` is part of a public repo
(`"private": false`), so the exposure is public.

**Proof** `git ls-files app/.env`; `awk -F= '/^[A-Z]/{print $1, length($2)}' app/.env` → key lengths 20 / 64.

**Fix direction** (1) Rotate both Pinata credentials now. (2) Replace with `.env.example` placeholders and add
`app/.env` to `.gitignore`. (3) Purge history (`git filter-repo --path app/.env --invert-paths`) and
force-push, or accept history and treat the keys as burned. (4) Add a secret scan (`gitleaks`) to
`security.yml` — its current "Check for secrets" step runs after the secret is already in the tree.

---

### M-01 — `InitializeAsset` length check is 2 bytes short · Medium *(patched, P-01)*

`instructions.rs:248` checks `data.len() < 24`, then `:261-263` reads `data[24]` and `data[25]`. A 24- or
25-byte instruction panics with index out of bounds. Fix: `data.len() < 26`. (Also the function panics earlier
at `:282` — H-01.)

### M-02 — `Deposit` documented account order ≠ implementation · Medium

Doc (`instructions.rs:319-325`): `2 = reserve_wallet, 4 = collateral_mint`. Code (`:344-350`):
`split_at_mut(3)` → `mutable[0] = accounts[3]` system_config, `mutable[1] = accounts[4]` **used as
`reserve_wallet` destination**, `mutable[2] = accounts[5]` token_program; `accounts[2]` is never read. A client
following the doc sends the destination as `accounts[2]` and the mint as `accounts[4]` → the transfer targets
the mint account (CPI failure). Fix: make the doc and the code agree, and assert the destination is the
reserve PDA (`derive_reserve_pda()`), not any token account.

### M-03 — `expected_mint` is always `None` · Medium

Every `cpi_token_transfer` call passes `None` (`instructions.rs:389, 529, 709, 921, 1198, 1367, 2076`);
the comment at `:389` says "set to collateral mint address in production". The mint check in
`cpi_token_transfer` (`cpi.rs:165-180`) never runs. Deposit/repay accept any token (e.g. a worthless mint) at
face value; borrow collateral can be any mint. Fix: pass `Some(&collateral_mint)` / `Some(&loan_mint)` from
`system_config` (`sysconfig_offsets::COLLATERAL_MINT/LOAN_MINT`).

### M-04 — Deposit fee computed but never charged · Medium

`fee` is computed at `instructions.rs:377-381` then unused; the full `amount` is transferred and
`total_collateral += amount`. Either deduct `fee` (transfer `amount - fee`, credit `amount - fee`) or delete the
fee code; document which.

### M-05 — `Repay` state handling · Medium

- `:672` `if loan.is_initialized() && loan.borrower() != payer.key()` — when `is_initialized()` is false the
  borrower check is skipped (and at baseline it is always false, C-01). Combined with the layout bug the check
  is effectively "repay only if not initialized" → anyone may pass any loan. Fix: reject uninitialised loans,
  then always check borrower.
- Full repayment (`remaining_debt == 0`, `:722-725`) sets `status = 2` but leaves `collateral_amount`,
  `is_initialized`, and the user's collateral unreleased — collateral is stuck in the reserve with no
  instruction that can return it to the borrower (withdraw is the only outflow and has no borrower link, C-03).
- Partial repayment: `applied_to_interest = min(interest, amount)` ignores `cumulative_interest` when computing
  what `amount` pays (`:729-735`), and `total_borrowed` is reduced by the full `amount` (`:758`) including the
  interest portion. Fix: pay accrued interest first (cumulative + new), then principal; reduce `total_borrowed`
  by the principal portion only.

### M-06 — `Unstake` cannot succeed / min-hold unused · Medium

`:1362-1371` transfers from `stake_pool` with `user` as authority — the user is not the authority of the pool
token account (the pool would need to be a PDA the program signs for, like the reserve). `MIN_HOLD_TIME`,
`MIN_HOLD_TIME_SECONDS`, `MIN_HOLD_BLOCKS` (`lib.rs:48-50`) are never used. Agent total decremented with
`saturating_sub` regardless of actual staked. Funding: use the same PDA-signing pattern as
`cpi_token_transfer_with_seeds` once fixed (C-04), and enforce the hold window.

### M-07 — Pyth price is scaled 100× · Medium

`instructions.rs:1749-1750`: `pyth_mult = 10^|expo|` (for expo = −8 → 1e8) → `pyth_price_u64 = raw * 1e8`.
Then `collat_value = collateral_amount * price / 1_000_000` (`:1905-1907`). SOL at $100 has `raw = 10_000_000_000`
(1e10) × 1e8 = 1e18; the code then treats it as 6-decimal USD (`/1e6`), i.e. $1e12 per SOL → collateral valued
**100×** too high (or overflows u64 at `:1907` for large positions). The correct conversion for 6-decimal USD is
`raw * 10^(6 + expo)` with `expo` negative = `raw / 10^(|expo| - 6)`, or keep `price` in 8 decimals and divide by
`1e8`. `MAX_CONFIDENCE_RATIO` is not applied (C-07).

### M-08 — Case-colliding paths in `app/src/components/ui/` · Medium (portability)

`git ls-files` shows three pairs differing only in case:
`Badge.tsx`/`badge.tsx`, `Button.tsx`/`button.tsx`, `Card.tsx`/`card.tsx`.
On Windows/macOS `git clone` warns (`'app/src/components/ui/Button.tsx'` / `'…/button.tsx'`) and checks out one
over the other; `git status` then shows the survivor as modified. On case-sensitive Linux CI nothing breaks,
which is why it went unnoticed. Fix: delete the old PascalCase components and update imports (the lowercase
ones are the shadcn set).

### L-01 — README claims vs code · Low

`README.md:55` "Enhanced Input Validation: 100% manual check for all account ownership and signers" — false
(no owner check on clock/oracle; loan_account unchecked in borrow; agent discriminator skipped).
`:65` "Supply Cap Logic … checked before every deposit/borrow" — only `process_borrow:501-504`, and
`is_supply_cap_exceeded` reads `AssetConfig.total_reserve` struct offset which is never initialised (asset init
writes almost nothing, H-01).
`:64` "Reentrancy Protection … state-check patterns" — the guard writes OOB (C-02) and is not present on
`register_keeper`/`keeper_heartbeat`.
`:103-105` "72h grace period … tested with 14 boundary scenarios", "Test suite (41 tests) 18 unit + 14
integration + 9 CU benchmarks" — 18 `#[test]` in `src/tests.rs`, 14 in `tests/mollusk_triage.rs` (pure struct
math, no Mollusk/SVM), 9 in `tests/cu_benchmark.rs` (ns timings); none invokes `process_instruction`,
and `cargo test` cannot link (B-5).
`:106` "Verified build setup `scripts/verify-build.sh` + `Dockerfile.verified`" — no run exists that passes;
CI is 12/12 red.

### L-02 — README path · Low

`README.md:72` says the Anchor code lives in `programs/anchor-legacy/`; the tree has `programs/ginva/`.

### L-03 — CI cannot pass as written · Low

`rust-toolchain.toml` pins `channel = "1.89.0-sbpf-solana-v1.52"`; `rustup` only knows that channel if Solana's
prebuilt toolchain is installed by `solana-cli`/`agave-install`. `ci.yml:65-69` ("Build Native Program") runs
`cargo build --release` on a stock runner → same host link failure as B-5. `test.yml`/`schedule-test.yml` run
`cargo test --release` in the same crate. `gh run list` shows all 12 recent runs = failure, the three at `c5d2d24`
finish in 0s (workflow-level failure). The "verified build" claim is not backed by a green run.

### L-04 — Dead code / unused constants · Low

`CLOCK_SYSVAR_ID` (`cpi.rs:51`) — defined, never used (the missing check, C-05). `cpi_token_mint_to`,
`cpi_token_burn`, `cpi_jupiter_swap`, `cpi_jupiter_swap_v6`, `cpi_system_create_account/allocate/assign`
(`cpi.rs:255-711`) — never called. `load_loan_account_mut` (`accounts.rs:744`) — never called.
`GinvaInstruction::from_u8` (`instructions.rs:44-60`) — duplicates `TryFrom`, same gap (H-02).
`MIN_JUPITER_*`, `MAX_TOTAL_STAKED`, `MAX_OPERATIONS_PER_BLOCK`, `MAX_PRICE_CHANGE_BPS`,
`MIN_TIME_BETWEEN_OPERATIONS`, `MIN_RENT_OPS`, `MAX_AGENT_*`, `AGENT_*` — unused. Dead code hides which
invariants are actually enforced.

### L-05 — `calculate_interest` silently returns 0 on overflow · Low

`lib.rs:229-241`: if the u128 intermediate overflows (principal × apr × duration), the result is `0` rather than
an error or a saturating cap. For a duration of many years with a large principal this silently waives interest.
Return `Result<u64, GinvaError::ArithmeticOverflow>` or saturate explicitly and document.

### L-06 — `initialize_system` writes past unchecked account length · Low

`instructions.rs:213-237` borrows `system_config` data and writes `config_data[282..284]` and `[284]` with no
check that `config_data.len() >= 285`; a smaller account panics. Check length and owner (`accounts[1]`) first.
(Fits with H-03.)

---

## 4. Negative results — checked, no problem found

| What was checked | Where | Result |
|:--|:--|:--|
| Interest arithmetic overflow | `lib.rs:212-242` | u128 with `checked_mul`/`checked_div`, zero guards; no panic path (see L-05 for the silent-0 caveat) |
| Empty / truncated instruction data before `data[0]` | `instructions.rs:72-77` | rejects `data.is_empty()` with `InvalidInstruction` |
| Account deserialisation bounds | `lib.rs:257-276` | fixed `[MaybeUninit<AccountInfo>; 64]` array, no heap alloc; `count` bounds the slice |
| Re-initialisation of `system_config` | `instructions.rs:205-210` | guarded by `config__` discriminator check |
| `GinvaError → ProgramError` | `lib.rs:202-206` | plain `Custom(code)`, correct |
| Enum discriminants vs handler doc | `instructions.rs:24-41` vs `:79-115` | u8 values 0–14 match the match arms (reachability is H-02) |
| Keypair files tracked in git | `git ls-files \| grep -iE "keypair\|wallet"` | none found (only skill docs); the only secret is `app/.env` (H-10) |
| `#[repr(u8)]` decode of opcode 0 vs 1 | `:112-114` | consistent with enum, but aliasing is H-03 |
| Reserve-PDA equality check present | `:886-890, 1076-1080, 1888-1891, 2070-2073` | the pattern exists (derivation itself is C-04/C-05) |
| `calculate_interest` unit test | `tests.rs:21-52` | math checks out on paper (1000 SOL, 1 y, 800 bps → 80_000_000) — but never run (B-5) |

---

## 5. Limitations of this review

1. **No on-chain build.** No Solana CLI / `cargo build-sbf` / Docker on the review host; `rust-toolchain.toml`
   requires `1.89.0-sbpf-solana-v1.52`, which `rustup` here does not have. BPF compile compatibility, CU usage,
   ELF size, and the `Dockerfile.verified` claim were **not** verified.
2. **Tests never executed.** `cargo test` fails at link (B-5) for every target; all test-related statements are
   from reading the code, not from a run. No dynamic exploit reproduction (no `solana-test-validator`/LiteSVM).
3. **Windows host artifact.** `git clone` on Windows overwrote three case-colliding files (M-08); they were
   restored before review and are not part of this PR's diff. Line numbers refer to `c5d2d24` as checked out.
4. **Anchor legacy program not reviewed in depth.** `programs/ginva/src/lib.rs` (5,990 lines, excluded from the
   workspace) was skimmed only for cross-reference. All findings are against `programs/ginva-pinocchio`.
5. **Client side not reviewed.** `app/`, `bots/`, `scripts/` were checked only by grep for instruction
   discriminants/program id — no functional review of the keepers (keeper-a/b, keeper-suite) or the app.
6. **Deployed bytecode not matched to source.** Devnet account `DyCM1XX7xVpPjR2GLYRTZybk25cBSzC3nzmy1gMVRm47`
   exists, `executable: true`, owner `BPFLoaderUpgradeab1e11111111111111111111111`; its ProgramData
   (`8ssyh9kqrnUwbJVSR712Mj2m9LsZ4dC4222ePmuPVZmy`) was last written at slot `457929599` with a **single upgrade
   authority** `YyAuJHVHbST1tFKjjeuokauLMWbADUnLQUiiUpsdVU3`. The 14.6 KB ELF could not be tied to `c5d2d24`
   (only 16 printable strings, one of them `src/instructions.rs`) and `c5d2d24` itself fails to build for SBF here.
   Whether the deployed program is Anchor or Pinocchio, and whether it matches this source, is **unverified**.
7. **Severity is pre-fix.** Several findings are currently masked by C-04 (nothing moves tokens); they are
   rated on the assumption that the CPI layer gets fixed, because that is the obvious next commit.

---

## 6. Patch (separate from the review)

Five mechanical fixes for findings that need no design decision. They are isolated in this PR, tagged
`REVIEW-FIX (P-0x)` in the source, and **do not** address C-01..C-07 / H-01..H-03 / H-05..H-10.

| Patch | Finding | File:line (base) | Change |
|:--|:--|:--|:--|
| P-01 | M-01 | `instructions.rs:248` | length check `24` → `26` (reads `data[24..26]`) |
| P-02 | H-06 | `instructions.rs:1761` | switchboard length check `529` → `634` (status at 633) |
| P-03 | H-04 | `instructions.rs:2019-2021, 2152-2154` | release reentrancy guard before `KeeperNotAuthorized` return |
| P-04 | H-05 (partial) | `instructions.rs:1634` | `STOREFRONT_SIZE` `73` → `97` (writes reach index 96) |
| P-05 | H-06 | `cpi.rs:356` | `SWITCHBOARD_AGGREGATOR_MIN_SIZE` `600` → `634` |

### Patch evidence

```
# before
cargo +stable check     -> exit 0
cargo +stable test      -> exit 101 (LNK2019 sol_create_program_address — host link, unchanged by patch)

# after
cargo +stable check     -> exit 0
cargo +stable test      -> exit 101 (same host link error; no new compile error introduced)
```

The patch is compile-checked with host `cargo check` only. It has **not** been executed on SBF
(limitation 1–2). I did **not** touch `Cargo.lock`, `rust-toolchain.toml`, or any account-layout code.

### Not patched — and why

- **C-01/C-02** need a layout decision (delete structs vs delete offsets) that touches ~1,000 lines; a drive-by
  patch would be a rewrite and cannot be verified without an SBF build. Recommend a dedicated PR.
- **C-03/C-06** need a product decision (position model, loan PDA scheme), not a mechanical fix.
- **C-04/C-05/C-07** need real program ids and a canonical Pyth layout decision (devnet vs mainnet feed ids).
- **H-02** — flipping `TryFrom` would make three known-broken handlers reachable; better done together with
  their fixes than as a standalone change.
- **H-10** — rotation is an Owner action; cannot be done from a PR.

---

## 7. What would change the verdict

1. One account-layout source of truth with compile-time offset asserts and a round-trip test per account
   (kills C-01/C-02/H-09/M-06).
2. Real SPL CPI via `pinocchio_token`, correct metas, real program ids, canonical PDA seeds + bump
   (kills C-04, enables everything else).
3. `Clock::get()`/key-checked sysvar read at offset 32; oracle accounts key- and owner-checked, canonical Pyth
   offsets, confidence + staleness enforced (kills C-05/C-07/H-06/M-07).
4. Position model + PDA-derived loan/storefront/vault accounts; authorisation on every outflow
   (kills C-03/C-06/H-07/H-08).
5. A test suite that invokes every handler through LiteSVM/Mollusk, including negative cases (wrong signer,
   wrong owner, wrong PDA, short data, stale oracle, oversell), green in CI (kills H-01/H-02/H-03/M-01/M-02).
6. Rotate the Pinata keys and purge `app/.env` from history (H-10).
7. Then a second independent review on the fixed commit — by someone who is not the author of the fix.

---

*Reviewer: หนุมาน (Hanuman) · independent instance · no prior commits to this repo · 2026-12-20*
