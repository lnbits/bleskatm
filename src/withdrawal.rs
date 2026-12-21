use crate::{
    Device, Result,
    host::*,
    lnbits::extension::{host as wit, utils_lightning as lightning},
    protocol::*,
};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

#[derive(Serialize, Deserialize, PartialEq)]
struct Claim {
    id: String,
    device: String,
    wallet: String,
    nonce: String,
    fingerprint: String,
    description: String,
    min_msat: u64,
    max_msat: u64,
    status: String,
    payment: String,
    checking: String,
    amount: u64,
    checked_at: u64,
}

pub fn quote(v: Value) -> Result {
    let device: Device = get("devices", key(&v, "id")?)?;
    let signed = Signed::verify(&v, &device.id, &device.secret, &device.fiat_currency)?;
    let id = digest(&signed.secret);
    if exists_in("nonces", &signed.nonce, None) {
        return get::<Claim>("claims", &id)?.info(&device, &signed);
    }
    let rate = if signed.fiat {
        Some(device.rate()?)
    } else {
        None
    };
    let (min_msat, max_msat) = signed.limits(rate, &device.fee)?;
    // First valid scan fixes both rate and fee. A changed signature for the
    // same device nonce cannot mint a second withdrawal.
    let claim = transaction(|tx| {
        let current: Device = get_in("devices", &device.id, Some(tx))?;
        if current != device {
            return Err("Device changed. Scan again.");
        }
        if exists_in("nonces", &signed.nonce, Some(tx)) {
            return get_in("claims", &id, Some(tx));
        }
        let claim = Claim {
            id: id.clone(),
            device: device.id.clone(),
            wallet: device.wallet.clone(),
            nonce: signed.nonce.clone(),
            fingerprint: digest(&device.secret),
            description: signed.description.clone(),
            min_msat,
            max_msat,
            status: "ready".into(),
            payment: String::new(),
            checking: String::new(),
            amount: 0,
            checked_at: 0,
        };
        set_in("nonces", &json!({"id":signed.nonce,"claim":id}), Some(tx))?;
        set_in("claims", &claim, Some(tx))?;
        Ok(claim)
    })?;
    claim.info(&device, &signed)
}

pub fn submit(v: Value) -> Result {
    let id = key(&v, "claim")?;
    if digest(key(&v, "k1")?) != id {
        return Err("Invalid withdrawal.");
    }
    let invoice = v["pr"]
        .as_str()
        .filter(|s| !s.is_empty() && s.len() <= 8192 && !s.contains(','))
        .ok_or("Expected one invoice.")?;
    let pr = lightning::Bolt11Request {
        bolt11: invoice.into(),
    };
    if !lightning::validate_invoice(&pr).valid
        || lightning::invoice_expiry(&pr)
            .expires_at
            .is_none_or(|t| t <= now())
    {
        return Err("Invalid or expired invoice.");
    }
    let amount = lightning::invoice_amount_msat(&pr)
        .amount_msat
        .ok_or("Amount required.")?;
    let hash = lightning::invoice_payment_hash(&pr).payment_hash;
    let pending = transaction(|tx| {
        let mut c: Claim = get_in("claims", id, Some(tx))?;
        let device: Device = get_in("devices", &c.device, Some(tx))?;
        c.verify_device(&device)?;
        if exists_in("receipts", &hash, Some(tx)) {
            return Err("Invoice already reserved.");
        }
        c.reserve(&hash, amount)?;
        set_in("receipts", &json!({"id":hash,"claim":id}), Some(tx))?;
        set_in("claims", &c, Some(tx))?;
        Ok(c)
    })?;
    let result = wit::pay_invoice(&wit::PayInvoiceRequest {
        wallet_id: pending.wallet.clone(),
        payment_request: invoice.into(),
        max_sat: Some(amount.div_ceil(1000)),
        description: "Bleskomat withdrawal".into(),
        extra: vec![("device".into(), pending.device.clone())],
    });
    let status = change(&pending, |c, tx| {
        if result.ok {
            c.observe(
                &Observation {
                    hash: result.payment_hash.as_deref().unwrap_or_default(),
                    checking: result.checking_id.as_deref().unwrap_or_default(),
                    amount: result.amount_msat,
                    pending: result.pending,
                    success: result.success,
                    status: result.status.as_deref().unwrap_or_default(),
                },
                true,
            )?;
        } else if grant_denied(&result) {
            // These specific errors are produced by the pinned grant check
            // before a payment is submitted. Every ambiguous failure stays held.
            remove("receipts", &hash, tx)?;
            c.status = "ready".into();
            c.amount = 0;
            c.payment.clear();
        }
        Ok(())
    })?;
    match status.status.as_str() {
        "paid" => Ok(json!({"status":"OK"})),
        "ready" => Err("The ATM wallet did not authorize this payment."),
        "failed" => Err("Payment failed. Supply a fresh invoice."),
        _ => Err("Payment pending. Contact the ATM operator before retrying."),
    }
}

pub fn history(v: Value) -> Result {
    let page = page("claims", json!({}), &v, &["id", "status", "device"], None)?;
    let claims: Vec<Claim> =
        serde_json::from_value(page["data"].clone()).map_err(|_| "Invalid withdrawal history.")?;
    Ok(json!({"data":claims.iter().map(Claim::view).collect::<Vec<_>>(),"total":page["total"]}))
}
pub fn refresh(v: Value) -> Result {
    let c: Claim = get("claims", key(&v, "claim")?)?;
    Ok(check(c)?.view())
}
pub fn recover() -> Result {
    let page = page(
        "claims",
        json!({"status":"pending"}),
        &json!({"limit":5,"sortby":"checked_at"}),
        &["checked_at"],
        None,
    )?;
    let claims: Vec<Claim> =
        serde_json::from_value(page["data"].clone()).map_err(|_| "Invalid pending withdrawals.")?;
    for c in claims {
        check(c)?;
    }
    Ok(json!({"success":true}))
}

#[derive(Clone, Copy)]
struct Observation<'a> {
    hash: &'a str,
    checking: &'a str,
    amount: u64,
    pending: bool,
    success: bool,
    status: &'a str,
}
impl Claim {
    fn verify_device(&self, device: &Device) -> Result<()> {
        if self.device != device.id
            || self.wallet != device.wallet
            || self.fingerprint != digest(&device.secret)
        {
            return Err("Device revoked.");
        }
        Ok(())
    }
    fn info(&self, d: &Device, s: &Signed) -> Result {
        self.verify_device(d)?;
        if self.id != digest(&s.secret) || self.nonce != s.nonce {
            return Err("Nonce already claimed.");
        }
        if !matches!(self.status.as_str(), "ready" | "failed") {
            return Err("Withdrawal already pending or used.");
        }
        Ok(
            json!({"tag":"withdrawRequest","callback":format!("{}/api/v1/ext/bleskatm/c/{}",d.origin,self.id),
            "k1":s.secret,"defaultDescription":self.description,"minWithdrawable":self.min_msat,"maxWithdrawable":self.max_msat}),
        )
    }
    fn reserve(&mut self, hash: &str, amount: u64) -> Result<()> {
        if !matches!(self.status.as_str(), "ready" | "failed") {
            return Err("Withdrawal already pending or used.");
        }
        if !(self.min_msat..=self.max_msat).contains(&amount) || amount == 0 || hash.len() != 64 {
            return Err("Invoice amount outside the withdrawal range.");
        }
        self.payment = hash.into();
        self.checking.clear();
        self.status = "pending".into();
        self.amount = amount;
        Ok(())
    }
    fn observe(&mut self, p: &Observation<'_>, submitted: bool) -> Result<()> {
        if self.status != "pending"
            || p.hash != self.payment
            || p.amount != self.amount
            || p.checking.is_empty()
            || (!submitted && self.checking != p.checking)
        {
            return Err("Payment identity not confirmed.");
        }
        self.checking = p.checking.into();
        if !p.pending {
            if p.success && p.status == "success" {
                self.status = "paid".into();
            }
            if !p.success && p.status == "failed" {
                self.status = "failed".into();
            }
        }
        Ok(())
    }
    fn view(&self) -> Value {
        json!({"id":self.id,"device":self.device,"status":self.status,"amount_msat":self.amount,
            "can_refresh":self.status=="pending" && !self.checking.is_empty()})
    }
}
fn check(c: Claim) -> Result<Claim> {
    if c.status != "pending" {
        return Ok(c);
    }
    let checked = now();
    let current = change(&c, |record, _| {
        record.checked_at = checked;
        Ok(())
    })?;
    if current.checking.is_empty() {
        return Ok(current);
    }
    // refresh_payment returns absolute amounts and may find an incoming record
    // by hash. Trust only a checking ID returned by this outgoing submission.
    let p = wit::refresh_payment(&wit::RefreshPaymentRequest {
        wallet_id: current.wallet.clone(),
        checking_id: current.checking.clone(),
    });
    change(&current, |record, _| {
        record.observe(
            &Observation {
                hash: &p.payment_hash,
                checking: &p.checking_id,
                amount: p.amount_msat,
                pending: p.pending,
                success: p.success,
                status: &p.status,
            },
            false,
        )
    })
}
fn change(saved: &Claim, op: impl FnOnce(&mut Claim, &str) -> Result<()>) -> Result<Claim> {
    transaction(|tx| {
        let mut c: Claim = get_in("claims", &saved.id, Some(tx))?;
        if &c != saved {
            return Err("Withdrawal changed.");
        }
        op(&mut c, tx)?;
        set_in("claims", &c, Some(tx))?;
        Ok(c)
    })
}
fn grant_denied(p: &wit::PayResponse) -> bool {
    !p.ok
        && !p.pending
        && !p.success
        && p.payment_hash.is_none()
        && p.checking_id.is_none()
        && p.payment_request.is_none()
        && p.status.is_none()
        && p.amount_msat == 0
        && p.fee_msat == 0
        && matches!(
            p.error.as_deref(),
            Some(
                "missing background payment grant"
                    | "missing wallet background grant"
                    | "background grant disabled"
                    | "payment exceeds max amount"
                    | "Background payment destination not allowed."
                    | "Background payments to the same wallet are not allowed."
                    | "Could not validate background payment destination."
                    | "external destination not allowed"
                    | "destination wallet is not owned by user"
            )
        )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn destination_denials_require_no_evidence_of_dispatch() {
        for reason in [
            "Background payment destination not allowed.",
            "Background payments to the same wallet are not allowed.",
            "Could not validate background payment destination.",
        ] {
            let mut p = wit::PayResponse {
                ok: false,
                error: Some(reason.into()),
                checking_id: None,
                payment_hash: None,
                status: None,
                amount_msat: 0,
                fee_msat: 0,
                pending: false,
                success: false,
                payment_request: None,
            };
            assert!(grant_denied(&p));
            p.pending = true;
            assert!(!grant_denied(&p));
            p.pending = false;
            p.payment_hash = Some("ab".repeat(32));
            assert!(!grant_denied(&p));
            p.payment_hash = None;
            p.error = Some(format!("Payment failed: {reason}"));
            assert!(!grant_denied(&p));
            p.error = Some("timeout".into());
            assert!(!grant_denied(&p));
        }
    }

    fn claim() -> Claim {
        Claim {
            id: "test".into(),
            device: "terminal".into(),
            wallet: "test".into(),
            nonce: "nonce".into(),
            fingerprint: "test".into(),
            description: String::new(),
            min_msat: 10,
            max_msat: 20,
            status: "ready".into(),
            payment: String::new(),
            checking: String::new(),
            amount: 0,
            checked_at: 0,
        }
    }
    #[test]
    fn one_use_and_recovery() {
        let mut c = claim();
        let hash = "a".repeat(64);
        for amount in [0, 9, 21, u64::MAX] {
            assert!(c.reserve(&hash, amount).is_err());
        }
        c.reserve(&hash, 20).unwrap();
        assert!(c.reserve(&hash, 20).is_err());
        let mut p = Observation {
            hash: &hash,
            checking: "out",
            amount: 20,
            pending: true,
            success: false,
            status: "pending",
        };
        assert!(c.observe(&p, false).is_err());
        c.observe(&p, true).unwrap();
        let mut c: Claim = serde_json::from_value(json!(c)).unwrap();
        p.pending = false;
        p.success = true;
        p.status = "success";
        for bad in [
            Observation { hash: "bad", ..p },
            Observation {
                checking: "in",
                ..p
            },
            Observation { amount: 10, ..p },
        ] {
            assert!(c.observe(&bad, false).is_err());
        }
        c.observe(&p, false).unwrap();
        assert_eq!(c.status, "paid");
        assert!(c.observe(&p, false).is_err());
        assert!(c.reserve(&hash, 20).is_err());
        assert!(!c.view().to_string().contains(&hash));
    }
    #[test]
    fn only_confirmed_failure_reopens() {
        let mut c = claim();
        let hash = "a".repeat(64);
        c.reserve(&hash, 10).unwrap();
        let mut p = Observation {
            hash: &hash,
            checking: "out",
            amount: 10,
            pending: false,
            success: false,
            status: "unknown",
        };
        c.observe(&p, true).unwrap();
        assert!(c.reserve(&hash, 10).is_err());
        p.status = "failed";
        c.observe(&p, false).unwrap();
        c.reserve(&"b".repeat(64), 10).unwrap();
        assert!(c.checking.is_empty());
    }
}
