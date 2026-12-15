use crate::Result;
use hmac::{Hmac, Mac};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;

pub const PROVIDERS: [&str; 5] = ["bitfinex", "bitstamp", "coinbase", "coinmate", "kraken"];
pub const FIAT: &str = include_str!("../fiat_currencies.json");
pub const MAX_MSAT: u64 = 2_100_000_000_000_000_000;

pub struct Signed {
    pub nonce: String,
    pub secret: String,
    pub description: String,
    min: u128,
    max: u128,
    pub fiat: bool,
}

impl Signed {
    pub fn verify(input: &Value, id: &str, key: &str, currency: &str) -> Result<Self> {
        let map = input.as_object().ok_or("Missing parameters.")?;
        let short = map.contains_key("s");
        let mut canonical = BTreeMap::new();
        let mut signature = None;
        for (k, v) in map {
            let mut value = v.as_str().ok_or("Invalid query value.")?;
            let name = match k.as_str() {
                "s" if short => "signature",
                "n" if short => "nonce",
                "t" if short => "tag",
                "pn" if short => "minWithdrawable",
                "px" if short => "maxWithdrawable",
                "pd" if short => "defaultDescription",
                "id" | "f" | "tag" | "nonce" | "minWithdrawable" | "maxWithdrawable"
                | "defaultDescription" | "signature" => k,
                _ => return Err("Unexpected parameter."),
            };
            if name == "signature" {
                if signature.replace(value).is_some() {
                    return Err("Ambiguous signature.");
                }
                continue;
            }
            if short && name == "tag" && value == "w" {
                value = "withdrawRequest"
            }
            if value.len() > 512
                || value.chars().any(char::is_control)
                || canonical.insert(name, value).is_some()
            {
                return Err("Invalid or ambiguous parameter.");
            }
        }
        let signature = signature.ok_or("Missing signature.")?;
        let payload = canonical
            .iter()
            .map(|(k, v)| format!("{}={}", encode(k), encode(v)))
            .collect::<Vec<_>>()
            .join("&");
        // The firmware signs full names with JavaScript encodeURIComponent
        // escaping, then shortens the wire query. HMAC verification is constant time.
        let mut mac = Hmac::<Sha256>::new_from_slice(&decode(key)?).map_err(|_| "Invalid key.")?;
        mac.update(payload.as_bytes());
        mac.verify_slice(&decode(signature)?)
            .map_err(|_| "Invalid signature.")?;
        let field = |k| {
            canonical
                .get(k)
                .copied()
                .ok_or("Incomplete signed withdrawal.")
        };
        if field("id")? != id || field("tag")? != "withdrawRequest" {
            return Err("Invalid withdrawal.");
        }
        let nonce = field("nonce")?;
        if nonce.is_empty() || nonce.len() > 128 {
            return Err("Invalid nonce.");
        }
        let min = decimal(field("minWithdrawable")?)?;
        let max = decimal(field("maxWithdrawable")?)?;
        let fiat = canonical.contains_key("f");
        if min == 0 || max < min || (fiat && field("f")? != currency) {
            return Err("Invalid amount or currency.");
        }
        Ok(Self {
            nonce: digest(&format!("{id}:{nonce}")),
            secret: digest(&format!("{id}-{signature}")),
            description: field("defaultDescription")?.into(),
            min,
            max,
            fiat,
        })
    }

    pub fn limits(&self, rate: Option<u128>, fee: &str) -> Result<(u64, u64)> {
        let cut = fee_units(fee)?;
        let convert = |amount: u128| {
            let invalid = "Invalid withdrawal amount.";
            let value = if self.fiat {
                let sats = amount
                    .checked_mul(100_000_000)
                    .and_then(|v| v.checked_div(rate?))
                    .ok_or(invalid)?;
                let commission = sats.checked_mul(cut).ok_or(invalid)? / (100 * UNIT);
                (sats - commission).checked_mul(1000).ok_or(invalid)?
            } else {
                if !amount.is_multiple_of(UNIT) {
                    return Err("Whole millisatoshis required.");
                }
                amount / UNIT
            };
            u64::try_from(value)
                .ok()
                .filter(|v| (1..=MAX_MSAT).contains(v))
                .ok_or(invalid)
        };
        Ok((convert(self.min)?, convert(self.max)?))
    }
}

pub fn digest(text: &str) -> String {
    format!("{:x}", Sha256::digest(text.as_bytes()))
}
pub fn fee_units(s: &str) -> Result<u128> {
    let n = decimal(s)?;
    if n >= 100 * UNIT {
        return Err("Fee must be below 100 percent.");
    }
    Ok(n)
}

pub fn endpoint(provider: &str, currency: &str) -> Result<String> {
    if serde_json::from_str::<Value>(FIAT).map_err(|_| "Currency list unavailable.")?[currency]
        .is_null()
    {
        return Err("Unsupported currency.");
    }
    let code = currency.to_lowercase();
    Ok(match provider {
        "bitfinex" => format!("https://api.bitfinex.com/v1/pubticker/btc{code}"),
        "bitstamp" => format!("https://www.bitstamp.net/api/v2/ticker/btc{code}/"),
        "coinbase" => "https://api.coinbase.com/v2/exchange-rates?currency=BTC".into(),
        "coinmate" => format!("https://coinmate.io/api/ticker?currencyPair=BTC_{currency}"),
        "kraken" => format!("https://api.kraken.com/0/public/Ticker?pair=XBT{currency}"),
        _ => return Err("Unsupported provider."),
    })
}

pub fn parse_rate(provider: &str, currency: &str, data: Value) -> Result<u128> {
    let rate = match provider {
        "bitfinex" => &data["last_price"],
        "bitstamp" => &data["last"],
        "coinbase" => &data["data"]["rates"][currency],
        "coinmate" => &data["data"]["last"],
        "kraken" => &data["result"][format!("XXBTZ{currency}")]["c"][0],
        _ => return Err("Unsupported provider."),
    };
    let number = decimal(&text(rate))?;
    if number == 0 {
        return Err("Invalid rate.");
    }
    Ok(number)
}
pub fn text(v: &Value) -> String {
    v.as_str()
        .map(str::to_owned)
        .unwrap_or_else(|| v.to_string())
}

const UNIT: u128 = 1_000_000_000_000;
fn decimal(s: &str) -> Result<u128> {
    let invalid = "Invalid decimal amount.";
    let (a, b) = s.split_once('.').unwrap_or((s, ""));
    let b = b.trim_end_matches('0');
    if a.is_empty()
        || a.len() > 19
        || b.len() > 12
        || !a.bytes().chain(b.bytes()).all(|n| n.is_ascii_digit())
    {
        return Err(invalid);
    }
    format!("{a}{b:0<12}").parse().map_err(|_| invalid)
}
fn encode(value: &str) -> String {
    let mut result = String::new();
    for byte in value.bytes() {
        if byte.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&byte) {
            result.push(byte as char)
        } else {
            result.push_str(&format!("%{byte:02X}"))
        }
    }
    result
}
fn decode(s: &str) -> Result<[u8; 32]> {
    let invalid = "Invalid signature.";
    if s.len() != 64
        || !s
            .bytes()
            .all(|c| c.is_ascii_digit() || matches!(c, b'a'..=b'f'))
    {
        return Err(invalid);
    }
    let mut out = [0u8; 32];
    for (i, b) in out.iter_mut().enumerate() {
        *b = u8::from_str_radix(&s[i * 2..i * 2 + 2], 16).map_err(|_| invalid)?;
    }
    Ok(out)
}
