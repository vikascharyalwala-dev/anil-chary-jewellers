#!/usr/bin/env python3
"""Refresh data/rates.json with today's Hyderabad gold and silver rate.

Run every morning (the GitHub Actions workflow does this at 9:30 am IST):

    python scripts/update_rates.py

What it does
1. Reads the dP Gold (dpgold.com) bullion feed: 24K = "GOLD IMPORTED 999" (Rs per gram) and
   silver = "SILVER 1 KG Bar" (Rs per kg). 22K and 18K are worked out by purity (91.6%, 75%).
   If dP Gold can't be reached, it reads the Hyderabad rate from goodreturns.in instead.
2. Reads the world spot price of gold and silver in INR from gold-api.com at the same
   moment. The website moves the Hyderabad rate up or down by the same percentage as
   this spot price every 2 minutes during the day.
3. Writes both into data/rates.json. If anything looks wrong, the file is left unchanged.

Set rates by hand instead (e.g. your own counter rate):

    python scripts/update_rates.py --g24 12786 --g22 11720 --g18 9589 --silver 170

Only the Python standard library is used, so no `pip install` is needed.
"""
from __future__ import annotations

import argparse
import datetime as dt
import html as htmllib
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RATES_FILE = ROOT / "data" / "rates.json"

DP_FEED = "https://statewisebcast.dpgold.in:7768/VOTSBroadcastStreaming/Services/xml/GetLiveRateByTemplateID/dpgold"
PURITY = {"g22": 0.916, "g18": 0.75}
GOLD_PAGE = "https://www.goodreturns.in/gold-rates/hyderabad.html"
SILVER_PAGE = "https://www.goodreturns.in/silver-rates/hyderabad.html"
SPOT_URL = "https://api.gold-api.com/price/{symbol}/INR"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; AnilCharyJewellersRateBot/1.0)",
    "Accept-Language": "en-IN,en;q=0.9",
}
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8", errors="replace")


def rupees(text: str) -> float:
    return float(text.replace(",", ""))


def parse_dpgold(text: str) -> tuple[dict[str, float], float]:
    """Parse the dP Gold tab-separated feed. Columns: _, id, name, bid, ask, high, low, unit."""
    rows = [[c.strip() for c in line.split("\t")] for line in text.splitlines()]
    def find(pattern):
        return next((r for r in rows if len(r) > 4 and re.search(pattern, r[2], re.I)), None)
    gold = find(r"GOLD\s*IMP(?:ORTED)?\s*999")
    silver = find(r"SILVER\s*1\s*KG") or find(r"SILVER\s*30\s*KG")
    if not gold or not silver:
        raise ValueError("gold or silver row not found in dP Gold feed")
    g24 = rupees(gold[4] or gold[3])
    ag_kg = rupees(silver[4] or silver[3])
    return ({"g24": g24, "g22": round(g24 * PURITY["g22"], 2), "g18": round(g24 * PURITY["g18"], 2)},
            round(ag_kg / 1000, 2))


def page_text(html: str) -> str:
    """Visible text of a page: tags removed, entities such as &#x20b9; (₹) decoded, spaces collapsed."""
    return re.sub(r"\s+", " ", htmllib.unescape(re.sub(r"<[^>]+>", " ", html)))


def parse_gold(html: str) -> dict[str, float]:
    """Find '₹12,786 per gram for 24 karat … ₹11,720 per gram for 22 karat … ₹9,589 per gram for 18 karat'."""
    text = page_text(html)
    rates = {}
    for karat, key in (("24", "g24"), ("22", "g22"), ("18", "g18")):
        m = re.search(r"(?:₹|Rs\.?)\s*([\d,]+(?:\.\d+)?)\s*per gram for " + karat + r" karat", text, re.I)
        if not m:
            raise ValueError(f"{karat}K gold rate not found on the page")
        rates[key] = rupees(m.group(1))
    return rates


def parse_silver(html: str) -> float:
    """Find 'The price of silver in Hyderabad today is ₹170 per gram'."""
    text = page_text(html)
    m = re.search(r"silver in Hyderabad today is\s*(?:₹|Rs\.?)\s*([\d,]+(?:\.\d+)?)\s*per gram", text, re.I)
    if not m:
        raise ValueError("silver rate not found on the page")
    return rupees(m.group(1))


def spot_price(symbol: str) -> float:
    data = json.loads(fetch(SPOT_URL.format(symbol=symbol)))
    price = float(data["price"])
    if price <= 0:
        raise ValueError(f"bad spot price for {symbol}: {price}")
    return price


def sanity_check(new: dict, old: dict | None) -> None:
    """Refuse obviously broken numbers (wrong page, typo, units)."""
    h = new["hyderabad"]
    if not (h["g24"] > h["g22"] > h["g18"] > 0):
        raise ValueError(f"karat rates out of order: {h}")
    if not (0.88 < h["g22"] / h["g24"] < 0.95):  # 22K is 91.6% of 24K
        raise ValueError(f"22K/24K ratio looks wrong: {h}")
    if not (10 < h["ag"] < 1000):
        raise ValueError(f"silver per gram looks wrong: {h['ag']}")
    if old:
        prev = old["hyderabad"]["g24"]
        change = abs(h["g24"] - prev) / prev
        if change > 0.15:
            raise ValueError(f"24K moved {change:.0%} since last update ({prev} -> {h['g24']}); check manually")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--g24", type=float, help="24K Rs per gram (manual)")
    ap.add_argument("--g22", type=float, help="22K Rs per gram (manual)")
    ap.add_argument("--g18", type=float, help="18K Rs per gram (manual)")
    ap.add_argument("--silver", type=float, help="Silver Rs per gram (manual)")
    ap.add_argument("--dry-run", action="store_true", help="print the result without saving")
    args = ap.parse_args()

    old = json.loads(RATES_FILE.read_text()) if RATES_FILE.exists() else None
    manual = [args.g24, args.g22, args.g18, args.silver]

    try:
        if all(v is not None for v in manual):
            gold = {"g24": args.g24, "g22": args.g22, "g18": args.g18}
            silver = args.silver
            source = "manual entry + gold-api.com spot"
        elif any(v is not None for v in manual):
            print("Give all four: --g24 --g22 --g18 --silver", file=sys.stderr)
            return 2
        else:
            try:
                gold, silver = parse_dpgold(fetch(DP_FEED))
                source = "dpgold.com bullion feed + gold-api.com spot"
            except Exception as dp_err:
                print(f"dP Gold feed failed ({dp_err}); trying goodreturns.in", file=sys.stderr)
                gold = parse_gold(fetch(GOLD_PAGE))
                silver = parse_silver(fetch(SILVER_PAGE))
                source = "goodreturns.in (Hyderabad) + gold-api.com spot"

        new = {
            "date": dt.datetime.now(IST).date().isoformat(),
            "updated_at": dt.datetime.now(IST).isoformat(timespec="minutes"),
            "source": source,
            "hyderabad": {k: round(v, 2) for k, v in {**gold, "ag": silver}.items()},
            "base_spot_inr_per_oz": {"au": round(spot_price("XAU"), 3), "ag": round(spot_price("XAG"), 3)},
        }
        sanity_check(new, old)
    except Exception as exc:  # leave the old file in place on any problem
        print(f"Rates NOT updated: {exc}", file=sys.stderr)
        return 1

    out = json.dumps(new, indent=2) + "\n"
    if args.dry_run:
        print(out)
        return 0
    RATES_FILE.parent.mkdir(parents=True, exist_ok=True)
    RATES_FILE.write_text(out)
    h = new["hyderabad"]
    print(f"Updated {new['date']}: 24K ₹{h['g24']:,} · 22K ₹{h['g22']:,} · 18K ₹{h['g18']:,} · Silver ₹{h['ag']:,} per gram")
    return 0


if __name__ == "__main__":
    sys.exit(main())
