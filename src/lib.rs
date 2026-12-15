mod host;
mod protocol;
#[cfg(test)]
mod tests;
mod withdrawal;

use host::*;
use protocol::*;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use url::Url;

wit_bindgen::generate!({ path: "wasm/bleskatm.wit", world: "bleskatm", generate_all });
type Result<T = Value> = std::result::Result<T, &'static str>;
struct Extension;

impl Guest for Extension {
    fn options(_: String) -> String {
        respond(Ok(
            json!({"wallets":wallets(),"providers":PROVIDERS,"currencies":serde_json::from_str::<Value>(FIAT).unwrap_or_default()}),
        ))
    }
    fn list_atms(input: String) -> String {
        route(input, list)
    }
    fn get_atm(input: String) -> String {
        route(input, |v| {
            Ok(get::<Device>("devices", key(&v, "device")?)?.view())
        })
    }
    fn create_atm(input: String) -> String {
        route(input, |v| save(v, false))
    }
    fn update_atm(input: String) -> String {
        route(input, |v| save(v, true))
    }
    fn delete_atm(input: String) -> String {
        route(input, |v| {
            let id = key(&v, "device")?;
            transaction(|tx| {
                get_in::<Device>("devices", id, Some(tx))?;
                remove("devices", id, tx)
            })?;
            Ok(json!({"success":true}))
        })
    }
    fn provision(input: String) -> String {
        let data = parse(&input).and_then(|v| get::<Device>("devices", key(&v, "device")?));
        match data {
            Ok(d) => http(200, "text/plain", json!(d.conf())),
            Err(_) => http(404, "text/plain", json!("Device not found.")),
        }
    }
    fn quote(input: String) -> String {
        lnurl(input, withdrawal::quote)
    }
    fn withdraw(input: String) -> String {
        lnurl(input, withdrawal::submit)
    }
    fn history(input: String) -> String {
        route(input, withdrawal::history)
    }
    fn refresh(input: String) -> String {
        route(input, withdrawal::refresh)
    }
    fn recover(_: String) -> String {
        respond(withdrawal::recover())
    }
}
export!(Extension);

#[derive(Serialize, Deserialize, PartialEq)]
struct Device {
    id: String,
    secret: String,
    wallet: String,
    name: String,
    fiat_currency: String,
    exchange_rate_provider: String,
    fee: String,
    origin: String,
}

impl Device {
    fn view(&self) -> Value {
        json!({"id":self.id,"api_key_id":self.id,"wallet":self.wallet,"name":self.name,
            "fiat_currency":self.fiat_currency,"exchange_rate_provider":self.exchange_rate_provider,
            "fee":self.fee,"api_key_encoding":"hex"})
    }
    fn conf(&self) -> String {
        format!(
            "apiKey.id={}\napiKey.key={}\napiKey.encoding=hex\nfiatCurrency={}\ncallbackUrl={}/api/v1/ext/bleskatm/u\nshorten=true",
            self.id, self.secret, self.fiat_currency, self.origin
        )
    }
    fn rate(&self) -> Result<u128> {
        use lnbits::extension::host as wit;
        let request = wit::HttpInput {
            method: "GET".into(),
            url: endpoint(&self.exchange_rate_provider, &self.fiat_currency)?,
            headers: vec![],
            body: None,
            response_encoding: None,
        };
        let response = wit::http_request(&request);
        if response.status_code != 200 {
            return Err("Exchange rate unavailable.");
        }
        let data =
            serde_json::from_str(&response.body).map_err(|_| "Invalid exchange rate response.")?;
        parse_rate(&self.exchange_rate_provider, &self.fiat_currency, data)
    }
}

fn save(v: Value, editing: bool) -> Result {
    let wallet = key(&v, "wallet")?;
    let name = key(&v, "name")?.trim();
    if name.is_empty() || name.len() > 120 || name.chars().any(char::is_control) {
        return Err("Invalid device name.");
    }
    if !wallets().iter().any(|w| w["value"] == wallet) {
        return Err("Choose an owned Lightning wallet.");
    }
    let origin = key(&v, "origin")?;
    validate_origin(origin)?;
    let fee = text(&v["fee"]);
    fee_units(&fee)?;
    let (id, secret) = if editing {
        let d: Device = get("devices", key(&v, "device")?)?;
        if d.wallet != wallet {
            return Err("Cannot transfer an existing key to another wallet.");
        }
        (d.id, d.secret)
    } else {
        (secret().chars().take(16).collect(), secret())
    };
    let atm = Device {
        id,
        secret,
        wallet: wallet.into(),
        name: name.into(),
        fiat_currency: key(&v, "fiat_currency")?.into(),
        exchange_rate_provider: key(&v, "exchange_rate_provider")?.into(),
        fee,
        origin: origin.into(),
    };
    atm.rate()?;
    ensure_job()?;
    transaction(|tx| {
        if editing {
            let previous: Device = get_in("devices", &atm.id, Some(tx))?;
            if previous.wallet != atm.wallet || previous.secret != atm.secret {
                return Err("Device changed.");
            }
        } else if exists_in("devices", &atm.id, Some(tx)) {
            return Err("Duplicate device.");
        }
        set_in("devices", &atm, Some(tx))
    })?;
    Ok(atm.view())
}
fn validate_origin(origin: &str) -> Result<()> {
    let invalid = "Use the HTTPS origin of the LNbits server.";
    let u = Url::parse(origin).map_err(|_| invalid)?;
    if u.origin().ascii_serialization() != origin
        || !(u.scheme() == "https"
            || (u.scheme() == "http"
                && matches!(u.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"))))
    {
        return Err(invalid);
    }
    Ok(())
}
fn list(v: Value) -> Result {
    let filter = if let Some(wallet) = v["wallet"].as_str().filter(|_| v["allWallets"] != "true") {
        json!({"wallet":wallet})
    } else {
        json!({})
    };
    let p = page(
        "devices",
        filter,
        &v,
        &["id", "name", "fiat_currency", "exchange_rate_provider"],
        None,
    )?;
    let devices: Vec<Device> =
        serde_json::from_value(p["data"].clone()).map_err(|_| "Invalid stored device.")?;
    Ok(json!({"data":devices.iter().map(Device::view).collect::<Vec<_>>(),"total":p["total"]}))
}
fn parse(input: &str) -> Result {
    serde_json::from_str(input).map_err(|_| "Invalid input.")
}
fn route(input: String, f: fn(Value) -> Result) -> String {
    respond(parse(&input).and_then(f))
}
fn respond(result: Result) -> String {
    match result {
        Ok(v) => json!({"ok":true,"data":v}),
        Err(e) => json!({"ok":false,"error":e}),
    }
    .to_string()
}
fn http(status: u16, mime: &str, body: Value) -> String {
    json!({"status":status,"headers":{"Content-Type":mime,"Cache-Control":"no-store"},"body":body})
        .to_string()
}
fn lnurl(input: String, f: fn(Value) -> Result) -> String {
    http(
        200,
        "application/json",
        parse(&input)
            .and_then(f)
            .unwrap_or_else(|e| json!({"status":"ERROR","reason":e})),
    )
}
