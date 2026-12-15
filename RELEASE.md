# Blesk ATM 0.1.0

A Rust WASM migration of [Bleskomat for LNbits](https://github.com/lnbits/bleskomat/tree/c925bbf64a130497a5926a609b690c4062918439) with device provisioning, five exchange providers, signed withdrawal URLs, one-use redemption and payment reconciliation.

**Requires LNbits dev [e3a66e8035a8708cae1614312dadfe57cd26d21e](https://github.com/lnbits/lnbits/commit/e3a66e8035a8708cae1614312dadfe57cd26d21e)**. Released v1.7.1 lacks required wallet and transaction methods.

Verify the attached `bleskatm-0.1.0.zip` against `SHA256SUMS`. Fresh installations only. Follow the [setup guide](https://github.com/lnbits/bleskatm/blob/v0.1.0/README.md#operating-an-atm) to replace the SD configuration and review wallet spending limits. Testing used FakeWallet, simulated exchange responses and a C++ firmware protocol fixture. Physical hardware and live providers remain unverified.
