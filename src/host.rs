use crate::{
    Result,
    lnbits::extension::{host as wit, utils_lightning as lightning},
};
use serde::{Serialize, de::DeserializeOwned};
use serde_json::{Value, json};

pub fn now() -> u64 {
    wit::now().timestamp
}

pub fn get<T: DeserializeOwned>(table: &str, id: &str) -> Result<T> {
    get_in(table, id, None)
}

pub fn get_in<T: DeserializeOwned>(table: &str, id: &str, tx_id: Option<&str>) -> Result<T> {
    let row = wit::storage_get(&wit::StorageGetRequest {
        tx_id: tx_id.map(str::to_owned),
        table: table.into(),
        id: id.into(),
    });
    serde_json::from_str(&row.data_json.ok_or("Record not found.")?)
        .map_err(|_| "Invalid stored row.")
}

pub fn set_in(table: &str, row: &impl Serialize, tx_id: Option<&str>) -> Result<()> {
    let data_json = serde_json::to_string(row).map_err(|_| "Invalid row.")?;
    if !wit::storage_set(&wit::StorageSetRequest {
        tx_id: tx_id.map(str::to_owned),
        table: table.into(),
        data_json,
    })
    .ok
    {
        return Err("Could not save record.");
    }
    Ok(())
}

pub fn remove(table: &str, id: &str, tx: &str) -> Result<()> {
    if !wit::storage_delete(&wit::StorageDeleteRequest {
        tx_id: Some(tx.into()),
        table: table.into(),
        id: id.into(),
    })
    .ok
    {
        return Err("Could not delete record.");
    }
    Ok(())
}

pub fn wallets() -> Vec<Value> {
    wit::list_user_wallets(&wit::WalletsRequest { wallet_type: None })
        .wallets
        .into_iter()
        .filter(|w| w.receiving_ready && matches!(w.wallet_type.as_str(), "lightning"))
        .map(|w| json!({"value":w.id,"label":w.name}))
        .collect()
}

pub fn ensure_job() -> Result<()> {
    use crate::lnbits::extension::scheduler as jobs;
    let list = jobs::list_schedules(&jobs::ListRequest {
        scope: "user".into(),
        limit: 100,
        offset: 0,
    });
    let jobs: Vec<Value> =
        serde_json::from_str(&list.schedules_json).map_err(|_| "Invalid schedule list.")?;
    if let Some(job) = jobs.iter().find(|j| j["handler"] == "recover") {
        if job["enabled"] != true {
            return Err("Enable the paused recovery schedule first.");
        }
        return Ok(());
    }
    jobs::set_schedule(&jobs::Settings {
        id: None,
        handler: "recover".into(),
        cron_expression: "* * * * *".into(),
        timezone: "UTC".into(),
        payload_json: "{}".into(),
        enabled: true,
        scope: "user".into(),
    });
    Ok(())
}

pub fn exists_in(table: &str, id: &str, tx_id: Option<&str>) -> bool {
    wit::storage_get(&wit::StorageGetRequest {
        tx_id: tx_id.map(str::to_owned),
        table: table.into(),
        id: id.into(),
    })
    .data_json
    .is_some()
}

pub fn secret() -> String {
    lightning::random_secret_and_hash(lightning::RandomSecretAndHashRequest { length: 32 }).secret
}

pub fn transaction<T>(op: impl FnOnce(&str) -> Result<T>) -> Result<T> {
    let tx = wit::storage_start_transaction();
    match op(&tx.tx_id) {
        Ok(value) if wit::storage_commit_transaction(&tx).ok => Ok(value),
        Ok(_) => Err("Storage commit failed."),
        Err(error) => {
            wit::storage_rollback_transaction(&tx);
            Err(error)
        }
    }
}

pub fn page(table: &str, filters: Value, q: &Value, fields: &[&str], tx: Option<&str>) -> Result {
    let limit = number(q, "limit", 25).min(100);
    let offset = number(q, "offset", 0);
    let search = q["search"].as_str().unwrap_or_default();
    if search.len() > 256 {
        return Err("Search too long.");
    }
    let sort_by = q["sortby"]
        .as_str()
        .filter(|s| fields.contains(s))
        .unwrap_or("id");
    let page = wit::storage_get_paginated(&wit::StoragePaginatedRequest {
        table: table.into(),
        filters_json: filters.to_string(),
        search: search.into(),
        search_fields: fields.iter().map(|s| s.to_string()).collect(),
        sort_by: sort_by.into(),
        descending: q["direction"] == "desc",
        limit,
        offset,
        tx_id: tx.map(str::to_owned),
    });
    response(page)
}
pub fn key<'a>(v: &'a Value, k: &str) -> Result<&'a str> {
    v[k].as_str()
        .filter(|s| !s.is_empty() && s.len() <= 256)
        .ok_or("Missing or invalid identifier.")
}
fn number(q: &Value, name: &str, default: u32) -> u32 {
    q[name]
        .as_str()
        .and_then(|s| s.parse().ok())
        .or_else(|| q[name].as_u64().and_then(|n| n.try_into().ok()))
        .unwrap_or(default)
}
fn response(page: wit::StoragePaginatedResponse) -> Result {
    let rows: Vec<Value> =
        serde_json::from_str(&page.rows_json).map_err(|_| "Invalid stored page.")?;
    Ok(json!({"data":rows,"total":page.total}))
}
