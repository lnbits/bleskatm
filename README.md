# Blesk ATM

Rust WASM migration of [Bleskomat for LNbits by chill117](https://github.com/lnbits/bleskomat/tree/c925bbf64a130497a5926a609b690c4062918439). Connect an offline Bleskomat to an LNbits wallet. Customers scan the device's signed LNURL and supply a Lightning invoice to redeem their funds.

**Requires LNbits dev [e3a66e8035a8708cae1614312dadfe57cd26d21e](https://github.com/lnbits/lnbits/commit/e3a66e8035a8708cae1614312dadfe57cd26d21e).** The checkout reports 1.7.1, the numeric version in the manifest. Released v1.7.1 lacks storage transactions and payment refresh. No stable version has been verified.

## Installation

1. Download `bleskatm-0.1.0.zip` and `SHA256SUMS` from the [release](https://github.com/lnbits/bleskatm/releases/tag/v0.1.0). Run `sha256sum -c SHA256SUMS`. GitHub's automatic source archives include development files and cannot be installed.
2. On the exact dev checkout, configure Extensions with a WASM manifest pointing to the release ZIP, its digest and tagged config. Install and activate Blesk ATM, approve its permissions and enable it for your account. For local development you can extract the runtime ZIP under `LNBITS_WASM_EXTENSIONS_PATH` with `bleskatm/config.json` directly inside that folder, restart LNbits and approve and enable the extension in Extensions.
3. Create fresh devices. Python storage and device credentials are separate. Existing hardware needs a new SD card configuration before use.

## Operating an ATM

Open `/ext/bleskatm` at the HTTPS origin your customers can reach. Select **Add Bleskomat**. Choose an owned Lightning wallet, name the terminal, select the exact currency the hardware accepts and enter the fee as a percentage from 0 up to, but excluding, 100. Choose Bitfinex, Bitstamp, Coinbase, CoinMate or Kraken. The selected provider must support that currency.

Review the background spending prompt. Enable external destinations for customers and set a per-invoice cap appropriate for your ATM. The suggested value is 1,000 sats. Keep enough balance for your transactions and routing fees. A grant applies to the whole wallet and limits individual transfers. Use a dedicated wallet.

Select the orange export button and approve **Open New Tab**. Use **Save As** in the new tab to save the private plain-text file as `bleskomat.conf` on your SD card. Ensure the filename has no added `.txt` suffix. Close the tab, protect the SD card and restart the ATM to load its configuration. The sandbox only offers direct downloads for CSV files. The authenticated file endpoint returns the exact configuration with a no-store header and keeps the device signing secret out of the dashboard and listings.

![Device list with a synthetic ATM](docs/devices.png)

<img src="docs/mobile.png" width="300" alt="Bleskomat device editor in dark mode on a phone">

Device settings refresh every 20 seconds. Editing a device preserves its signing key and wallet. Export a fresh configuration if the origin or currency changes. Deleting the device revokes its unredeemed requests. Keep pending withdrawals available for reconciliation before retiring a device.

## Protocol and recovery

The [DIY firmware](https://github.com/samotari/bleskomat/blob/69b9b65e2e6038413bb1d73f344e2484163eef16/src/util.cpp) appends its own query to the configured callback. The exported URL ends at `/api/v1/ext/bleskatm/u` with no existing query. The server verifies HMAC-SHA256 over sorted, percent-encoded long parameter names. The compact wire form uses `n`, `s`, `t=w`, `pn`, `px` and `pd`. Both forms use the public device ID and can include `f` for fiat. Requests with unknown fields, ambiguous aliases, mismatched currency or an invalid signature fail. LNbits merges query keys before delivery. Only the authenticated canonical payload can authorize an amount.

The first valid scan fixes the exchange rate and fee for that device nonce. For a fiat request, divide the fiat amount by the exchange rate, multiply by 100,000,000 and round down to whole sats. Round the percentage fee down separately and subtract it. Without a fiat code the signed limits are already millisatoshis. A repeated scan returns the same available quote. A changed payload cannot reuse the nonce. The wallet follows the returned callback under `/api/v1/ext/bleskatm/c/{claim}` with the original `k1` and one unexpired, amount-bearing BOLT11 invoice inside the quoted range.

Each payment is reserved before submission. The operator's **Withdrawals** panel shows the device, amount and state.

* **Ready** can be used once. A recognized pre-payment grant refusal returns the claim to this state.
* **Pending** blocks any second payment. The one-minute recovery job and refresh button check a known outgoing payment using its original wallet, checking ID, amount and hash. A missing or ambiguous submission result stays reserved. Check wallet and funding backend records before intervening. A hash lookup alone cannot establish payment direction.
* **Paid** is final. **Failed** requires a confirmed failed outgoing payment and allows the customer to supply a fresh invoice. No background job resubmits invoices.

The [API routes](config.json) use authenticated LNbits accounts for management. The firmware and wallet routes are public. Keep signed URLs, invoice data, device keys and callback secrets private. The public ID alone cannot authorize spending.

## Permissions

| Permission | Purpose |
| --- | --- |
| `ext.storage.read`, `ext.storage.write`, `ext.storage.transaction` | Store owner-scoped devices, bind nonces to frozen quotes and reserve one invoice per withdrawal. |
| `wallet.list` | Select a Lightning wallet owned by the operator. |
| `wallet.pay_invoice_background` | Pay each customer within the ATM wallet's separate grant. |
| `wallet.payments.refresh` | Reconcile existing outgoing payments in their original wallet. |
| `scheduler.user` | Check outstanding transfers once a minute for the corresponding owner. |
| `http.request` | Fetch exchange rates from five specific HTTPS origins with fixed provider paths. |
| `utils.basic` | Generate device secrets, decode invoices and check their validity and expiry. |

## Development

Use Rust 1.96.1, Node.js 24, Python 3.12, uv and a C++17 compiler. Export absolute paths to clean checkouts of the pinned LNbits dev build as `LNBITS_CORE_PATH`, [registry tooling](https://github.com/lnbits/lnbits-extensions-wasm/tree/f8fc89e69dd1ee6c6a90f42f33405ddf7cf25687) as `LNBITS_REGISTRY_PATH`, and the [LNURL signer](https://github.com/chill117/lnurl-platformio/tree/1bf3bf4ef7eb6253dc50b6daed0b02b8817be227) as `LNURL_SOURCE`. For paired screenshots also set `BLESKOMAT_SOURCE` to a clone of the original project containing the commit linked above.

```sh
rustup toolchain install 1.96.1 --profile minimal --component rustfmt,clippy --target wasm32-wasip2
export RUSTUP_TOOLCHAIN=1.96.1
(cd "$LNBITS_CORE_PATH" && uv sync --locked && npm ci && npx playwright install chromium)
export PYTHON="$LNBITS_CORE_PATH/.venv/bin/python"
npm ci --ignore-scripts
make check
make build
make package
make test-integration
```

`make check` verifies formatting and Clippy on native and WASM builds and runs locked Rust tests. Edit Vue templates and scripts under `dev`. The build precompiles Vue for the sandbox and creates the WASI component. Packaging validates the runtime and produces the ZIP and checksum file under `dist`.

The integration target installs the ZIP through the real extension manager with a local manifest fixture, fresh SQLite databases and FakeWallet. Tests compile the C++ signer, round-trip Bech32, verify both query forms and exercise the core's local LNURL resolver. They cover permissions, reactivation, owner isolation, rate failures, concurrent redemptions, revoked devices and interrupted payout reconciliation. Playwright checks device creation, editing, export, deletion, console and CSP. Paired desktop and phone captures in both themes are written to `dist`. The sandbox places dialogs below the host header.

Testing simulates hardware and provider responses. It uses no real funds. Commercial terminals, physical QR displays, SD readers and live exchange endpoints have not been tested.

## Release and credits

Update version metadata, lockfiles, generated runtime files and [release notes](RELEASE.md). After local verification and green main CI, tag the exact tested commit with a new version such as `git tag v0.1.0 <sha>` and push that tag. The tag workflow verifies the package and passes the same ZIP and checksum file to the release job. Compare the public files to the verified workflow artifacts before proposing registration on a compatible core version.

The templates, UI logic, currency list and icon are adapted from [Bleskomat](https://github.com/lnbits/bleskomat) under its [MIT license](LICENSE). The parent bridge and test harness adapt [Sat Pool](https://github.com/lnbits/satpool) under [its license](LICENSE.satpool). The external C++ library is compiled for tests only.
