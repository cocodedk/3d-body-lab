"""Run with python3 -m unittest discover -s scripts."""
import unittest
from graphlib import CycleError

from check_plan import ROOT, check_docs, parse_tasks

PLAN = ROOT / "docs" / "slices.md"
TEXT = PLAN.read_text().replace("☑", "☐").replace("⛔", "☐")


def simulate(*blocked, pause=()):
    plan = parse_tasks(TEXT)
    plan.blocked.update(blocked)
    while True:
        candidates = set(plan.ready()) - set(pause)
        if not candidates:
            return plan
        plan.done.update(candidates)


class PlanTests(unittest.TestCase):
    def test_source_links_and_contact_ids(self):
        link = "[source](https://example.org/file#L12-L99)"
        check_docs({PLAN: link}, {})
        with self.assertRaisesRegex(ValueError, "L99"):
            check_docs({PLAN: link + " and L99"}, {})

    def test_contact_prerequisites(self):
        for blocked, gated in [
            ("L04", "E04"), ("L08", "F01"), ("L09", "H19"),
            ("L10", "G10"), ("L11", "H14"), ("K09", "K07"), ("K10", "K07"),
        ]:
            with self.subTest(blocked=blocked, gated=gated):
                self.assertNotIn(gated, simulate(blocked).done)

    def test_gaze_prerequisites(self):
        for blocked, gated in [
            ("M03", "E18"), ("M04", "M05"), ("M06", "M09"), ("M08", "K10"),
            ("M09", "M10"), ("M10", "K05"),
        ]:
            with self.subTest(blocked=blocked, gated=gated):
                self.assertNotIn(gated, simulate(blocked).done)

    def test_bad_rows(self):
        for old, new, error in [
            ("P02 | P01", "P02 | P99", "missing dependencies"),
            ("☐ P02", "☑ P02", "incomplete prerequisites"),
            ("☐ P02", "☐ P01", "Duplicate"),
            ("☐ P02", "? P02", "Malformed"),
            ("☐ P02", "⛔ P02", "blocker reason"),
            ("P02 | P01", "P02 | P01?", "Unexpected review"),
            ("P03?", "P99?", "missing dependencies"),
        ]:
            with self.subTest(new=new), self.assertRaisesRegex(ValueError, error):
                parse_tasks(TEXT.replace(old, new, 1))

    def test_cycle(self):
        with self.assertRaises(CycleError):
            parse_tasks("## P Test\n| ☐ P01 | P02 | a | b |\n| ☐ P02 | P01 | b | c |")

    def test_status(self):
        s = TEXT.replace("☐ P01", "⛔ P01").replace("☐ A01", "☑ A01")
        plan = parse_tasks(s.replace("coordinates recorded", "coordinates recorded. Blocked — fixture"))
        self.assertEqual({"P01"}, plan.blocked)
        self.assertEqual(["A02"], plan.ready())

    def test_all_open_tasks_reachable(self):
        plan = simulate()
        self.assertEqual(set(plan.needs), plan.done)

    def test_unattempted_work_is_not_evidence(self):
        self.assertNotIn("P05", simulate(pause={"P04"}).done)
        for task in ("I08", "I07", "I09", "I10", "J09", "J10", "J02", "J11", "J12"):
            with self.subTest(task=task):
                self.assertNotIn("K05", simulate(pause={task}).done)

    def test_independent_routes(self):
        for blocked, available, held in [
            ("I02", "I07", "I08"), ("I05", "I08", "I07"),
            ("J03", "J09", "J10"), ("J07", "J10", "J09"),
            ("I01", "J10", "I08"), ("J01", "I08", "J10"),
        ]:
            with self.subTest(blocked=blocked):
                plan = simulate(blocked)
                self.assertTrue({available, "G10", "K01", "K02", "K05"} <= plan.done)
                self.assertNotIn(held, plan.done)

    def test_manual_review_requires_evidence(self):
        text = TEXT.replace("☐ P01", "☑ P01").replace("☐ P02", "☑ P02")
        with self.assertRaisesRegex(ValueError, "pending review"):
            parse_tasks(text.replace("☐ P05", "☑ P05"))

    def test_blocker_cleared(self):
        plan = simulate("J01")
        text = TEXT
        for key in plan.done:
            text = text.replace("☐ " + key, "☑ " + key)
        text = text.replace("deferred probe", "deferred probe. Deferred P04 — unavailable", 1)
        with self.assertRaisesRegex(ValueError, "K05 has pending"):
            parse_tasks(text)
        for key in ("K05", "K07", "K06"):
            text = text.replace("☑ " + key, "☐ " + key)
        reopened = parse_tasks(text)
        self.assertIn("J01", reopened.ready())
        self.assertNotIn("J03", reopened.ready())
        self.assertNotIn("K05", reopened.ready())
