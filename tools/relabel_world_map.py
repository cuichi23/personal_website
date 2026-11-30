#!/usr/bin/env python3
"""Add Spanish and French names to the website's copy of ``world.json``.

The world map is generated in the Android app's repository by
``tools/build_world_map.py``, which emits German and English only. The website
runs the same applet in four languages, so a Spanish or French visitor got an
English name under a Spanish interface. This script closes that gap **without
touching a single coordinate**: it reads the existing file, adds ``es``/``fr``
(and ``nes``/``nfr`` on the capitals), and refuses to write if any geometry
moved. It is the world's counterpart to ``build_europe_map.py --relabel``.

Almost every name comes out of the data. Natural Earth carries NAME_ES and
NAME_FR beside NAME_EN on countries, populated places, marine polygons and
geography regions, exactly as it carries NAME_DE. Two layers have no names at
all in Natural Earth -- the rivers the generator names by hand, and the
landmarks, which are not a Natural Earth layer -- so those sit in the two
tables below and are the part a human has to get right.

Usage:

    python3 -I tools/relabel_world_map.py <natural-earth-dir> [world.json]

The input directory holds four public-domain files, the same ones the world
generator uses, downloaded from
https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/

    ne_50m_admin_0_countries.geojson
    ne_50m_populated_places.geojson
    ne_50m_geography_marine_polys.geojson
    ne_50m_geography_regions_polys.geojson

They are not kept in the repository, so download them again before re-running.

The capital note is written as a label, "capital: Japón" and
"capitale : Japon", rather than as the sentence the German and English use.
Spanish and French both want an article there -- *del* Reino Unido, *du*
Japon, *des* États-Unis -- and getting that right for 183 countries is 183
decisions this script has no source for. A label is correct and needs none.
The Europe map spells the sentence out because its country list is short
enough to hold the articles by hand; see COUNTRY_OF_ES_FR there.
"""

import json
import os
import re
import sys

# --------------------------------------------------------------- hand tables
#
# English name -> (Spanish, French). These two layers carry no names in
# Natural Earth, so unlike everything else below they are not data: they are
# translations, and they are the part of this file to check.

RIVERS_ES_FR = {
    "Nile": ("Nilo", "Nil"),
    "Amazon": ("Amazonas", "Amazone"),
    "Yangtze": ("Yangts\u00e9", "Yangts\u00e9"),
    "Mississippi": ("Misisipi", "Mississippi"),
    "Danube": ("Danubio", "Danube"),
    "Volga": ("Volga", "Volga"),
    "Ganges": ("Ganges", "Gange"),
    "Congo": ("Congo", "Congo"),
    "Niger": ("N\u00edger", "Niger"),
    "Rhine": ("Rin", "Rhin"),
    "Mekong": ("Mekong", "M\u00e9kong"),
    "Indus": ("Indo", "Indus"),
    "Amur": ("Amur", "Amour"),
    "Yellow River": ("R\u00edo Amarillo", "Fleuve Jaune"),
    "Ob": ("Obi", "Ob"),
    "Yenisey": ("Yenis\u00e9i", "Ienisse\u00ef"),
    "Lena": ("Lena", "L\u00e9na"),
    "Paran\u00e1": ("Paran\u00e1", "Paran\u00e1"),
    "Orinoco": ("Orinoco", "Or\u00e9noque"),
    "Zambezi": ("Zambeze", "Zamb\u00e8ze"),
    "Euphrates": ("\u00c9ufrates", "Euphrate"),
    "Tigris": ("Tigris", "Tigre"),
    "Colorado": ("Colorado", "Colorado"),
    "Yukon": ("Yuk\u00f3n", "Yukon"),
    "Mackenzie": ("Mackenzie", "Mackenzie"),
    "Murray": ("Murray", "Murray"),
    "Elbe": ("Elba", "Elbe"),
    "Rh\u00f4ne": ("R\u00f3dano", "Rh\u00f4ne"),
    "Loire": ("Loira", "Loire"),
    "Vistula": ("V\u00edstula", "Vistule"),
    "Dnieper": ("Dni\u00e9per", "Dniepr"),
    "S\u00e3o Francisco": ("S\u00e3o Francisco", "S\u00e3o Francisco"),
    "Darling": ("Darling", "Darling"),
    "Brahmaputra": ("Brahmaputra", "Brahmapoutre"),
}

SITES_ES_FR = {
    "Pyramids of Giza": ("Pir\u00e1mides de Guiza", "Pyramides de Gizeh"),
    "Great Wall of China": ("Gran Muralla China",
                            "Grande Muraille de Chine"),
    "Eiffel Tower": ("Torre Eiffel", "Tour Eiffel"),
    "Taj Mahal": ("Taj Mahal", "Taj Mahal"),
    "Machu Picchu": ("Machu Picchu", "Machu Picchu"),
    "Statue of Liberty": ("Estatua de la Libertad",
                          "Statue de la Libert\u00e9"),
    "Colosseum": ("Coliseo", "Colis\u00e9e"),
    "Uluru": ("Uluru", "Uluru"),
    "Mount Everest": ("Monte Everest", "Mont Everest"),
    "Kilimanjaro": ("Kilimanjaro", "Kilimandjaro"),
    "Grand Canyon": ("Gran Ca\u00f1\u00f3n", "Grand Canyon"),
    "Victoria Falls": ("Cataratas Victoria", "Chutes Victoria"),
    "Angkor Wat": ("Angkor Wat", "Angkor Vat"),
    "Petra": ("Petra", "P\u00e9tra"),
    "Christ the Redeemer": ("Cristo Redentor", "Christ R\u00e9dempteur"),
    "Stonehenge": ("Stonehenge", "Stonehenge"),
    "Niagara Falls": ("Cataratas del Ni\u00e1gara", "Chutes du Niagara"),
    "Panama Canal": ("Canal de Panam\u00e1", "Canal de Panama"),
    "Suez Canal": ("Canal de Suez", "Canal de Suez"),
    "Gal\u00e1pagos Islands": ("Islas Gal\u00e1pagos",
                              "\u00celes Gal\u00e1pagos"),
    "Easter Island": ("Isla de Pascua", "\u00cele de P\u00e2ques"),
    "Sagrada Fam\u00edlia": ("Sagrada Familia", "Sagrada Fam\u00edlia"),
    "Acropolis": ("Acr\u00f3polis", "Acropole"),
    "Hagia Sophia": ("Santa Sof\u00eda", "Sainte-Sophie"),
    "Dead Sea": ("Mar Muerto", "Mer Morte"),
    "Lake Baikal": ("Lago Baikal", "Lac Ba\u00efkal"),
    "Mount Fuji": ("Monte Fuji", "Mont Fuji"),
    "Great Barrier Reef": ("Gran Barrera de Coral",
                           "Grande Barri\u00e8re de corail"),
    "Brandenburg Gate": ("Puerta de Brandeburgo", "Porte de Brandebourg"),
    "Chich\u00e9n Itz\u00e1": ("Chich\u00e9n Itz\u00e1",
                              "Chich\u00e9n Itz\u00e1"),
}

SOURCES = [
    "ne_50m_admin_0_countries.geojson",
    "ne_50m_populated_places.geojson",
    "ne_50m_geography_marine_polys.geojson",
    "ne_50m_geography_regions_polys.geojson",
]

# Which layer answers for which category, so a Spanish city name is never
# matched against a Spanish mountain range that happens to share a word.
LAYER_OF = {
    "country": "ne_50m_admin_0_countries.geojson",
    "capital": "ne_50m_populated_places.geojson",
    "water": "ne_50m_geography_marine_polys.geojson",
    "landform": "ne_50m_geography_regions_polys.geojson",
    "mountain": "ne_50m_geography_regions_polys.geojson",
}


def key(name):
    """A name reduced to what two spellings of it have in common.

    Natural Earth ships at least one double space (``Sao  Francisco``) and
    shouts some marine names in capitals, which the world generator title-cases
    on the way in. Both would miss an exact match.
    """
    return re.sub(r"\s+", " ", (name or "")).strip().lower()


def shown(name, like):
    """Natural Earth writes *mar Ar\u00e1bigo* and *mer d'Arabie* the way running
    Spanish and French want them, lower case. These names are not in running
    text here: each one is a chip on its own, beside a capitalised German and
    English one. So the first letter follows the English entry's case."""
    if name and like[:1].isupper() and name[:1].islower():
        return name[0].upper() + name[1:]
    return name


def prop(props, field):
    """Natural Earth spells its fields NAME_EN on some layers, name_en on
    others. Ask for both rather than tracking which layer does which."""
    return (props.get(field.upper()) or props.get(field.lower()) or "").strip()


def read_layer(path):
    """English name -> (Spanish, French) for one Natural Earth file."""
    out = {}
    with open(path, encoding="utf-8") as handle:
        data = json.load(handle)
    for feature in data.get("features", []):
        props = feature.get("properties", {})
        name_en = prop(props, "name_en") or prop(props, "name")
        es = prop(props, "name_es")
        fr = prop(props, "name_fr")
        if not name_en or not (es or fr):
            continue
        out.setdefault(key(name_en), (shown(es or name_en, name_en),
                                      shown(fr or name_en, name_en)))
    return out


def geometry_of(data):
    """Everything this script must not change, as one comparable blob."""
    return json.dumps({
        "view": data["view"],
        "shapes": data["shapes"],
        "rivers": data["rivers"],
        "lakes": data["lakes"],
        "marks": data["marks"],
        "targets": [[item["id"], item.get("t"), item.get("lab"),
                     item.get("hl"), item.get("tier"), item.get("cat")]
                    for item in data["items"]],
    }, sort_keys=True)


def main(argv):
    if len(argv) < 2:
        sys.stderr.write(__doc__)
        return 2
    ne_dir = argv[1]
    out_path = argv[2] if len(argv) > 2 else os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "..", "static", "media", "europe-blind-map", "world.json")
    out_path = os.path.normpath(out_path)

    missing = [name for name in SOURCES
               if not os.path.exists(os.path.join(ne_dir, name))]
    if missing:
        sys.stderr.write("missing Natural Earth files in %s:\n  %s\n"
                         % (ne_dir, "\n  ".join(missing)))
        return 2

    layers = {name: read_layer(os.path.join(ne_dir, name))
              for name in SOURCES}
    with open(out_path, encoding="utf-8") as handle:
        data = json.load(handle)
    before = geometry_of(data)

    countries = layers[LAYER_OF["country"]]
    done = {}
    unmatched = []

    for item in data["items"]:
        cat = item["cat"]
        name_en = item.get("en", "")
        pair = None
        if cat == "river":
            pair = RIVERS_ES_FR.get(name_en)
        elif cat == "site":
            pair = SITES_ES_FR.get(name_en)
        else:
            layer = layers.get(LAYER_OF.get(cat, ""), {})
            pair = layer.get(key(name_en))
            if pair is None:
                # A few items are named after their country rather than
                # carrying their own entry; the country layer answers those.
                pair = countries.get(key(name_en))
        if pair is None:
            unmatched.append("%-9s %s" % (cat, name_en))
            continue
        item["es"], item["fr"] = pair
        done[cat] = done.get(cat, 0) + 1

        # The capital note names the country, so it needs the country's own
        # Spanish and French name, not the city's.
        if cat == "capital" and item.get("nen", "").startswith("capital of "):
            country_en = item["nen"][len("capital of "):]
            got = countries.get(key(country_en))
            if got is None:
                unmatched.append("country of %s" % name_en)
                continue
            item["nes"] = "capital: %s" % got[0]
            item["nfr"] = "capitale\u00a0: %s" % got[1]

    after = geometry_of(data)
    if after != before:
        sys.stderr.write("refusing to write: the geometry changed\n")
        return 1

    with open(out_path, "w", encoding="utf-8") as handle:
        json.dump(data, handle, ensure_ascii=False, separators=(",", ":"))
        handle.write("\n")

    total = len(data["items"])
    named = sum(1 for item in data["items"] if item.get("es") and item.get("fr"))
    print("relabelled %s" % out_path)
    for cat in sorted(done):
        print("  %-9s %d" % (cat, done[cat]))
    print("  %d of %d items now carry all four languages" % (named, total))
    notes = sum(1 for item in data["items"] if item.get("nes"))
    print("  %d capital notes in Spanish and French" % notes)
    if unmatched:
        print("  %d NOT matched:" % len(unmatched))
        for line in unmatched:
            print("    %s" % line)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
