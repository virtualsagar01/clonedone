#!/usr/bin/env python3
"""
Telegram Bot for WalletApp Licence Token Generation & Validation.

Zero third-party dependencies (uses Python 3 standard library urllib + hmac + hashlib).
Generates signed `TG1-...` tokens with embedded expiration timestamps and `canLoad` flags
that WalletApp validates offline via `TelegramLicenceToken.parseAndVerify()` in Models.kt.

Usage on Linux:
    export TELEGRAM_BOT_TOKEN="123456:ABC-your-bot-token"
    export ADMIN_CHAT_IDS="123456789"          # Comma-separated Telegram user/chat IDs allowed to issue keys
    export BOT_SHARED_SECRET="WALLET_TG_SECRET_CHANGE_ME_2026"   # Must match TELEGRAM_BOT_SHARED_SECRET in Models.kt
    python3 telegram_bot/bot.py

Commands inside Telegram:
    /start                     - Show your chat ID & help
    /genkey <days|never> <load|noload>
                               - Example: /genkey 30 load   or   /genkey 7 noload
    /verify <TG1-...>          - Verify signature and check expiry date
"""

import hashlib
import hmac
import json
import os
import secrets
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
SHARED_SECRET = os.environ.get("BOT_SHARED_SECRET", "WALLET_TG_SECRET_CHANGE_ME_2026").strip()
ADMIN_IDS = {
    x.strip()
    for x in os.environ.get("ADMIN_CHAT_IDS", "").split(",")
    if x.strip()
}
LEDGER_PATH = os.path.join(os.path.dirname(__file__), "issued_tokens.json")


def hmac_sig10(payload: str) -> str:
    digest = hmac.new(SHARED_SECRET.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return digest[:10].upper()


def generate_token(days: int | None, can_load: bool) -> tuple[str, str]:
    load_flag = "1" if can_load else "0"
    exp_sec = 0 if days is None else int(time.time()) + days * 86400
    nonce = secrets.token_hex(3).upper()
    payload = f"TG1|{load_flag}|{exp_sec}|{nonce}"
    sig = hmac_sig10(payload)
    token = f"TG1-{load_flag}-{exp_sec}-{nonce}-{sig}"
    exp_str = "Never" if exp_sec == 0 else datetime.fromtimestamp(exp_sec, tz=timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    return token, exp_str


def verify_token(token: str) -> tuple[bool, str]:
    clean = token.strip().upper()
    parts = clean.split("-")
    if len(parts) != 5 or parts[0] != "TG1":
        return False, "Malformed token (expected TG1-<0|1>-<expSec>-<nonce>-<sig10>)"
    load_flag, exp_str, nonce, sig = parts[1], parts[2], parts[3], parts[4]
    if load_flag not in ("0", "1") or not exp_str.isdigit() or len(sig) != 10:
        return False, "Malformed fields"
    expected = hmac_sig10(f"TG1|{load_flag}|{exp_str}|{nonce}")
    if not hmac.compare_digest(sig, expected):
        return False, "Invalid signature (wrong BOT_SHARED_SECRET or tampered token)"
    exp_sec = int(exp_str)
    if exp_sec == 0:
        return True, f"VALID | canLoad={'YES' if load_flag == '1' else 'NO'} | Expires: Never"
    now = int(time.time())
    dt = datetime.fromtimestamp(exp_sec, tz=timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    if now > exp_sec:
        return False, f"EXPIRED on {dt} | canLoad={'YES' if load_flag == '1' else 'NO'}"
    return True, f"VALID | canLoad={'YES' if load_flag == '1' else 'NO'} | Expires: {dt}"


def record_token(token: str, exp_str: str, can_load: bool, chat_id: str) -> None:
    try:
        with open(LEDGER_PATH, "r", encoding="utf-8") as f:
            rows = json.load(f)
    except Exception:
        rows = []
    rows.append({
        "token": token,
        "expires": exp_str,
        "canLoad": can_load,
        "issuedByChatId": chat_id,
        "createdAt": int(time.time()),
    })
    with open(LEDGER_PATH, "w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2)


def tg_call(method: str, params: dict) -> dict:
    url = f"https://api.telegram.org/bot{BOT_TOKEN}/{method}"
    data = urllib.parse.urlencode(params).encode("utf-8")
    req = urllib.request.Request(url, data=data, method="POST")
    with urllib.request.urlopen(req, timeout=35) as resp:
        return json.loads(resp.read().decode("utf-8"))


def handle_message(msg: dict) -> None:
    chat_id = str(msg["chat"]["id"])
    text = (msg.get("text") or "").strip()
    if not text:
        return

    if text.startswith("/start") or text.startswith("/help"):
        reply = (
            f"WalletApp Licence Bot\n"
            f"Your Chat ID: {chat_id}\n\n"
            f"Commands:\n"
            f"/genkey <days|never> <load|noload>\n"
            f"/verify <TG1-TOKEN>"
        )
        tg_call("sendMessage", {"chat_id": chat_id, "text": reply})
        return

    if ADMIN_IDS and chat_id not in ADMIN_IDS:
        tg_call("sendMessage", {"chat_id": chat_id, "text": f"Unauthorized chat ID: {chat_id}"})
        return

    if text.startswith("/genkey"):
        args = text.split()
        days_arg = args[1].lower() if len(args) > 1 else "30"
        load_arg = args[2].lower() if len(args) > 2 else "load"
        days = None if days_arg == "never" else max(1, int(days_arg)) if days_arg.isdigit() else 30
        can_load = load_arg in ("load", "1", "true", "yes")
        token, exp_str = generate_token(days, can_load)
        record_token(token, exp_str, can_load, chat_id)
        tg_call("sendMessage", {
            "chat_id": chat_id,
            "text": f"Token:\n{token}\n\nCan Load: {can_load}\nExpires: {exp_str}",
        })
    elif text.startswith("/verify"):
        args = text.split(maxsplit=1)
        if len(args) < 2:
            tg_call("sendMessage", {"chat_id": chat_id, "text": "Usage: /verify <TG1-...>"})
            return
        ok, info = verify_token(args[1])
        tg_call("sendMessage", {"chat_id": chat_id, "text": f"{'OK' if ok else 'FAIL'}: {info}"})


def main() -> None:
    if not BOT_TOKEN:
        # Local CLI test mode if no TELEGRAM_BOT_TOKEN is set
        tok, exp = generate_token(30, True)
        ok, info = verify_token(tok)
        print("No TELEGRAM_BOT_TOKEN set. Sample CLI token check:")
        print("  Generated:", tok, "(Expires:", exp, ")")
        print("  Verified :", ok, "-", info)
        return

    offset = 0
    print("Telegram Licence Bot polling started...")
    while True:
        try:
            res = tg_call("getUpdates", {"offset": offset, "timeout": 25})
            for upd in res.get("result", []):
                offset = upd["update_id"] + 1
                if "message" in upd:
                    handle_message(upd["message"])
        except Exception as exc:
            print("Poll error:", exc)
            time.sleep(3)


if __name__ == "__main__":
    main()
