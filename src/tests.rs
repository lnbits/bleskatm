use super::*;

fn fixture() -> Value {
    // Produced by dev/signer.cpp with the synthetic all-zero test key.
    json!({"f":"EUR","id":"aaaaaaaaaaaaaaaa","n":"4294967295","pd":"Café + / ~!",
        "pn":"1.25","px":"1.25","s":"0d4f375a1cf565d36541db3a395cc3e0f470c4d7f08d885aade9582a6e795ef3","t":"w"})
}
fn verify(v: &Value) -> Result<Signed> {
    Signed::verify(v, "aaaaaaaaaaaaaaaa", &"0".repeat(64), "EUR")
}
#[test]
fn cpp_firmware_signature_and_fee() {
    let v = fixture();
    let signed = verify(&v).unwrap();
    let rate = parse_rate("bitstamp", "EUR", json!({"last":"62500.0000000000"})).unwrap();
    assert_eq!(
        signed.limits(Some(rate), "2.50"),
        Ok((1_950_000, 1_950_000))
    );
    assert_eq!(
        signed.limits(Some(rate), "0.049999"),
        Ok((2_000_000, 2_000_000))
    );
    assert!(signed.limits(None, "0").is_err());
    let full = json!({"id":v["id"],"tag":"withdrawRequest","nonce":v["n"],"f":v["f"],"defaultDescription":v["pd"],"minWithdrawable":v["pn"],"maxWithdrawable":v["px"],"signature":v["s"]});
    assert_eq!(verify(&full).unwrap().secret, signed.secret);
}
#[test]
fn reject_tampering() {
    for k in [
        "s",
        "id",
        "n",
        "pd",
        "pn",
        "px",
        "t",
        "f",
        "nonce",
        "signature",
        "p",
        "tag",
        "k1",
    ] {
        let mut v = fixture();
        v[k] = json!("0");
        assert!(verify(&v).is_err());
    }
    assert!(Signed::verify(&fixture(), "aaaaaaaaaaaaaaaa", &"0".repeat(64), "USD").is_err());
    assert!(Signed::verify(&fixture(), "aaaaaaaaaaaaaaaa", &"1".repeat(64), "EUR").is_err());
}
#[test]
fn rate_and_currency_validation() {
    for s in ["-10", "1e4", "NaN", "100.0", "0.0000000000001", ""] {
        assert!(fee_units(s).is_err());
    }
    for s in ["-10", "0", "NaN", ""] {
        assert!(parse_rate("bitstamp", "EUR", json!({"last":s})).is_err())
    }
    assert!(parse_rate("coinbase", "EUR", json!({})).is_err());
    assert!(endpoint("http://example.org", "EUR").is_err());
    assert!(endpoint("coinbase", "USD&url=test").is_err());
    for name in PROVIDERS {
        assert!(endpoint(name, "EUR").unwrap().starts_with("https://"));
    }
}
#[test]
fn origins() {
    for base in [
        "https://example.test",
        "https://atm.test:123",
        "http://127.0.0.1:8080",
    ] {
        assert!(validate_origin(base).is_ok())
    }
    for base in [
        "file:///tmp",
        "https://u@a.test",
        "http://a.test",
        "https://x.test?q=1",
        "https://a.test\nshorten=false",
        "https://a.test/a",
    ] {
        assert!(validate_origin(base).is_err())
    }
}
#[test]
fn private_key_export_only() {
    let device = Device {
        id: "1234".into(),
        secret: "device-secret".into(),
        wallet: "test".into(),
        name: "ATM".into(),
        fiat_currency: "EUR".into(),
        exchange_rate_provider: "kraken".into(),
        fee: "1".into(),
        origin: "https://a.test".into(),
    };
    assert!(!device.view().to_string().contains(&device.secret));
    assert!(
        device
            .conf()
            .contains("apiKey.key=device-secret\napiKey.encoding=hex")
    );
    assert!(
        device
            .conf()
            .ends_with("callbackUrl=https://a.test/api/v1/ext/bleskatm/u\nshorten=true")
    );
}
