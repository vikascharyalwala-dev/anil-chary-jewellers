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


DP_FEED = ("\t235\tGOLD SPOT\t3752.40\t3752.42\t3778.22\t3638.42\t19 April\r\n"
           "\t241\tGOLD IMP 999 01-03 DEC\t13317.4\t13317.4\t13361.7\t12879.2\t/ 10 Gm\r\n"
           "\t244\tSILVER 30 KG PAN India\t164617\t164617\t165524\t158127\tPer KG\r\n"
           "\t289\tSILVER 1 KG Bar\t166598\t166598\t167524\t160127\t1 KG")


class ParseTests(unittest.TestCase):
    def test_dpgold(self):
        gold, silver = ur.parse_dpgold(DP_FEED)
        self.assertEqual(gold["g24"], 13317.4)
        self.assertAlmostEqual(gold["g22"], 12198.74, places=2)
        self.assertAlmostEqual(gold["g18"], 9988.05, places=2)
        self.assertEqual(silver, 166.6)

    def test_dpgold_renamed_gold_row(self):
        feed = ("\t242\tGOLD 995 BIS MUMBAI\t12603.1\t12703.1\t12889.1\t12699.3\t19 April\r\n"
                "\t241\tGOLD IMPORTED 999\t12762.1\t12762.1\t12948.1\t12758.3\t/ 10 Gm\r\n"
                "\t289\tSILVER 1 KG Bar\t153491\t153491\t157611\t153354\t1 KG")
        gold, silver = ur.parse_dpgold(feed)
        self.assertEqual(gold["g24"], 12762.1)
        self.assertEqual(silver, 153.49)

    def test_dpgold_missing_row_raises(self):
        with self.assertRaises(ValueError):
            ur.parse_dpgold("\t235\tGOLD SPOT\t3752\t3752\t3778\t3638\t19 April")

    def test_gold(self):
        self.assertEqual(ur.parse_gold(GOLD_HTML), {"g24": 12786, "g22": 11720, "g18": 9589})

    def test_silver(self):
        self.assertEqual(ur.parse_silver(SILVER_HTML), 170)

    def test_rupee_sign_as_html_entity(self):
        for entity in ("&#x20b9;", "&#8377;"):
            self.assertEqual(ur.parse_gold(GOLD_HTML.replace("₹", entity)), {"g24": 12786, "g22": 11720, "g18": 9589})
            self.assertEqual(ur.parse_silver(SILVER_HTML.replace("₹", entity)), 170)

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
