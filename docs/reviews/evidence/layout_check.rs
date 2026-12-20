// Standalone layout verification for GINVA Pinocchio account structs.
// Copies the struct definitions verbatim from
// programs/ginva-pinocchio/src/accounts.rs (no solana deps) and prints
// size_of / offset_of so they can be compared with the hardcoded byte
// offsets used in instructions.rs.
//
// Run:  rustc layout_check.rs -O -o layout_check && ./layout_check
// (Compiled and run by reviewer on 2026-12-20 with rustc 1.97.0)

use std::mem::{offset_of, size_of};

pub const SYSTEM_CONFIG_SIZE: usize = 300;
pub const LOAN_ACCOUNT_SIZE: usize = 260;
pub const ASSET_CONFIG_SIZE: usize = 246;
pub const AGENT_ACCOUNT_SIZE: usize =
    8 + 32 + 32 + 1 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 1 + 8 + 8 + 1 + 1 + 32 + 32 + 8 + 1 + 32 + 8;

#[repr(C)]
pub struct SystemConfig {
    pub discriminator: [u8; 8],
    pub admin: [u8; 32],
    pub capital_wallet_authority: [u8; 32],
    pub vault_wallet_authority: [u8; 32],
    pub revenue_wallet_authority: [u8; 32],
    pub seized_assets_authority: [u8; 32],
    pub collateral_mint: [u8; 32],
    pub loan_mint: [u8; 32],
    pub deposit_fee_bps: u16,
    pub is_active: u8,
    pub total_borrowed: u64,
    pub total_collateral: u64,
    pub ops_wallet: [u8; 32],
    pub total_staked: u64,
    pub acc_reward_per_share: u128,
    pub is_paused: u8,
    pub pause_reason: [u8; 50],
    pub reentrancy_guard: u8,
}

#[repr(C)]
pub struct LoanAccount {
    pub discriminator: [u8; 8],
    pub loan_id: [u8; 32],
    pub borrower: [u8; 32],
    pub status: u8,
    pub collateral_amount: u64,
    pub loan_amount: u64,
    pub cumulative_interest: u64,
    pub last_interest_update: u64,
    pub loan_start_time: u64,
    pub loan_maturity_time: u64,
    pub is_liquidated: u8,
    pub liquidation_processed: u8,
    pub liquidation_bonus_bps: u16,
    pub liquidation_initiated_time: u64,
    pub collateral_price_at_liquidation: u64,
    pub seized_collateral_amount: u64,
    pub swapped_to_collateral: u8,
    pub auto_swap_executed: u8,
    pub debt_accumulated: u128,
    pub last_debt_accumulation_update: u128,
    pub is_initialized: u8,
    pub asset_config: [u8; 32],
    pub is_restricted: u8,
    pub debt_accumulation_last_update: u64,
    pub health_factor: i64,
    pub grace_period_start_time: u64,
    pub grace_period_active: u8,
    pub liquidation_trigger_reason: u8,
}

#[repr(C)]
pub struct AgentAccount {
    pub discriminator: [u8; 8],
    pub agent_id: [u8; 32],
    pub authority: [u8; 32],
    pub status: u8,
    pub staked_amount: u64,
    pub earned_rewards: u64,
    pub total_rewards_claimed: u64,
    pub last_stake_update: u64,
    pub stake_started_at: u64,
    pub pending_unstake_amount: u64,
    pub pending_unstake_request_time: u64,
    pub total_staked_time: u64,
    pub is_initialized: u8,
    pub delegation_count: u64,
    pub last_delegation_update: u64,
    pub is_active: u8,
    pub is_paused: u8,
    pub reserved: [u8; 32],
    pub reward_pool: [u8; 32],
    pub pending_rewards: u64,
    pub is_jackpot: u8,
    pub metadata: [u8; 32],
    pub agent_config_nonce: u64,
}

fn check(name: &str, struct_off: usize, code_off: usize) {
    let ok = if struct_off == code_off { "OK  " } else { "MISMATCH" };
    println!("{ok:8} {name:<44} struct={struct_off:<4} code={code_off}");
}

fn main() {
    println!("== SystemConfig ==");
    println!("size_of::<SystemConfig>()      = {}", size_of::<SystemConfig>());
    println!("SYSTEM_CONFIG_SIZE (constant)  = {SYSTEM_CONFIG_SIZE}");
    println!("struct is {} bytes, allocation is {} bytes\n",
        size_of::<SystemConfig>(), SYSTEM_CONFIG_SIZE);
    check("admin", offset_of!(SystemConfig, admin), 8);
    check("collateral_mint", offset_of!(SystemConfig, collateral_mint), 168);
    check("loan_mint", offset_of!(SystemConfig, loan_mint), 200);
    check("deposit_fee_bps", offset_of!(SystemConfig, deposit_fee_bps), 282);
    check("is_active", offset_of!(SystemConfig, is_active), 284);
    check("total_borrowed", offset_of!(SystemConfig, total_borrowed), 232);
    check("total_collateral", offset_of!(SystemConfig, total_collateral), 243);
    check("total_staked", offset_of!(SystemConfig, total_staked), 256);
    check("reentrancy_guard", offset_of!(SystemConfig, reentrancy_guard), 0 /* unknown in code */);
    check("is_paused", offset_of!(SystemConfig, is_paused), 0 /* unknown in code */);
    println!("  -> reentrancy_guard is at byte {} but account is {SYSTEM_CONFIG_SIZE} bytes (WRITE OOB)",
        offset_of!(SystemConfig, reentrancy_guard));

    println!("\n== LoanAccount ==");
    println!("size_of::<LoanAccount>()       = {}", size_of::<LoanAccount>());
    println!("LOAN_ACCOUNT_SIZE (constant)   = {LOAN_ACCOUNT_SIZE}");
    check("borrower", offset_of!(LoanAccount, borrower), 8);
    check("status", offset_of!(LoanAccount, status), 40);
    check("collateral_amount", offset_of!(LoanAccount, collateral_amount), 41);
    check("loan_amount", offset_of!(LoanAccount, loan_amount), 49);
    check("cumulative_interest", offset_of!(LoanAccount, cumulative_interest), 57);
    check("last_interest_update", offset_of!(LoanAccount, last_interest_update), 65);
    check("loan_start_time", offset_of!(LoanAccount, loan_start_time), 73);
    check("loan_maturity_time", offset_of!(LoanAccount, loan_maturity_time), 81);
    check("is_liquidated", offset_of!(LoanAccount, is_liquidated), 89);
    check("liquidation_processed", offset_of!(LoanAccount, liquidation_processed), 90);
    check("is_initialized", offset_of!(LoanAccount, is_initialized), 213);
    check("health_factor", offset_of!(LoanAccount, health_factor), 215);
    check("grace_period_active", offset_of!(LoanAccount, grace_period_active), 223);
    check("liquidation_trigger_reason", offset_of!(LoanAccount, liquidation_trigger_reason), 232);
    println!("  -> struct reads grace_period_start_time at {}..{} ({} bytes) but account is {LOAN_ACCOUNT_SIZE} bytes (READ OOB)",
        offset_of!(LoanAccount, grace_period_start_time),
        offset_of!(LoanAccount, grace_period_start_time) + 8,
        offset_of!(LoanAccount, grace_period_start_time) + 8);

    println!("\n== AgentAccount ==");
    println!("size_of::<AgentAccount>()      = {}", size_of::<AgentAccount>());
    println!("AGENT_ACCOUNT_SIZE (constant)  = {AGENT_ACCOUNT_SIZE}");
    check("authority", offset_of!(AgentAccount, authority), 40);
    check("staked_amount", offset_of!(AgentAccount, staked_amount), 73);
    check("last_stake_update", offset_of!(AgentAccount, last_stake_update), 81);
    check("is_initialized", offset_of!(AgentAccount, is_initialized), 0);
    check("is_active", offset_of!(AgentAccount, is_active), 0);
    println!("  -> code reads agent.staked_amount at 73..81; struct has it at {}",
        offset_of!(AgentAccount, staked_amount));
    println!("  -> code reads agent.is_active() from struct; account data at 73 is the low byte of staked_amount");
}
