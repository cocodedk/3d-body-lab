"""Check the plan and list work whose prerequisites are complete."""
import re
from dataclasses import dataclass
from graphlib import TopologicalSorter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TASK = r"[A-MP][0-9]{2}"
ROW = re.compile(rf"\| ([☐☑⛔]) ({TASK}) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|")


def check(condition, message):
    if not condition:
        raise ValueError(message)


@dataclass
class Plan:
    needs: dict
    reviews: dict
    done: set
    blocked: set
    titles: dict

    def order(self):
        return TopologicalSorter({
            key: deps | self.reviews[key] for key, deps in self.needs.items()
        }).static_order()

    def held(self):
        held = self.blocked.copy()
        for key in self.order():
            if self.needs[key] & held:
                held.add(key)
        return held

    def ready(self):
        held = self.held()
        return [
            key for key in self.needs
            if key not in self.done and key not in held
            and self.needs[key] <= self.done
            and self.reviews[key] <= (self.done | held)
        ]


def parse_tasks(text):
    plan = Plan({}, {}, set(), set(), {})
    group = None
    deferred_probes = set()
    for line in text.splitlines():
        if line.startswith("## "):
            group = line[3:4]
        if not line.startswith("|") or line.startswith(("|---", "| Done ")):
            continue
        match = ROW.fullmatch(line)
        check(match, f"Malformed task row: {line}")
        mark, key, required, title, test = match.groups()
        check(group and key.startswith(group), f"{key} under wrong heading")
        check(key not in plan.needs, f"Duplicate task {key}")
        check(title.strip() and test.strip(), f"Missing change or test for {key}")
        tokens = [] if required == "—" else required.split()
        plan.needs[key] = {t for t in tokens if not t.endswith("?")}
        plan.reviews[key] = {t[:-1] for t in tokens if t.endswith("?")}
        check(not plan.reviews[key] or key in {"P05", "K05", "K07"}, f"Unexpected review at {key}")
        plan.titles[key] = title
        if mark == "☑":
            plan.done.add(key)
            if key == "P05":
                deferred_probes = set(re.findall(r"Deferred (P0[34]) — \S", test))
        elif mark == "⛔":
            check(test.partition("Blocked —")[2].strip(), f"Missing blocker reason for {key}")
            plan.blocked.add(key)
    check(plan.needs, "Missing checklist")
    for key, deps in plan.needs.items():
        missing = (deps | plan.reviews[key]) - plan.needs.keys()
        check(not missing, f"{key} has missing dependencies {missing}")
        if key in plan.done:
            check(deps <= plan.done, f"{key} has incomplete prerequisites {deps - plan.done}")
    held = plan.held()
    for key in plan.done:
        pending = plan.reviews[key] - plan.done - held
        if key == "P05":
            # Keep the original mesh decision valid while a deferred probe is retried.
            pending -= deferred_probes
        check(not pending, f"{key} has pending review inputs {pending}")
    return plan


def check_docs(files, tasks):
    for path, text in files.items():
        # A GitHub line anchor such as #L13 is a location, not a task ID.
        prose = re.sub(r"\]\([^)]+\)", "]", text)
        refs = set(re.findall(rf"\b{TASK}\b", prose))
        check(refs <= tasks.keys(), f"{path.name} references {refs - tasks.keys()}")
        for url in re.findall(r"\]\(([^)]+)\)", text):
            if url.startswith(("https://", "http://")):
                continue
            name, _, anchor = url.partition("#")
            target = (path.parent / name).resolve() if name else path
            check(target.is_file(), f"Missing link {url}")
            if anchor:
                headings = re.findall(r"^#+ (.+)$", target.read_text(), re.M)
                check(anchor in [h.lower().replace(" ", "-") for h in headings],
                      f"Missing heading {url}")
        width = 0
        for line in text.splitlines():
            if not line.startswith("|"):
                width = 0
                continue
            width = width or line.count("|")
            check(width == line.count("|"), f"Uneven table in {path.name}: {line}")


def main():
    docs = ROOT / "docs"
    paths = [ROOT / "README.md", *docs.glob("*.md")]
    files = {path: path.read_text() for path in paths}
    plan = parse_tasks(files[docs / "slices.md"])
    check_docs(files, plan.needs)
    print(f"{len(files)} documents checked. {len(plan.done)} of {len(plan.needs)} tasks complete.")
    for key in sorted(plan.blocked):
        print(f"Blocked {key} — {plan.titles[key]}")
    for key in plan.ready():
        print(f"Ready {key} — {plan.titles[key]}")


if __name__ == "__main__":
    main()
