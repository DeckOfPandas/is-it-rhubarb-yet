"""The research pull guards the seasons: the checker's check_pulled passes
_data/ as it is, passes an editorial edit (which the pull keeps), and
fails a season edited by hand (which the pull would undo)."""
import importlib.util
import shutil
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("check_foods", ROOT / "tools" / "check-foods.py")
check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check)


def pulled_problems(tmp_path, monkeypatch, edit=None):
    foods, sources = tmp_path / "foods.yml", tmp_path / "sources.yml"
    shutil.copyfile(ROOT / "_data" / "sources.yml", sources)
    if edit is None:
        shutil.copyfile(ROOT / "_data" / "foods.yml", foods)
    else:
        data = yaml.safe_load(open(ROOT / "_data" / "foods.yml", encoding="utf-8"))
        edit({f["slug"]: f for f in data})
        foods.write_text(yaml.safe_dump(data, sort_keys=False, allow_unicode=True), encoding="utf-8")
    monkeypatch.setattr(check, "DATA", foods)
    monkeypatch.setattr(check, "SOURCES_FILE", sources)
    problems = []
    check.check_pulled(problems)
    return problems


def test_the_data_as_it_stands_is_the_pull(tmp_path, monkeypatch):
    assert pulled_problems(tmp_path, monkeypatch) == []


def test_an_editorial_edit_survives_the_pull(tmp_path, monkeypatch):
    def edit(by):
        by["rhubarb"]["colour"] = "#ff2d79"
        by["rhubarb"]["said"] = "Rhubarb, obviously"
        by["mackerel"]["varieties"][0]["notes"] = ["A note Helen wrote."]
    assert pulled_problems(tmp_path, monkeypatch, edit) == []


def test_a_season_edited_by_hand_fails(tmp_path, monkeypatch):
    def edit(by):
        by["mackerel"]["varieties"][0]["weeks"] = [[1, 52, "in"]]
    problems = pulled_problems(tmp_path, monkeypatch, edit)
    assert len(problems) == 1
    assert problems[0].startswith("mackerel/North East: weeks: differs from the research")


def lines(name):
    """Every research line by (slug, line name) in one of research/data's files."""
    data = yaml.safe_load(open(ROOT / "research" / "data" / f"{name}.yml", encoding="utf-8"))
    return {(f["slug"], l["name"]): l for f in data for l in f["lines"]}


FISH = {k: l for g in ("fish-round", "fish-flat-cephalopods", "shellfish") for k, l in lines(g).items()}
NORTH_EAST = {slug: l for (slug, coast), l in FISH.items() if coast == "NE"}


@pytest.mark.parametrize("slug, coast, weeks, chart", [
    ("hake", "NE", [[1, 8, "avail"], [9, 52, "in"]], "northumberland"),
    ("monkfish", "NE", [[1, 48, "in"], [49, 52, "avail"]], "northumberland"),
    ("red-mullet", "NE", [[23, 35, "in"], [36, 39, "avail"], [40, 52, "in"]], "northumberland"),
    ("hake", "SE", [[5, 8, "avail"], [9, 43, "in"], [44, 48, "avail"]], "bnfs"),
    ("mackerel", "SE", [[1, 8, "avail"], [14, 48, "in"]], "bnfs"),
    ("sardines", "SE", [[1, 8, "avail"], [31, 52, "in"]], "bnfs"),
])
def test_a_fishmongers_weaker_weeks_are_not_in_season(slug, coast, weeks, chart):
    assert FISH[slug, coast]["weeks"] == weeks
    assert f"helen-{chart}-chart" in FISH[slug, coast]["sources"]


def test_mackerel_in_the_north_east_is_what_is_landed_there():
    assert NORTH_EAST["mackerel"]["weeks"] == [[18, 22, "avail"], [23, 35, "in"], [36, 43, "avail"]]
    site = next(f for f in yaml.safe_load(open(ROOT / "_data" / "foods.yml", encoding="utf-8")) if f["slug"] == "mackerel")
    ring = next(v for v in site["varieties"] if v["name"] == "North East")
    assert ring["weeks"] == [[18, 22, "landed"], [23, 35, "in"], [36, 43, "landed"]], "the pull writes a fish's avail weeks as landed"
    assert "northumberland" in ring["sources"]


@pytest.mark.parametrize("slug", ["langoustines", "squid", "scallops"])
def test_a_north_east_fish_landed_all_year_cites_the_north_easts_own_chart(slug):
    assert "helen-northumberland-chart" in NORTH_EAST[slug]["sources"]


def test_off_peak_plants_are_on_sale_all_year():
    flagged = [l for g in ("foraged", "fungi-herbs", "brassicas-leaves") for l in lines(g).values() if l.get("off_peak")]
    assert len(flagged) == 10
    for l in flagged:
        assert sum(b - a + 1 for a, b, s in l["weeks"] if s in ("in", "avail")) == 52
