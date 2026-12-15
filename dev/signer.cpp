// Device simulator for the DIY Bleskomat v1.3.0 protocol. Linked to the
// unmodified upstream C++ LNURL library during tests only.
#include <iostream>
#include "lnurl.h"
int main() {
    Lnurl::SignerConfig config;
    Lnurl::WithdrawParams params;
    std::string nonce, line;
    while (std::getline(std::cin, line) && !line.empty()) {
        auto sep = line.find('=');
        if (sep == std::string::npos) return 1;
        auto field = line.substr(0, sep), value = line.substr(sep + 1);
        if (field == "apiKey.id") config.apiKey.id = value;
        else if (field == "apiKey.key") config.apiKey.key = value;
        else if (field == "apiKey.encoding") config.apiKey.encoding = value;
        else if (field == "callbackUrl") config.callbackUrl = value;
        else if (field == "shorten") config.shorten = value == "true";
        else if (field == "fiatCurrency") params.custom["f"] = value;
        else return 2;
    }
    std::getline(std::cin, nonce);
    std::getline(std::cin, params.minWithdrawable);
    params.maxWithdrawable = params.minWithdrawable;
    std::getline(std::cin, params.defaultDescription);
    Lnurl::Signer signer(config);
    auto url = signer.create_url(params, nonce);
    auto encoded = Lnurl::encode(url);
    if (encoded.size() > 1023 || Lnurl::decode(encoded) != url) return 3;
    std::cout << url << "\n" << encoded << "\n";
}
