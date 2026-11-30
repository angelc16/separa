#![no_std]

use soroban_sdk::{
    contract, contractclient, contracterror, contractevent, contractimpl, contracttype,
    panic_with_error, token, Address, BytesN, ContractExecutable, Env, Symbol, Vec,
};

pub const RATE_DECIMALS: u32 = 7;
const DAY_LEDGERS: u32 = 17_280;
const TTL_BUMP: u32 = 60 * DAY_LEDGERS;
const TTL_THRESHOLD: u32 = TTL_BUMP - 7 * DAY_LEDGERS;
const MAX_PAGE: u32 = 50;
/// Montos en lotes de US$ 100 (USDC con 7 decimales) para que las ofertas se puedan partir.
pub const LOT: i128 = 100 * 10_000_000;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Asset {
    Stellar(Address),
    Other(Symbol),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PriceData {
    pub price: i128,
    pub timestamp: u64,
}

#[allow(dead_code)]
#[contractclient(name = "OracleClient")]
pub trait Sep40 {
    fn decimals(env: Env) -> u32;
    fn resolution(env: Env) -> u32;
    fn price(env: Env, asset: Asset, timestamp: u64) -> Option<PriceData>;
    fn lastprice(env: Env, asset: Asset) -> Option<PriceData>;
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    Paused = 1,
    InvalidAmount = 2,
    InvalidRate = 3,
    InvalidTerm = 4,
    CollateralTooLow = 5,
    NotFound = 6,
    NotOpen = 7,
    NotActive = 8,
    OfferExpired = 9,
    SelfMatch = 10,
    NotMaker = 11,
    NothingDue = 12,
    NoPrice = 13,
    NotExpired = 14,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Side {
    BuyUsd,
    SellUsd,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Status {
    Open,
    Active,
    Cancelled,
    Finished,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Config {
    pub min_collateral_bps: u32,
    pub min_period_secs: u64,
    pub max_periods: u32,
    pub max_staleness: u64,
    pub twap_records: u32,
    pub offer_ttl_secs: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Pact {
    pub id: u64,
    pub status: Status,
    pub maker: Address,
    pub maker_side: Side,
    pub taker: Option<Address>,
    pub rate: i128,
    pub notional: i128,
    pub periods: u32,
    pub period_secs: u64,
    pub collateral: i128,
    pub maker_collateral: i128,
    pub taker_collateral: i128,
    pub created_at: u64,
    pub expires_at: u64,
    pub start: u64,
    pub settled: u32,
}

#[contracttype]
#[derive(Clone)]
enum Key {
    Admin,
    Token,
    Oracle,
    OracleAsset,
    Config,
    Paused,
    NextId,
    Pact(u64),
}

#[contractevent]
pub struct OfferCreated {
    #[topic]
    pub id: u64,
    pub maker: Address,
    pub side: Side,
    pub rate: i128,
    pub notional: i128,
}

#[contractevent]
pub struct OfferCancelled {
    #[topic]
    pub id: u64,
}

#[contractevent]
pub struct PactMatched {
    #[topic]
    pub id: u64,
    pub taker: Address,
    pub start: u64,
}

#[contractevent]
pub struct PeriodSettled {
    #[topic]
    pub id: u64,
    pub period: u32,
    pub price: i128,
    pub payout: i128,
}

#[contractevent]
pub struct PactFinished {
    #[topic]
    pub id: u64,
    pub maker_refund: i128,
    pub taker_refund: i128,
}

pub fn period_payout(notional: i128, rate: i128, price: i128, price_decimals: u32) -> i128 {
    let scale = 10i128.pow(RATE_DECIMALS + price_decimals);
    notional * (scale - rate * price) / scale
}

#[contract]
pub struct Separa;

fn cfg(env: &Env) -> Config {
    env.storage().instance().get(&Key::Config).unwrap()
}

fn admin(env: &Env) -> Address {
    env.storage().instance().get(&Key::Admin).unwrap()
}

fn token(env: &Env) -> token::TokenClient<'_> {
    let addr: Address = env.storage().instance().get(&Key::Token).unwrap();
    token::TokenClient::new(env, &addr)
}

fn oracle(env: &Env) -> OracleClient<'_> {
    let addr: Address = env.storage().instance().get(&Key::Oracle).unwrap();
    OracleClient::new(env, &addr)
}

fn oracle_asset(env: &Env) -> Asset {
    env.storage().instance().get(&Key::OracleAsset).unwrap()
}

fn require_not_paused(env: &Env) {
    if env.storage().instance().get(&Key::Paused).unwrap_or(false) {
        panic_with_error!(env, Error::Paused);
    }
}

fn bump_instance(env: &Env) {
    env.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_BUMP);
}

fn load(env: &Env, id: u64) -> Pact {
    let key = Key::Pact(id);
    match env.storage().persistent().get::<_, Pact>(&key) {
        Some(p) => {
            env.storage()
                .persistent()
                .extend_ttl(&key, TTL_THRESHOLD, TTL_BUMP);
            p
        }
        None => panic_with_error!(env, Error::NotFound),
    }
}

fn save(env: &Env, p: &Pact) {
    let key = Key::Pact(p.id);
    env.storage().persistent().set(&key, p);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_BUMP);
}

fn fixing_price(env: &Env, fixing: u64) -> i128 {
    let c = cfg(env);
    let o = oracle(env);
    let asset = oracle_asset(env);
    let res = o.resolution() as u64;
    let oldest = fixing.saturating_sub(c.max_staleness);
    let mut ts = fixing - fixing % res;
    let mut sum: i128 = 0;
    let mut n: i128 = 0;
    let max_steps = c.max_staleness / res + 1;
    let mut step = 0;
    while step < max_steps && n < c.twap_records as i128 && ts >= oldest {
        if let Some(p) = o.price(&asset, &ts) {
            if p.price > 0 {
                sum += p.price;
                n += 1;
            }
        }
        if ts < res {
            break;
        }
        ts -= res;
        step += 1;
    }
    if n == 0 {
        panic_with_error!(env, Error::NoPrice);
    }
    sum / n
}

fn close_offer(env: &Env, p: &mut Pact) {
    if p.status != Status::Open {
        panic_with_error!(env, Error::NotOpen);
    }
    token(env).transfer(&env.current_contract_address(), &p.maker, &p.maker_collateral);
    p.maker_collateral = 0;
    p.status = Status::Cancelled;
    save(env, p);
    OfferCancelled { id: p.id }.publish(env);
}

/// Primer instante de la grilla común (múltiplos de `period_secs`) en o después de `now`.
fn grid_start(now: u64, period_secs: u64) -> u64 {
    match now % period_secs {
        0 => now,
        r => now + (period_secs - r),
    }
}

fn next_id(env: &Env) -> u64 {
    let id: u64 = env.storage().instance().get(&Key::NextId).unwrap();
    env.storage().instance().set(&Key::NextId, &(id + 1));
    id
}

fn finish(env: &Env, p: &mut Pact) {
    let t = token(env);
    let me = env.current_contract_address();
    let (m, k) = (p.maker_collateral, p.taker_collateral);
    if m > 0 {
        t.transfer(&me, &p.maker, &m);
    }
    if k > 0 {
        t.transfer(&me, p.taker.as_ref().unwrap(), &k);
    }
    p.maker_collateral = 0;
    p.taker_collateral = 0;
    p.status = Status::Finished;
    PactFinished {
        id: p.id,
        maker_refund: m,
        taker_refund: k,
    }
    .publish(env);
}

#[contractimpl]
impl Separa {
    pub fn __constructor(
        env: Env,
        admin: Address,
        token: Address,
        oracle: Address,
        oracle_asset: Asset,
        config: Config,
    ) {
        let s = env.storage().instance();
        s.set(&Key::Admin, &admin);
        s.set(&Key::Token, &token);
        s.set(&Key::Oracle, &oracle);
        s.set(&Key::OracleAsset, &oracle_asset);
        s.set(&Key::Config, &config);
        s.set(&Key::NextId, &0u64);
        bump_instance(&env);
    }

    #[allow(clippy::too_many_arguments)]
    pub fn create_offer(
        env: Env,
        maker: Address,
        side: Side,
        rate: i128,
        notional: i128,
        periods: u32,
        period_secs: u64,
        collateral: i128,
    ) -> u64 {
        maker.require_auth();
        require_not_paused(&env);
        let c = cfg(&env);
        if notional <= 0 || notional % LOT != 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        if rate <= 0 {
            panic_with_error!(&env, Error::InvalidRate);
        }
        if periods == 0 || periods > c.max_periods || period_secs < c.min_period_secs {
            panic_with_error!(&env, Error::InvalidTerm);
        }
        if collateral * 10_000 < notional * c.min_collateral_bps as i128 {
            panic_with_error!(&env, Error::CollateralTooLow);
        }

        token(&env).transfer(&maker, env.current_contract_address(), &collateral);

        let id = next_id(&env);
        let now = env.ledger().timestamp();
        let pact = Pact {
            id,
            status: Status::Open,
            maker: maker.clone(),
            maker_side: side,
            taker: None,
            rate,
            notional,
            periods,
            period_secs,
            collateral,
            maker_collateral: collateral,
            taker_collateral: 0,
            created_at: now,
            expires_at: now + c.offer_ttl_secs,
            start: 0,
            settled: 0,
        };
        save(&env, &pact);
        bump_instance(&env);
        OfferCreated {
            id,
            maker,
            side,
            rate,
            notional,
        }
        .publish(&env);
        id
    }

    pub fn cancel_offer(env: Env, maker: Address, id: u64) {
        maker.require_auth();
        let mut p = load(&env, id);
        if p.maker != maker {
            panic_with_error!(&env, Error::NotMaker);
        }
        close_offer(&env, &mut p);
    }

    /// Cualquiera (el keeper) puede cerrar una oferta vencida; la garantía vuelve al maker.
    pub fn expire_offer(env: Env, id: u64) {
        let mut p = load(&env, id);
        if p.status == Status::Open && env.ledger().timestamp() < p.expires_at {
            panic_with_error!(&env, Error::NotExpired);
        }
        close_offer(&env, &mut p);
    }

    /// Toma `notional` dólares de la oferta (en lotes). Si es todo, la oferta pasa a ser el pacto;
    /// si es una parte, nace un pacto nuevo con la garantía proporcional y la oferta sigue con el saldo.
    pub fn take_offer(env: Env, taker: Address, id: u64, notional: i128) -> u64 {
        taker.require_auth();
        require_not_paused(&env);
        let mut offer = load(&env, id);
        if offer.status != Status::Open {
            panic_with_error!(&env, Error::NotOpen);
        }
        let now = env.ledger().timestamp();
        if now >= offer.expires_at {
            panic_with_error!(&env, Error::OfferExpired);
        }
        if taker == offer.maker {
            panic_with_error!(&env, Error::SelfMatch);
        }
        if notional <= 0 || notional % LOT != 0 || notional > offer.notional {
            panic_with_error!(&env, Error::InvalidAmount);
        }

        let mut pact = if notional == offer.notional {
            offer
        } else {
            let share = offer.collateral * notional / offer.notional;
            offer.notional -= notional;
            offer.collateral -= share;
            offer.maker_collateral -= share;
            save(&env, &offer);
            Pact {
                id: next_id(&env),
                notional,
                collateral: share,
                maker_collateral: share,
                created_at: now,
                ..offer
            }
        };
        token(&env).transfer(&taker, env.current_contract_address(), &pact.collateral);
        pact.taker = Some(taker.clone());
        pact.taker_collateral = pact.collateral;
        pact.start = grid_start(now, pact.period_secs);
        pact.status = Status::Active;
        save(&env, &pact);
        bump_instance(&env);
        PactMatched {
            id: pact.id,
            taker,
            start: pact.start,
        }
        .publish(&env);
        pact.id
    }

    pub fn settle(env: Env, id: u64) -> u32 {
        require_not_paused(&env);
        let mut p = load(&env, id);
        if p.status != Status::Active {
            panic_with_error!(&env, Error::NotActive);
        }
        let now = env.ledger().timestamp();
        let decimals = oracle(&env).decimals();
        let t = token(&env);
        let me = env.current_contract_address();
        let taker = p.taker.clone().unwrap();
        let (buyer_is_maker, buyer, seller) = match p.maker_side {
            Side::BuyUsd => (true, p.maker.clone(), taker.clone()),
            Side::SellUsd => (false, taker.clone(), p.maker.clone()),
        };

        let mut done = 0u32;
        while p.settled < p.periods {
            let fixing = p.start + (p.settled as u64 + 1) * p.period_secs;
            if fixing > now {
                break;
            }
            let price = fixing_price(&env, fixing);
            let raw = period_payout(p.notional, p.rate, price, decimals);

            let (buyer_col, seller_col) = if buyer_is_maker {
                (p.maker_collateral, p.taker_collateral)
            } else {
                (p.taker_collateral, p.maker_collateral)
            };
            let paid = if raw > 0 {
                let amt = raw.min(seller_col);
                if amt > 0 {
                    t.transfer(&me, &buyer, &amt);
                }
                amt
            } else if raw < 0 {
                let amt = (-raw).min(buyer_col);
                if amt > 0 {
                    t.transfer(&me, &seller, &amt);
                }
                -amt
            } else {
                0
            };
            let (buyer_col, seller_col) = (buyer_col + paid.min(0), seller_col - paid.max(0));
            if buyer_is_maker {
                p.maker_collateral = buyer_col;
                p.taker_collateral = seller_col;
            } else {
                p.taker_collateral = buyer_col;
                p.maker_collateral = seller_col;
            }

            p.settled += 1;
            done += 1;
            PeriodSettled {
                id,
                period: p.settled,
                price,
                payout: paid,
            }
            .publish(&env);

            if buyer_col == 0 || seller_col == 0 {
                break;
            }
        }

        if done == 0 {
            panic_with_error!(&env, Error::NothingDue);
        }
        if p.settled == p.periods || p.maker_collateral == 0 || p.taker_collateral == 0 {
            finish(&env, &mut p);
        }
        save(&env, &p);
        done
    }

    pub fn get_pact(env: Env, id: u64) -> Pact {
        load(&env, id)
    }

    pub fn count(env: Env) -> u64 {
        env.storage().instance().get(&Key::NextId).unwrap()
    }

    pub fn list(env: Env, from: u64, limit: u32) -> Vec<Pact> {
        let total: u64 = env.storage().instance().get(&Key::NextId).unwrap();
        let mut out = Vec::new(&env);
        let end = total.min(from + limit.min(MAX_PAGE) as u64);
        let mut i = from;
        while i < end {
            if let Some(p) = env.storage().persistent().get::<_, Pact>(&Key::Pact(i)) {
                out.push_back(p);
            }
            i += 1;
        }
        out
    }

    pub fn spot(env: Env) -> (i128, u64) {
        let o = oracle(&env);
        let d = o.decimals();
        match o.lastprice(&oracle_asset(&env)) {
            Some(p) => (10i128.pow(RATE_DECIMALS + d) / p.price, p.timestamp),
            None => panic_with_error!(&env, Error::NoPrice),
        }
    }

    pub fn config(env: Env) -> Config {
        cfg(&env)
    }

    pub fn token(env: Env) -> Address {
        env.storage().instance().get(&Key::Token).unwrap()
    }

    pub fn oracle(env: Env) -> Address {
        env.storage().instance().get(&Key::Oracle).unwrap()
    }

    pub fn paused(env: Env) -> bool {
        env.storage().instance().get(&Key::Paused).unwrap_or(false)
    }

    pub fn set_paused(env: Env, paused: bool) {
        admin(&env).require_auth();
        env.storage().instance().set(&Key::Paused, &paused);
        bump_instance(&env);
    }

    pub fn set_config(env: Env, config: Config) {
        admin(&env).require_auth();
        env.storage().instance().set(&Key::Config, &config);
        bump_instance(&env);
    }

    pub fn set_oracle(env: Env, oracle: Address, asset: Asset) {
        admin(&env).require_auth();
        env.storage().instance().set(&Key::Oracle, &oracle);
        env.storage().instance().set(&Key::OracleAsset, &asset);
        bump_instance(&env);
    }

    pub fn upgrade(env: Env, new_wasm_hash: BytesN<32>) {
        admin(&env).require_auth();
        env.deployer()
            .update_current_contract(ContractExecutable::Wasm(new_wasm_hash));
    }
}

#[cfg(test)]
mod test;
