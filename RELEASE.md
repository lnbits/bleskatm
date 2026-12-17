# Blesk ATM 0.1.1

A Rust WASM migration of [Bleskomat for LNbits](https://github.com/lnbits/bleskomat/tree/c925bbf64a130497a5926a609b690c4062918439) with device provisioning, five exchange providers, signed withdrawal URLs, one-use redemption and payment reconciliation.

This patch raises the minimum LNbits version to **1.8.0-rc1** for transactional redemptions and payment status checks. Tested against core [b8e160f74](https://github.com/lnbits/lnbits/commit/b8e160f74de0118bc2e0e25f7b905000c059d0a8).

Verify the attached `bleskatm-0.1.1.zip` against `SHA256SUMS`. Fresh installations only. Follow the [setup guide](https://github.com/lnbits/bleskatm/blob/v0.1.1/README.md#operating-an-atm) to replace the SD configuration and review wallet spending limits. Testing used FakeWallet, simulated exchange responses and a C++ firmware protocol fixture. Physical hardware and live providers remain unverified.
