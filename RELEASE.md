# Blesk ATM v0.1.2 development prerelease

Withdrawal recovery now recognizes background destination denials before dispatch. A retry requires a fresh invoice. Uncertain withdrawals stay reserved.

No additional permissions. Review the device configuration and wallet spending limits. Testing used a firmware protocol fixture and simulated rates. Physical hardware was not tested.

Requires LNbits **1.8.0-rc1** with the development host APIs. Tested on [LNbits dev 1e19454393](https://github.com/lnbits/lnbits/commit/1e19454393f2f3b8479ec2decd1e1ff636c20ea8) with FakeWallet. Earlier builds with the same version may lack required APIs.

Verify `bleskatm-0.1.2.zip` against `SHA256SUMS`. Data from the original Python extension [Bleskomat for LNbits](https://github.com/lnbits/bleskomat/tree/c925bbf64a130497a5926a609b690c4062918439) is not imported.
