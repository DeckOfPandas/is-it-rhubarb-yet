"""The sustainability rules in tools/check-foods.py: a sound entry passes, and
each rule fails on an entry broken in that one way. Needs Node and Ruby."""
from __future__ import annotations

import copy
import importlib.util
import subprocess
from datetime import date
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("check_foods", ROOT / "tools" / "check-foods.py")
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)

KNOWN = {"mcs"}
TODAY = date(2027, 1, 1)
FOODS = [
    {"name": "Testfish", "slug": "testfish", "group": "fish",
     "varieties": [{"name": "North East"}, {"name": "South West"}]},
    {"name": "Kale", "slug": "kale", "group": "brassicas", "varieties": [{"name": ""}]},
]
# A yes-if fish: best from one coast, OK from the other.
SOUND = {
    "slug": "testfish", "body": "mcs", "as_of": "2026-10", "checked": "2027-01-01", "pages": [],
    "word": "Yes if",
    "lines": [{"state": "best", "strong": "line-caught", "text": ""}, {"state": "ok", "strong": "OK", "text": "otherwise"}],
    "ratings": [
        {"rating": 2, "stock": "North Sea", "method": "handline"},
        {"label": "OK", "stock": "Cornwall", "method": "otter trawl"},
        {"rating": 3, "stock": "Iceland", "method": "otter trawl", "uk": False},
    ],
    "coasts": {"North East": ["best"], "South West": ["ok"]},
}
# As cod is: Avoid from the UK, and a best choice from abroad.
ABROAD = {
    **SOUND, "word": "Avoid from UK",
    "lines": [{"state": "avoid", "text": "from UK waters"}, {"state": "best", "text": "if it’s Icelandic"}],
    "ratings": [
        {"rating": 5, "stock": "North Sea", "method": "any"},
        {"rating": 2, "stock": "Iceland", "method": "longline", "uk": False},
    ],
    "coasts": {"North East": ["avoid"], "South West": []},
}


def check(*entries, foods=FOODS, today=TODAY):
    problems: list[str] = []
    warnings: list[str] = []
    checker.check_sustainability(list(entries), foods, KNOWN, today, problems, warnings)
    return problems, warnings


def broken(**changes):
    entry = copy.deepcopy(SOUND)
    entry.update(changes)
    return entry


def rated(*ratings, **changes):
    """SOUND with these numbers as its only ratings, and no coast shown."""
    return broken(ratings=[{"rating": r, "stock": "North Sea", "method": "any"} for r in ratings],
                  coasts={"North East": [], "South West": []}, **changes)


def test_a_sound_entry_passes():
    assert check(SOUND) == ([], [])


def test_the_real_data_passes():
    foods = checker.load(checker.DATA)
    known = {s["key"] for s in checker.load(checker.SOURCES_FILE)}
    entries = checker.load(checker.SUSTAINABILITY_FILE)
    assert len(entries) == sum(f["group"] == "fish" for f in foods) > 0
    problems: list[str] = []
    checker.check_sustainability(entries, foods, known, TODAY, problems, [])
    assert problems == []


BROKEN = {
    "unknown food": ([SOUND, broken(slug="unicorn")], "sustainability/unicorn: no such fish"),
    "a food that is no fish": ([SOUND, broken(slug="kale")], "sustainability/kale: no such fish"),
    "fish without an entry": ([], "Testfish: a fish with no entry"),
    "two entries": ([SOUND, SOUND], "a second entry"),
    "missing key": ([{k: v for k, v in SOUND.items() if k != "word"}], "missing word"),
    "unknown source": ([broken(body="nobody")], "unknown source 'nobody'"),
    "edition is no month": ([broken(as_of="October 2026")], "as_of is an edition"),
    "rating too high": ([rated(6)], "rating 6 for 'North Sea' is not a whole number from 1 to 5"),
    "rating zero": ([rated(0)], "rating 0 "),
    "rating a fraction": ([rated(2.5)], "rating 2.5 "),
    "rating a string": ([rated("2")], "rating '2' "),
    "rating a boolean": ([rated(True)], "rating True "),
    "rating empty": ([rated(None)], "rating None "),
    "no rating and no label": ([broken(ratings=[{"stock": "North Sea"}])], "neither a rating nor a label"),
    "unknown label": ([broken(ratings=SOUND["ratings"] + [{"label": "Good", "stock": "Rockall"}])], "unknown label 'Good'"),
    "uk is true": ([broken(ratings=[{"rating": 2, "stock": "North Sea", "uk": True}])], "uk is false or left out"),
    "word of another group": ([broken(word="Depends where")], "word 'Depends where' is not for the group 'yes-if'"),
    "unknown word": ([broken(word="Go on then")], "word 'Go on then'"),
    "line with nothing behind it": ([rated(2, lines=[{"state": "ok", "text": "otherwise"}])], "the line 'ok' has no rating behind it"),
    "none line on a rated fish": ([broken(lines=[{"state": "none", "text": "Not covered"}])], "the line 'none' has no rating"),
    "yes-if with an avoid line": ([broken(lines=[{"state": "avoid", "text": "from Iceland"}])], "the line 'avoid' has no rating behind it"),
    "coast the food lacks": ([broken(coasts={**SOUND["coasts"], "Rockall": []})], "'Rockall', a ring the food does not show"),
    "coast left out": ([broken(coasts={"North East": ["best"]})], "coasts misses the ring 'South West'"),
    "coast backed only from abroad": ([{**ABROAD, "coasts": {"North East": ["best"], "South West": ["avoid"]}}],
                                      "'North East' shows 'best' with no UK rating behind it"),
}


@pytest.mark.parametrize("entries, expected", BROKEN.values(), ids=BROKEN.keys())
def test_each_rule_fails_alone(entries, expected):
    problems, _ = check(*entries)
    assert len(problems) == 1, problems
    assert expected in problems[0]


ALLOWED = [
    ((1, 3), {"Yes if"}),
    ((2, 5), {"Depends where", "Depends which", "Avoid from UK", "Avoid if wild"}),
    ((4, 5), {"OK at best"}),
    ((5,), {"Avoid"}),
    ((), {"Not rated"}),
]


@pytest.mark.parametrize("ratings, allowed", ALLOWED)
def test_each_group_allows_its_own_words_and_no_others(ratings, allowed):
    every_word = set().union(*checker.FISH_WORDS.values())
    passed = {w for w in every_word if check(rated(*ratings, word=w, lines=[])) == ([], [])}
    assert passed == allowed


def test_a_line_and_a_word_may_rest_on_a_rating_outside_the_uk():
    assert check(ABROAD) == ([], [])


def test_an_unrated_fish_has_a_none_line():
    assert check(rated(word="Not rated", lines=[{"state": "none", "text": "The guide doesn’t cover it"}])) == ([], [])


def test_a_food_of_one_ring_needs_no_coasts():
    foods = [{**FOODS[0], "varieties": [{"name": ""}]}]
    entry = {k: v for k, v in SOUND.items() if k != "coasts"}
    assert check(entry, foods=foods) == ([], [])
    problems, _ = check(entry)
    assert len(problems) == 2, "on a food of two rings, each is missed"


@pytest.mark.parametrize("flag", ["proposed", "no_supply"])
def test_a_ring_no_visitor_sees_has_no_coast(flag):
    hidden = {"name": "Rockall", flag: True}
    foods = [{**FOODS[0], "varieties": FOODS[0]["varieties"] + [hidden]}]
    assert check(SOUND, foods=foods) == ([], []), "and its absence is no fault"
    problems, _ = check(broken(coasts={**SOUND["coasts"], "Rockall": []}), foods=foods)
    assert len(problems) == 1 and "'Rockall', a ring the food does not show" in problems[0]


@pytest.mark.parametrize("flag", ["proposed", "no_supply"])
def test_a_food_with_one_ring_shown_needs_no_coasts(flag):
    foods = [{**FOODS[0], "varieties": [{"name": "North East"}, {"name": "South West", flag: True}]}]
    assert check({k: v for k, v in SOUND.items() if k != "coasts"}, foods=foods) == ([], [])


@pytest.mark.parametrize("today, warns", [(date(2027, 6, 30), False), (date(2027, 7, 1), True), (date(2028, 1, 1), True)])
def test_an_edition_over_eight_months_old_warns_and_does_not_fail(today, warns):
    problems, warnings = check(SOUND, today=today)
    assert problems == []
    assert bool(warnings) is warns
    if warns:
        assert "1 fish rated from the guide's 2026-10 edition" in warnings[0]


@pytest.mark.parametrize("error", [FileNotFoundError("node"), subprocess.CalledProcessError(1, "node")])
def test_no_node_is_a_problem_not_a_pass(monkeypatch, error):
    def fail(_entries):
        raise error
    monkeypatch.setattr(checker, "fish_groups", fail)
    problems, _ = check(SOUND)
    assert len(problems) == 1 and "would not run" in problems[0]


@pytest.mark.parametrize("group, key, where, fails", [
    ("fish", "mcs", "food", True), ("fish", "mcs", "ring", True), ("fish", "mcs_note", "food", True),
    ("fish", "buy", "food", True), ("fish", "buy", "ring", True), ("meat", "buy", "food", False),
])
def test_a_fish_has_no_ratings_or_buy_line_in_foods_yml(group, key, where, fails):
    ring = {"name": "North East"}
    food = {"name": "Testfood", "group": group, "varieties": [ring]}
    (food if where == "food" else ring)[key] = "anything"
    problems: list[str] = []
    checker.check_one_home(food, "Testfood", problems)
    assert bool(problems) is fails
    if fails:
        assert f"{key} belongs in sustainability.yml" in problems[0]


@pytest.mark.parametrize("group, weeks, problem", [
    ("fish", [[1, 13, "in"], [14, 30, "landed"]], ""),
    ("fish", [[1, 13, "in"], [14, 30, "avail"]], "in or landed, never avail"),
    ("herbs", [[1, 13, "in"], [14, 52, "landed"]], ""),
    ("herbs", [[1, 13, "in"], [14, 30, "landed"]], "a plant on sale all year"),
    ("herbs", [[1, 13, "in"], [14, 30, "avail"]], ""),
])
def test_landed_is_for_a_fish_or_a_plant_on_sale_all_year(group, weeks, problem):
    problems: list[str] = []
    checker.check_landed(weeks, group, "Testfood", problems)
    assert len(problems) == bool(problem)
    if problem:
        assert problem in problems[0]
