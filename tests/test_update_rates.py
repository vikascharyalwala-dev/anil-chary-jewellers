"""Checks for scripts/update_rates.py. Run with:  python -m unittest discover tests"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import update_rates as ur  # noqa: E402


GOLD_HTML = """<p>Today's gold price in Hyderabad stands at <strong>₹12,786</strong> per gram for 24 karat gold
(99.9% purity), <strong>₹11,720</strong> per gram for 22 karat gold (91.6% purity), and
<strong>₹9,589</strong> per gram for 18 karat gold (75% purity).</p>"""
SILVER_HTML = "<p>The price of silver in Hyderabad today is <b>₹170</b> per gram and <b>₹1,70,000</b> per kilogram.</p>"


def payload(g24, g22, g18, ag):
    return {"hyderabad": {"g24": g24, "g22": g22, "g18": g18, "ag": ag}}


class ParseTests(unittest.TestCase):
    def test_gold(self):
        self.assertEqual(ur.parse_gold(GOLD_HTML), {"g24": 12786, "g22": 11720, "g18": 9589})

    def test_silver(self):
        self.assertEqual(ur.parse_silver(SILVER_HTML), 170)

    def test_missing_rate_raises(self):
        with self.assertRaises(ValueError):
            ur.parse_gold("<p>page changed</p>")


class SanityTests(unittest.TestCase):
    def test_good_rates_pass(self):
        ur.sanity_check(payload(12786, 11720, 9589, 170), payload(12700, 11640, 9525, 168))

    def test_wrong_order_fails(self):
        with self.assertRaises(ValueError):
            ur.sanity_check(payload(11720, 12786, 9589, 170), None)

    def test_big_jump_fails(self):
        with self.assertRaises(ValueError):
            ur.sanity_check(payload(16000, 14656, 12000, 170), payload(12786, 11720, 9589, 170))


if __name__ == "__main__":
    unittest.main()
