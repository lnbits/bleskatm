# Bleskomat migration checks

[Source v1.1.1](https://github.com/lnbits/bleskomat/tree/c925bbf64a130497a5926a609b690c4062918439) has active management and LNURL routes. Its historical LNURL tests are disabled. Fresh installs generate hex signing keys.

| Workflow | Evidence |
| --- | --- |
| Owned device CRUD, provider and currency validation, setup guide, export | Real installer, two user sessions, browser dialogs and private SD configuration |
| Full and shortened withdrawal query, canonical HMAC and deterministic k1 | Rust vectors and C++ signer from the firmware protocol library |
| Five exchange providers, fee flooring and frozen quotes | Local HTTP fixtures, exact decimal tests and replay |
| Concurrent one-use redemption, wrong amount, grant denial and payout recovery | Compiled component, FakeWallet, scheduled recovery and interruption fixtures |
| Desktop and mobile visuals | Paired Playwright captures in both themes |
