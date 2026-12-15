.PHONY: check build frontend package test-integration
CARGO ?= cargo
PYTHON ?= python3
ID = bleskatm
check:
	$(CARGO) fmt --check
	$(CARGO) clippy --locked --all-targets -- -D warnings
	$(CARGO) clippy --locked --target wasm32-wasip2 --lib -- -D warnings
	$(CARGO) test --locked
frontend:
	npm run build
	node --check static/app.js
build: frontend
	RUSTFLAGS="$(RUSTFLAGS) --remap-path-prefix=$(or $(CARGO_HOME),$(HOME)/.cargo)=/cargo" $(CARGO) build --locked --release --target wasm32-wasip2
	cp $(or $(CARGO_TARGET_DIR),target)/wasm32-wasip2/release/$(ID).wasm wasm/$(ID).wasm
package: build
	$(PYTHON) dev/package.py
test-integration: package signer
	$(PYTHON) dev/host.py

.PHONY: signer
signer:
	mkdir -p dist
	$(CXX) -std=c++17 -include cstdint -I"$(LNURL_SOURCE)/src" dev/signer.cpp "$(LNURL_SOURCE)"/src/*.cpp "$(LNURL_SOURCE)"/src/crypto/*.cpp "$(LNURL_SOURCE)"/src/util/*.cpp -o dist/signer
