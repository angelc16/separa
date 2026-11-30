extern crate std;

use super::*;
use fx_oracle::{Asset as OAsset, FxOracle, FxOracleClient};
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    vec, BytesN, Env, Symbol,
};

const U: i128 = 10_000_000;
const DEC: u32 = 14;
const RES: u64 = 60;
const PERIOD: u64 = 120;
const T0: u64 = 1_000_800; // múltiplo de 60, 120 y 3600: el pacto arranca en T0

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
        self.sep.take_offer(&self.juan, &id, &(1_000 * U))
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
    t.sep.take_offer(&t.maria, &id, &(1_000 * U));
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
    t.sep.take_offer(&t.juan, &id, &(1_000 * U));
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
    assert!(t.sep.try_take_offer(&t.maria, &id, &(1_000 * U)).is_err());
    assert!(t.sep.try_cancel_offer(&t.juan, &id).is_err());
    t.sep.cancel_offer(&t.maria, &id);
    assert_eq!(t.usdc.balance(&t.maria), 1_000 * U);
    assert!(t.sep.try_take_offer(&t.juan, &id, &(1_000 * U)).is_err());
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
    assert!(t.sep.try_take_offer(&t.juan, &id, &(1_000 * U)).is_err());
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

#[test]
fn upgrade_requires_admin() {
    let t = setup();
    t.env.set_auths(&[]);
    let hash = BytesN::from_array(&t.env, &[0u8; 32]);
    assert!(t.sep.try_upgrade(&hash).is_err());
}

fn offer(t: &T, notional: i128, collateral: i128) -> u64 {
    t.sep.create_offer(
        &t.maria,
        &Side::SellUsd,
        &k(3.70),
        &notional,
        &3,
        &PERIOD,
        &collateral,
    )
}

#[test]
fn anyone_can_expire_offer_and_maker_gets_collateral() {
    let t = setup();
    let id = offer(&t, 1_000 * U, 150 * U);
    assert!(t.sep.try_expire_offer(&id).is_err());
    t.go(T0 + 3_600);
    t.env.set_auths(&[]);
    t.sep.expire_offer(&id);
    assert_eq!(t.usdc.balance(&t.maria), 1_000 * U);
    let pact = t.sep.get_pact(&id);
    assert_eq!((pact.status, pact.maker_collateral), (Status::Cancelled, 0));
    assert!(t.sep.try_expire_offer(&id).is_err());
}

#[test]
fn expire_offer_rejects_taken_offer() {
    let t = setup();
    let id = t.pact(1, 150 * U);
    t.go(T0 + 3_600);
    assert!(t.sep.try_expire_offer(&id).is_err());
}

#[test]
fn amounts_must_be_whole_lots() {
    let t = setup();
    assert!(t
        .sep
        .try_create_offer(&t.maria, &Side::SellUsd, &k(3.70), &(1_050 * U), &3, &PERIOD, &(150 * U))
        .is_err());
    let id = offer(&t, 1_000 * U, 150 * U);
    assert!(t.sep.try_take_offer(&t.juan, &id, &(250 * U)).is_err());
    assert!(t.sep.try_take_offer(&t.juan, &id, &0).is_err());
    assert!(t.sep.try_take_offer(&t.juan, &id, &(1_100 * U)).is_err());
}

#[test]
fn partial_fill_splits_offer_into_pacts() {
    let t = setup();
    let pedro = Address::generate(&t.env);
    StellarAssetClient::new(&t.env, &t.usdc.address).mint(&pedro, &(1_000 * U));
    let id = offer(&t, 1_000 * U, 150 * U);
    let total = t.total() + t.usdc.balance(&pedro);

    let a = t.sep.take_offer(&t.juan, &id, &(300 * U));
    assert_ne!(a, id);
    let pa = t.sep.get_pact(&a);
    assert_eq!(pa.status, Status::Active);
    assert_eq!((pa.notional, pa.collateral), (300 * U, 45 * U));
    assert_eq!((pa.maker_collateral, pa.taker_collateral), (45 * U, 45 * U));
    assert_eq!(pa.taker, Some(t.juan.clone()));
    assert_eq!((pa.rate, pa.periods, pa.period_secs), (k(3.70), 3, PERIOD));
    assert_eq!(t.usdc.balance(&t.juan), 955 * U);

    let rest = t.sep.get_pact(&id);
    assert_eq!(rest.status, Status::Open);
    assert_eq!((rest.notional, rest.collateral, rest.maker_collateral), (700 * U, 105 * U, 105 * U));

    let b = t.sep.take_offer(&pedro, &id, &(700 * U));
    assert_eq!(b, id);
    let pb = t.sep.get_pact(&b);
    assert_eq!(pb.status, Status::Active);
    assert_eq!((pb.notional, pb.taker_collateral), (700 * U, 105 * U));
    assert_eq!(t.usdc.balance(&t.sep.address), 300 * U);

    t.price_at(T0 + PERIOD, 4.00);
    t.go(T0 + PERIOD);
    t.sep.settle(&a);
    t.sep.settle(&b);
    let juan = t.usdc.balance(&t.juan) - 955 * U;
    let pedro_gain = t.usdc.balance(&pedro) - 895 * U;
    assert!((juan - 225 * U / 10).abs() < 10, "{juan}");
    assert!((pedro_gain - 525 * U / 10).abs() < 10, "{pedro_gain}");
    assert_eq!(t.total() + t.usdc.balance(&pedro), total);
}

#[test]
fn partial_fill_rounding_never_leaks_collateral() {
    let t = setup();
    let id = offer(&t, 700 * U, 100 * U + 1);
    let a = t.sep.take_offer(&t.juan, &id, &(100 * U));
    let rest = t.sep.get_pact(&id);
    let pa = t.sep.get_pact(&a);
    assert_eq!(pa.maker_collateral + rest.maker_collateral, 100 * U + 1);
    assert_eq!(t.usdc.balance(&t.sep.address), 100 * U + 1 + pa.taker_collateral);
}

#[test]
fn fixings_follow_a_shared_calendar() {
    let t = setup();
    t.go(T0 + 7);
    let a = t.pact(2, 150 * U);
    t.go(T0 + PERIOD - 1);
    let b = t.pact(2, 150 * U);
    assert_eq!(t.sep.get_pact(&a).start, T0 + PERIOD);
    assert_eq!(t.sep.get_pact(&b).start, T0 + PERIOD);

    t.go(T0 + PERIOD);
    let c = t.pact(2, 150 * U);
    assert_eq!(t.sep.get_pact(&c).start, T0 + PERIOD);

    t.price_at(T0 + 2 * PERIOD, 4.00);
    t.go(T0 + 2 * PERIOD);
    for id in [a, b, c] {
        assert_eq!(t.sep.settle(&id), 1);
    }
}

#[test]
fn demo_timing_fast_oracle_finds_old_price_within_budget() {
    // Demo: oráculo con resolución de 10 s y pagos cada 30 s. Con el latido del feeder (≤ 300 s)
    // el contrato tiene que recorrer ~30 buckets vacíos sin pasarse del presupuesto de Soroban.
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(T0);
    let admin = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let mint = StellarAssetClient::new(&env, &sac.address());
    let usdc = TokenClient::new(&env, &sac.address());
    let pen = OAsset::Other(Symbol::new(&env, "PEN"));
    let oid = env.register(
        FxOracle,
        (admin.clone(), OAsset::Other(Symbol::new(&env, "USD")), vec![&env, pen.clone()], DEC, 10u32),
    );
    let oracle = FxOracleClient::new(&env, &oid);
    let config = Config {
        min_collateral_bps: 1_000,
        min_period_secs: 30,
        max_periods: 36,
        max_staleness: 900,
        twap_records: 1,
        offer_ttl_secs: 86_400,
    };
    let sid = env.register(Separa, (admin, sac.address(), oid, Asset::Other(Symbol::new(&env, "PEN")), config));
    let sep = SeparaClient::new(&env, &sid);
    let (maria, juan) = (Address::generate(&env), Address::generate(&env));
    mint.mint(&maria, &(1_000 * U));
    mint.mint(&juan, &(1_000 * U));

    let id = sep.create_offer(&maria, &Side::SellUsd, &k(3.70), &(1_000 * U), &5, &30, &(150 * U));
    sep.take_offer(&juan, &id, &(1_000 * U));
    assert_eq!(sep.get_pact(&id).start, T0);
    oracle.set_price(&pen, &p(4.00), &(T0 + 30 - 300));
    env.ledger().set_timestamp(T0 + 30);
    env.cost_estimate().budget().reset_default();
    assert_eq!(sep.settle(&id), 1);
    assert!((usdc.balance(&juan) - 925 * U).abs() < 10);
}
