"""Exercise the actual LNbits extension manager in a disposable FakeWallet server."""

import asyncio
import hashlib
import json
import os
from pathlib import Path
import secrets
import socket
import sys
import tempfile
from zipfile import ZipFile

import httpx
import uvicorn

ROOT = Path(__file__).resolve().parents[1]
CORE = Path(os.environ["LNBITS_CORE_PATH"]).resolve()
CONFIG = json.loads((ROOT / "config.json").read_text())
EXT, VERSION = CONFIG["id"], CONFIG["version"]
ZIP = ROOT / "dist" / f"{EXT}-{VERSION}.zip"
REGISTRY = "https://raw.githubusercontent.com/lnbits/lnbits-extensions-wasm/main/extensions-dev.json"
PUBLISHED = os.getenv("TEST_PUBLISHED") == "1"
SOURCE = REGISTRY if PUBLISHED else "https://fixtures.invalid/extensions-dev.json"


ORIGINAL = os.getenv("BLESKOMAT_SOURCE")
ORIGINAL_MANIFEST = "https://fixtures.invalid/python.json"


def local_artifacts():
    """Only substitute external fixture bytes. The installer checks the digest."""
    from lnbits.core.models import extensions
    from wasmtime import Engine
    from wasmtime.component import Component

    with ZipFile(ZIP) as archive:
        engine = Engine()
        module = Component(engine, archive.read(f"{EXT}/" + CONFIG["wasm"]["module"]))
        exports = module.type.exports(engine)
        for export in CONFIG["wasm"]["exports"]:
            assert export["name"] in exports, export
    archive_url = f"https://fixtures.invalid/{ZIP.name}"
    details_url = "https://fixtures.invalid/config.json"
    release = dict(
        CONFIG,
        archive=archive_url,
        details_link=details_url,
        hash=hashlib.sha256(ZIP.read_bytes()).hexdigest(),
        repo=f"https://github.com/lnbits/{EXT}",
    )

    metadata = {SOURCE: {"extensions": [release]}, details_url: CONFIG}
    archives = {archive_url: ZIP}
    if ORIGINAL:
        import subprocess

        upstream = Path(ORIGINAL)
        rev = "c925bbf64a130497a5926a609b690c4062918439"
        original_zip = Path(os.environ["LNBITS_DATA_FOLDER"]) / "bleskomat.zip"
        subprocess.run(
            [
                "git",
                "-C",
                str(upstream),
                "archive",
                "--format=zip",
                "--prefix=bleskomat/",
                "-o",
                str(original_zip),
                rev,
            ],
            check=True,
        )
        with ZipFile(original_zip) as archive:
            original = json.loads(archive.read("bleskomat/config.json"))
        remote = "https://fixtures.invalid/bleskomat.zip"
        archives[remote] = original_zip
        metadata[ORIGINAL_MANIFEST] = {
            "extensions": [
                dict(
                    original,
                    id="bleskomat",
                    repo="https://github.com/lnbits/bleskomat",
                    archive=remote,
                    hash=hashlib.sha256(original_zip.read_bytes()).hexdigest(),
                )
            ]
        }

    async def fetch(url, error_msg):
        return metadata[url]

    async def download(url, save_path):
        save_path.write_bytes(archives[url].read_bytes())

    extensions.extension_metadata_get = fetch
    extensions.download_url_async = download


async def run_tests(base):
    manager = "/api/v1/extension"
    endpoint = f"{manager}/{EXT}"
    async with httpx.AsyncClient(base_url=base, timeout=90, trust_env=False) as api:
        password = secrets.token_hex(18)
        login = await api.put(
            "/api/v1/auth/first_install",
            json={
                "username": "extension_admin",
                "password": password,
                "password_repeat": password,
                "first_install_token": "",
            },
        )
        token = login.raise_for_status().json()["access_token"]
        api.headers["Authorization"] = f"Bearer {token}"
        releases = (await api.get(endpoint + "/releases")).raise_for_status().json()
        matches = [
            r
            for r in releases
            if r["version"] == VERSION and r["source_repo"] == SOURCE
        ]
        assert len(matches) == 1, releases
        release = matches[0]
        assert release["hash"] == hashlib.sha256(ZIP.read_bytes()).hexdigest()
        assert {p["id"] for p in release["permissions"]} == {
            p["id"] for p in CONFIG["permissions"]
        }
        response = await api.post(
            manager,
            json={
                "ext_id": EXT,
                "archive": release["archive"],
                "source_repo": SOURCE,
                "version": VERSION,
                "permissions": release["permissions"],
            },
        )
        if response.is_error:
            raise RuntimeError(
                f"Install failed ({response.status_code}) {response.text[:400]}"
            )
        for action in ("deactivate", "activate", "enable"):
            result = await api.put(f"{endpoint}/{action}")
            assert result.raise_for_status().json()["success"], action
        print("Verified installation, permissions and reactivation", EXT, flush=True)
        if ORIGINAL:
            original = (
                (await api.get(manager + "/bleskomat/releases"))
                .raise_for_status()
                .json()[0]
            )
            (
                await api.post(
                    manager,
                    json=dict(
                        ext_id="bleskomat",
                        source_repo=ORIGINAL_MANIFEST,
                        version=original["version"],
                        archive=original["archive"],
                    ),
                )
            ).raise_for_status()
            (await api.put(manager + "/bleskomat/enable")).raise_for_status()
        from contextlib import asynccontextmanager
        from lnbits.core.services.lnurl import request_lnurl_json
        from lnbits.core.wasm_ext.api import host
        from lnbits.core.wasm_ext.api.models import PayInvoiceResponse
        from lnbits.core.wasm_ext.client import http
        from lnbits.core.crud.scheduler import get_scheduled_jobs_paginated
        from lnbits.core.wasm_ext.wasm.scheduler import dispatch_wasm_schedule

        folder = Path(os.environ["LNBITS_DATA_FOLDER"])
        mode = folder / "fault"

        def fault():
            return mode.read_text() if mode.exists() else ""

        # Only the external HTTP boundary is simulated. The component still
        # traverses the actual policy, WIT, host dispatcher and response parser.
        def exchange(url):
            prices = {
                "https://api.bitfinex.com/v1/pubticker/btceur": {"last_price": "62500"},
                "https://www.bitstamp.net/api/v2/ticker/btceur/": {"last": "62500"},
                "https://api.coinbase.com/v2/exchange-rates?currency=BTC": {
                    "data": {"rates": {"EUR": "62500"}}
                },
                "https://coinmate.io/api/ticker?currencyPair=BTC_EUR": {
                    "data": {"last": 62500.00}
                },
                "https://api.kraken.com/0/public/Ticker?pair=XBTEUR": {
                    "result": {"XXBTZEUR": {"c": ["62500"]}}
                },
            }
            assert url in prices
            return httpx.Response(
                503 if fault() == "offline" else 200,
                json=prices[url],
                request=httpx.Request("GET", url),
            )

        @asynccontextmanager
        async def stream(self, method, url, **kwargs):
            assert method == "GET"
            yield exchange(url)

        http.SafeHttpClient.stream = stream
        original_get = httpx.AsyncClient.get

        async def get(self, url, **kwargs):
            if str(url).startswith("https://"):
                return exchange(str(url))
            return await original_get(self, url, **kwargs)

        httpx.AsyncClient.get = get

        real_response = host._pay_invoice_response

        def payout_result(payment):
            result = real_response(payment)
            if fault() == "pending":
                return result.model_copy(
                    update={"success": False, "status": "pending", "pending": True}
                )
            if fault() == "uncertain":
                return PayInvoiceResponse(ok=False)
            return result

        host._pay_invoice_response = payout_result
        user_id = (await api.get("/api/v1/auth")).raise_for_status().json()["id"]
        process = await asyncio.create_subprocess_exec(
            "node",
            "dev/test.mjs",
            cwd=ROOT,
            env=dict(
                os.environ,
                LNBITS_CORE_PATH=str(CORE),
                BASE_URL=base,
                ADMIN_TOKEN=token,
            ),
        )
        command = folder / "command"
        while process.returncode is None:
            await asyncio.sleep(0.05)
            if not command.exists():
                continue
            action = command.read_text()
            if action.startswith("align:"):
                # Give both dashboards the same public device ID. Their keys stay independent.
                crud = next(
                    module
                    for name, module in sys.modules.copy().items()
                    if name.endswith(".crud") and hasattr(module, "get_bleskomat")
                )
                _, original_id, public_id = action.split(":")
                device = await crud.get_bleskomat(original_id)
                assert device
                device.api_key_id = public_id
                await crud.update_bleskomat(device)
            elif action == "recover":
                jobs = await get_scheduled_jobs_paginated("extension:bleskatm", user_id)
                assert jobs.total == 1 and jobs.data[0].handler == "recover"
                await dispatch_wasm_schedule(jobs.data[0])
            else:
                assert action.startswith(base + "/api/v1/ext/bleskatm/")
                reply = await request_lnurl_json(action)
                assert (
                    reply.get("tag") == "withdrawRequest" or reply.get("status") == "OK"
                )
            command.unlink()
        if await process.wait():
            raise RuntimeError("Integration or Playwright test failed")


async def test_server(data):
    with socket.socket() as sock:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind(("127.0.0.1", int(os.getenv("TEST_PORT", "0"))))
        port = sock.getsockname()[1]
        base = f"http://127.0.0.1:{port}"
        os.environ.update(
            HOST="127.0.0.1",
            PORT=str(port),
            LNBITS_BASEURL=base,
            LNBITS_BACKEND_WALLET_CLASS="FakeWallet",
            LNBITS_ADMIN_UI="true",
            LNBITS_ALLOW_NEW_ACCOUNTS="true",
            LNBITS_DATA_FOLDER=data,
            LNBITS_DATABASE_URL="",
            LNBITS_EXTENSIONS_PATH=data,
            LNBITS_WASM_EXTENSIONS_PATH=f"{data}/wasm_extensions",
            LNBITS_EXTENSIONS_MANIFESTS=json.dumps(
                [ORIGINAL_MANIFEST] if ORIGINAL else []
            ),
            LNBITS_EXTENSIONS_DEFAULT_INSTALL="[]",
            LNBITS_WASM_EXTENSIONS_MANIFESTS=json.dumps([SOURCE]),
            AUTH_HTTPS_ONLY="false",
            DEBUG="false",
            LNBITS_ENABLE_LOG_TO_FILE="false",
        )
        os.chdir(CORE)
        sys.path.insert(0, str(CORE))
        from loguru import logger

        # Do not publish even synthetic invoice identifiers to CI logs.
        logger.disable("lnbits")
        from lnbits.app import create_app
        from lnbits.settings import settings

        assert Path(settings.lnbits_path).resolve() == CORE / "lnbits"
        assert settings.lnbits_backend_wallet_class == "FakeWallet"
        if not PUBLISHED:
            local_artifacts()
        server = uvicorn.Server(uvicorn.Config(create_app(), log_level="warning"))
        serving = asyncio.create_task(server.serve(sockets=[sock]))
        try:
            async with asyncio.timeout(90):
                while not server.started:
                    if serving.done():
                        raise RuntimeError("Core failed to start")
                    await asyncio.sleep(0.05)
            await run_tests(base)
        finally:
            server.should_exit = True
            await asyncio.wait_for(serving, 15)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as data:
        asyncio.run(test_server(data))
