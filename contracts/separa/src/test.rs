extern crate std;

use super::*;
use fx_oracle::{Asset as OAsset, FxOracle, FxOracleClient};
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    vec, Env, Symbol,
};

const U: i128 = 10_000_000;
const DEC: u32 = 14;
const RES: u64 = 60;
const PERIOD: u64 = 120;
const T0: u64 = 1_000_020;

fn p(pen_per_usd: f64) -> i128 {
    (1e14 / pen_per_usd).round() as i128
}

fn k(rate: f64) -> i128 {
    (rate * 1e7).round() as i128
}

struct T {
    env: Env,
    sep: SeparaClient<'static>,
    oracle: FxOracleClient<'static>,
    usdc: TokenClient<'static>,
    pen: OAsset,
    maria: Address,
    juan: Address,
}

fn setup() -> T {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(T0);
    let admin = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let usdc = TokenClient::new(&env, &sac.address());
    let mint = StellarAssetClient::new(&env, &sac.address());

    let pen = OAsset::Other(Symbol::new(&env, "PEN"));
    let oid = env.register(
        FxOracle,
        (
            admin.clone(),
            OAsset::Other(Symbol::new(&env, "USD")),
            vec![&env, pen.clone()],
            DEC,
            RES as u32,
        ),
    );
    let oracle = FxOracleClient::new(&env, &oid);

    let config = Config {
        min_collateral_bps: 1_000,
        min_period_secs: 60,
        max_periods: 24,
        max_staleness: 600,
        twap_records: 1,
        offer_ttl_secs: 3_600,
    };
    let sid = env.register(
        Separa,
        (
            admin,
            sac.address(),
            oid,
            Asset::Other(Symbol::new(&env, "PEN")),
            config,
        ),
    );
    let sep = SeparaClient::new(&env, &sid);

    let maria = Address::generate(&env);
    let juan = Address::generate(&env);
    mint.mint(&maria, &(1_000 * U));
    mint.mint(&juan, &(1_000 * U));

    T {
        env,
        sep,
        oracle,
        usdc,
        pen,
        maria,
        juan,
    }
}

impl T {
    fn price_at(&self, ts: u64, pen_per_usd: f64) {
        if ts > self.env.ledger().timestamp() {
            self.go(ts);
        }
        self.oracle.set_price(&self.pen, &p(pen_per_usd), &ts);
    }
    fn go(&self, ts: u64) {
        self.env.ledger().set_timestamp(ts);
    }
    fn pact(&self, periods: u32, collateral: i128) -> u64 {
        let id = self.sep.create_offer(
            &self.maria,
            &Side::SellUsd,
            &k(3.70),
            &(1_000 * U),
            &periods,
            &PERIOD,
            &collateral,
        );
        self.sep.take_offer(&self.juan, &id);
        id
    }
    fn total(&self) -> i128 {
        self.usdc.balance(&self.maria)
            + self.usdc.balance(&self.juan)
            + self.usdc.balance(&self.sep.address)
    }
}

#[test]
fn payout_formula_matches_doc_example() {
    assert!(period_payout(1_000 * U, k(3.70), p(3.70), DEC).abs() < 10);
    let up = period_payout(1_000 * U, k(3.70), p(4.00), DEC);
    assert!((up - 75 * U).abs() < 10, "{up}");
    let down = period_payout(1_000 * U, k(3.70), p(3.60), DEC);
    assert!((down + 277_777_777).abs() < 10, "{down}");
}

#[test]
fn full_flow_three_periods() {
    let t = setup();
    let id = t.pact(3, 150 * U);
    let total = t.total();
    assert_eq!(t.usdc.balance(&t.sep.address), 300 * U);

    t.price_at(T0 + PERIOD, 3.70);
    t.price_at(T0 + 2 * PERIOD, 3.60);
    t.price_at(T0 + 3 * PERIOD, 4.00);

    t.go(T0 + PERIOD - 1);
    assert!(t.sep.try_settle(&id).is_err());

    t.go(T0 + PERIOD);
    assert_eq!(t.sep.settle(&id), 1);
    let pact = t.sep.get_pact(&id);
    assert!((pact.maker_collateral - 150 * U).abs() < 10);
    assert!((pact.taker_collateral - 150 * U).abs() < 10);

    assert!(t.sep.try_settle(&id).is_err());

    t.go(T0 + 3 * PERIOD + 30);
    assert_eq!(t.sep.settle(&id), 2);
    let pact = t.sep.get_pact(&id);
    assert_eq!(pact.status, Status::Finished);
    assert_eq!(pact.settled, 3);
    assert_eq!(t.usdc.balance(&t.sep.address), 0);

    let m = t.usdc.balance(&t.maria) - 1_000 * U;
    let j = t.usdc.balance(&t.juan) - 1_000 * U;
    assert!((j - 472_222_223).abs() < 20, "{j}");
    assert_eq!(m + j, 0);
    assert_eq!(t.total(), total);
}

#[test]
fn loss_capped_at_collateral_and_finishes_early() {
    let t = setup();
    let id = t.pact(3, 100 * U);
    t.price_at(T0 + PERIOD, 5.00);
    t.go(T0 + PERIOD);
    t.sep.settle(&id);
    let pact = t.sep.get_pact(&id);
    assert_eq!(pact.status, Status::Finished);
    assert_eq!(pact.settled, 1);
    assert_eq!(t.usdc.balance(&t.juan), 1_100 * U);
    assert_eq!(t.usdc.balance(&t.maria), 900 * U);
    assert_eq!(t.usdc.balance(&t.sep.address), 0);
}

fn pact_12_at(spot: f64, collateral: i128) -> (T, u64) {
    let t = setup();
    let mint = StellarAssetClient::new(&t.env, &t.usdc.address);
    mint.mint(&t.maria, &(2_000 * U));
    mint.mint(&t.juan, &(2_000 * U));
    let id = t.pact(12, collateral);
    for i in 1..=12u64 {
        if t.sep.get_pact(&id).status != Status::Active {
            break;
        }
        t.price_at(T0 + i * PERIOD, spot);
        assert_eq!(t.sep.settle(&id), 1);
    }
    (t, id)
}

#[test]
fn coverage_collateral_lasts_the_whole_term() {
    let (t, id) = pact_12_at(4.44, 3_000 * U);
    let pact = t.sep.get_pact(&id);
    assert_eq!((pact.status, pact.settled), (Status::Finished, 12));
    let juan_gain = t.usdc.balance(&t.juan) - 3_000 * U;
    assert!((juan_gain - 2_000 * U).abs() < U / 100, "{juan_gain}");
    assert_eq!(
        t.usdc.balance(&t.maria) + t.usdc.balance(&t.juan),
        6_000 * U
    );

    let (t, id) = pact_12_at(2.96, 3_000 * U);
    let pact = t.sep.get_pact(&id);
    assert_eq!((pact.status, pact.settled), (Status::Finished, 12));
    assert_eq!(t.usdc.balance(&t.sep.address), 0);

    let (t, id) = pact_12_at(4.44, 900 * U);
    let pact = t.sep.get_pact(&id);
    assert_eq!((pact.status, pact.settled), (Status::Finished, 6));
}

#[test]
fn maker_buy_side_receives_when_dollar_rises() {
    let t = setup();
    let id = t.sep.create_offer(
        &t.juan,
        &Side::BuyUsd,
        &k(3.70),
        &(1_000 * U),
        &1,
        &PERIOD,
        &(150 * U),
    );
    t.sep.take_offer(&t.maria, &id);
    t.price_at(T0 + PERIOD, 4.00);
    t.go(T0 + PERIOD);
    t.sep.settle(&id);
    assert!((t.usdc.balance(&t.juan) - 1_075 * U).abs() < 10);
    assert!((t.usdc.balance(&t.maria) - 925 * U).abs() < 10);
}

#[test]
fn no_price_reverts_and_can_retry() {
    let t = setup();
    let id = t.pact(1, 150 * U);
    t.go(T0 + PERIOD);
    assert!(t.sep.try_settle(&id).is_err());
    t.price_at(T0 + PERIOD, 4.00);
    assert_eq!(t.sep.settle(&id), 1);
}

#[test]
fn uses_last_valid_price_within_staleness() {
    let t = setup();
    let id = t.pact(1, 150 * U);
    t.price_at(T0 + PERIOD - 180, 4.00);
    t.go(T0 + PERIOD);
    t.sep.settle(&id);
    assert!((t.usdc.balance(&t.juan) - 1_075 * U).abs() < 10);
}

#[test]
fn rejects_stale_price() {
    let t = setup();
    let id = t.sep.create_offer(
        &t.maria,
        &Side::SellUsd,
        &k(3.70),
        &(1_000 * U),
        &1,
        &3_600,
        &(150 * U),
    );
    t.sep.take_offer(&t.juan, &id);
    t.price_at(T0 + 3_600 - 1_200, 4.00);
    t.go(T0 + 3_600);
    assert!(t.sep.try_settle(&id).is_err());
}

#[test]
fn ignores_prices_after_fixing() {
    let t = setup();
    let id = t.pact(1, 150 * U);
    t.price_at(T0 + PERIOD, 3.70);
    t.go(T0 + PERIOD + 600);
    t.price_at(T0 + PERIOD + 600, 5.00);
    t.sep.settle(&id);
    assert!((t.usdc.balance(&t.juan) - 1_000 * U).abs() < 10);
}

#[test]
fn twap_averages_records() {
    let t = setup();
    let mut c = t.sep.config();
    c.twap_records = 2;
    t.sep.set_config(&c);
    let id = t.pact(1, 150 * U);
    t.price_at(T0 + PERIOD - RES, 3.70);
    t.price_at(T0 + PERIOD, 4.00);
    t.go(T0 + PERIOD);
    t.sep.settle(&id);
    let got = t.usdc.balance(&t.juan) - 1_000 * U;
    let avg = (p(3.70) + p(4.00)) / 2;
    let expected = period_payout(1_000 * U, k(3.70), avg, DEC);
    assert_eq!(got, expected);
}

#[test]
fn spot_returns_pen_per_usd() {
    let t = setup();
    t.price_at(T0, 3.414);
    let (s, ts) = t.sep.spot();
    assert_eq!(ts, T0 - T0 % RES);
    assert!((s - k(3.414)).abs() < 10, "{s}");
}

#[test]
fn offer_validations() {
    let t = setup();
    let bad = |coll: i128, periods: u32, period: u64| {
        t.sep.try_create_offer(
            &t.maria,
            &Side::SellUsd,
            &k(3.70),
            &(1_000 * U),
            &periods,
            &period,
            &coll,
        )
    };
    assert!(bad(99 * U, 3, PERIOD).is_err());
    assert!(bad(150 * U, 0, PERIOD).is_err());
    assert!(bad(150 * U, 25, PERIOD).is_err());
    assert!(bad(150 * U, 3, 30).is_err());

    let id = t.sep.create_offer(
        &t.maria,
        &Side::SellUsd,
        &k(3.70),
        &(1_000 * U),
        &3,
        &PERIOD,
        &(150 * U),
    );
    assert!(t.sep.try_take_offer(&t.maria, &id).is_err());
    assert!(t.sep.try_cancel_offer(&t.juan, &id).is_err());
    t.sep.cancel_offer(&t.maria, &id);
    assert_eq!(t.usdc.balance(&t.maria), 1_000 * U);
    assert!(t.sep.try_take_offer(&t.juan, &id).is_err());
}

#[test]
fn offer_expires() {
    let t = setup();
    let id = t.sep.create_offer(
        &t.maria,
        &Side::SellUsd,
        &k(3.70),
        &(1_000 * U),
        &3,
        &PERIOD,
        &(150 * U),
    );
    t.go(T0 + 3_600);
    assert!(t.sep.try_take_offer(&t.juan, &id).is_err());
    t.sep.cancel_offer(&t.maria, &id);
    assert_eq!(t.usdc.balance(&t.maria), 1_000 * U);
}

#[test]
fn pause_blocks_new_offers_and_settle() {
    let t = setup();
    let id = t.pact(1, 150 * U);
    t.sep.set_paused(&true);
    t.price_at(T0 + PERIOD, 4.00);
    t.go(T0 + PERIOD);
    assert!(t.sep.try_settle(&id).is_err());
    t.sep.set_paused(&false);
    t.sep.settle(&id);
}

#[test]
fn list_pages() {
    let t = setup();
    t.pact(1, 150 * U);
    t.pact(1, 150 * U);
    assert_eq!(t.sep.count(), 2);
    assert_eq!(t.sep.list(&0, &10).len(), 2);
    assert_eq!(t.sep.list(&1, &10).len(), 1);
}
