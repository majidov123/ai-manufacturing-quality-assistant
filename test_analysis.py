import unittest
from analysis import analyze


class QualityTest(unittest.TestCase):
    def test_seeded_events(self):
        for report, expected in zip(analyze(), [[38], [45, 46, 47], []]):
            self.assertEqual([r["batch"] for r in report["batches"] if r["alert"]], expected)

    def test_line_b(self):
        report = analyze()[1]
        self.assertEqual(report["baseline"], 1.61)
        self.assertEqual(len(report["batches"]), 24)
        peak = max(report["batches"], key=lambda row: row["rate"])
        self.assertEqual((peak["batch"], peak["rate"], peak["limit"]), (46, 10.71, 3.22))
