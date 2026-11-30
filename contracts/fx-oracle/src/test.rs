extern crate std;

use super::*;
use soroban_sdk::{testutils::Address as _, testutils::Ledger, vec, BytesN, Env};

fn setup() -> (Env, FxOracleClient<'static>, Asset) {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(10_000);
    let admin = Address::generate(&env);
    let pen = Asset::Other(Symbol::new(&env, "PEN"));
    let id = env.register(
        FxOracle,
        (
            admin,
            Asset::Other(Symbol::new(&env, "USD")),
            vec![&env, pen.clone()],
            14u32,
            60u32,
        ),
    );
    let client = FxOracleClient::new(&env, &id);
    (env, client, pen)
}

#[test]
fn set_and_read_prices() {
    let (env, o, pen) = setup();
    assert_eq!(o.lastprice(&pen), None);

    o.set_price(&pen, &27_000_000_000_000, &9_930);
    o.set_price(&pen, &27_100_000_000_000, &9_990);

    let last = o.lastprice(&pen).unwrap();
    assert_eq!(last.timestamp, 9_960);
    assert_eq!(last.price, 27_100_000_000_000);

    let at = o.price(&pen, &9_905).unwrap();
    assert_eq!(at.timestamp, 9_900);
    assert_eq!(at.price, 27_000_000_000_000);

    assert_eq!(o.prices(&pen, &5).unwrap().len(), 2);
    assert_eq!(o.price(&pen, &1_000), None);
    let _ = env;
}

#[test]
fn older_price_does_not_move_last() {
    let (_env, o, pen) = setup();
    o.set_price(&pen, &2, &9_990);
    o.set_price(&pen, &1, &9_000);
    assert_eq!(o.lastprice(&pen).unwrap().price, 2);
}

#[test]
fn rejects_future_and_unknown() {
    let (env, o, pen) = setup();
    assert!(o.try_set_price(&pen, &1, &20_000).is_err());
    assert!(o.try_set_price(&pen, &0, &9_000).is_err());
    let eur = Asset::Other(Symbol::new(&env, "EUR"));
    assert!(o.try_set_price(&eur, &1, &9_000).is_err());
}

#[test]
fn override_roundtrip() {
    let (_env, o, pen) = setup();
    o.set_override(&pen, &Some(25));
    assert_eq!(o.get_override(&pen), Some(25));
    o.set_override(&pen, &None);
    assert_eq!(o.get_override(&pen), None);
}

#[test]
fn upgrade_requires_admin() {
    let (env, o, _pen) = setup();
    env.set_auths(&[]);
    assert!(o.try_upgrade(&BytesN::from_array(&env, &[0u8; 32])).is_err());
}
