#![no_std]

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, panic_with_error, Address, BytesN,
    ContractExecutable, Env, Symbol, Vec,
};

const DAY_LEDGERS: u32 = 17_280;
const TTL_BUMP: u32 = 30 * DAY_LEDGERS;
const TTL_THRESHOLD: u32 = TTL_BUMP - DAY_LEDGERS;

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

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum OracleError {
    UnknownAsset = 1,
    InvalidPrice = 2,
    FutureTimestamp = 3,
}

#[contracttype]
#[derive(Clone)]
enum Key {
    Admin,
    Base,
    Assets,
    Decimals,
    Resolution,
    Last(Asset),
    Price(Asset, u64),
    Override(Asset),
}

#[contract]
pub struct FxOracle;

fn admin(env: &Env) -> Address {
    env.storage().instance().get(&Key::Admin).unwrap()
}

fn bump_instance(env: &Env) {
    env.storage().instance().extend_ttl(TTL_THRESHOLD, TTL_BUMP);
}

fn normalize(env: &Env, ts: u64) -> u64 {
    let res = resolution_secs(env);
    ts - ts % res
}

fn resolution_secs(env: &Env) -> u64 {
    env.storage()
        .instance()
        .get::<_, u32>(&Key::Resolution)
        .unwrap() as u64
}

fn require_asset(env: &Env, asset: &Asset) {
    let assets: Vec<Asset> = env.storage().instance().get(&Key::Assets).unwrap();
    if !assets.contains(asset) {
        panic_with_error!(env, OracleError::UnknownAsset);
    }
}

fn read_price(env: &Env, asset: &Asset, ts: u64) -> Option<PriceData> {
    let key = Key::Price(asset.clone(), ts);
    let price: Option<i128> = env.storage().persistent().get(&key);
    price.map(|price| PriceData {
        price,
        timestamp: ts,
    })
}

#[contractimpl]
impl FxOracle {
    pub fn __constructor(
        env: Env,
        admin: Address,
        base: Asset,
        assets: Vec<Asset>,
        decimals: u32,
        resolution: u32,
    ) {
        let s = env.storage().instance();
        s.set(&Key::Admin, &admin);
        s.set(&Key::Base, &base);
        s.set(&Key::Assets, &assets);
        s.set(&Key::Decimals, &decimals);
        s.set(&Key::Resolution, &resolution);
        bump_instance(&env);
    }

    pub fn base(env: Env) -> Asset {
        env.storage().instance().get(&Key::Base).unwrap()
    }

    pub fn assets(env: Env) -> Vec<Asset> {
        env.storage().instance().get(&Key::Assets).unwrap()
    }

    pub fn decimals(env: Env) -> u32 {
        env.storage().instance().get(&Key::Decimals).unwrap()
    }

    pub fn resolution(env: Env) -> u32 {
        env.storage().instance().get(&Key::Resolution).unwrap()
    }

    pub fn price(env: Env, asset: Asset, timestamp: u64) -> Option<PriceData> {
        read_price(&env, &asset, normalize(&env, timestamp))
    }

    pub fn lastprice(env: Env, asset: Asset) -> Option<PriceData> {
        let last: Option<u64> = env.storage().persistent().get(&Key::Last(asset.clone()));
        last.and_then(|ts| read_price(&env, &asset, ts))
    }

    pub fn prices(env: Env, asset: Asset, records: u32) -> Option<Vec<PriceData>> {
        let last: u64 = env.storage().persistent().get(&Key::Last(asset.clone()))?;
        let res = resolution_secs(&env);
        let mut out = Vec::new(&env);
        let mut ts = last;
        for _ in 0..records {
            if let Some(p) = read_price(&env, &asset, ts) {
                out.push_back(p);
            }
            if ts < res {
                break;
            }
            ts -= res;
        }
        if out.is_empty() {
            None
        } else {
            Some(out)
        }
    }

    pub fn set_price(env: Env, asset: Asset, price: i128, timestamp: u64) {
        admin(&env).require_auth();
        require_asset(&env, &asset);
        if price <= 0 {
            panic_with_error!(&env, OracleError::InvalidPrice);
        }
        if timestamp > env.ledger().timestamp() {
            panic_with_error!(&env, OracleError::FutureTimestamp);
        }
        let ts = normalize(&env, timestamp);
        let pkey = Key::Price(asset.clone(), ts);
        env.storage().persistent().set(&pkey, &price);
        env.storage()
            .persistent()
            .extend_ttl(&pkey, TTL_THRESHOLD, TTL_BUMP);

        let lkey = Key::Last(asset);
        let last: u64 = env.storage().persistent().get(&lkey).unwrap_or(0);
        if ts >= last {
            env.storage().persistent().set(&lkey, &ts);
        }
        env.storage()
            .persistent()
            .extend_ttl(&lkey, TTL_THRESHOLD, TTL_BUMP);
        bump_instance(&env);
    }

    pub fn set_override(env: Env, asset: Asset, price: Option<i128>) {
        admin(&env).require_auth();
        require_asset(&env, &asset);
        let key = Key::Override(asset);
        match price {
            Some(p) if p > 0 => env.storage().instance().set(&key, &p),
            Some(_) => panic_with_error!(&env, OracleError::InvalidPrice),
            None => env.storage().instance().remove(&key),
        }
        bump_instance(&env);
    }

    pub fn get_override(env: Env, asset: Asset) -> Option<i128> {
        env.storage().instance().get(&Key::Override(asset))
    }

    pub fn admin(env: Env) -> Address {
        admin(&env)
    }

    pub fn upgrade(env: Env, new_wasm_hash: BytesN<32>) {
        admin(&env).require_auth();
        env.deployer()
            .update_current_contract(ContractExecutable::Wasm(new_wasm_hash));
    }
}

#[cfg(test)]
mod test;
