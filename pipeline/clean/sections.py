"""Keep table geometry for review and readable section text for draft records."""

import re


def clean(node):
    return " ".join(node.get_text(" ", strip=True).split())


def table_rows(table):
    rows = []
    for tr in table.find_all("tr"):
        if tr.find_parent("table") is not table:
            continue
        cells = []
        for cell in tr.find_all(["th", "td"], recursive=False):
            item = {"text": clean(cell)}
            for attr in ("rowspan", "colspan"):
                if cell.has_attr(attr):
                    item[attr] = int(cell[attr])
            cells.append(item)
        if cells:
            rows.append(cells)
    return rows


def section(body):
    original = clean(body)
    separator = "\ue000"
    while separator in original:
        separator += "\ue000"
    layouts = []
    for table in body.find_all("table"):
        if table.find_parent("table") is not None:
            continue
        if not clean(table):
            table.decompose()
            continue
        rows = table_rows(table)
        layout = {"rows": rows}
        if table.find("table"):
            layout["nested"] = True
        layouts.append(layout)
        lines = [separator.join(cell["text"] for cell in row) for row in rows]
        table.replace_with("\n" + "\n".join(lines) + "\n")
        # Descendant tables are already represented in the parent cell.
    for br in body.find_all("br"):
        br.replace_with("\n")
    for block in body.select("p, li, div"):
        block.insert_after("\n")
    lines = [" ".join(line.split()) for line in body.get_text().splitlines() if line.strip()]
    value = "\n".join(lines)
    if re.sub(r"\s", "", original) != re.sub(r"\s", "", value.replace(separator, "")):
        raise ValueError("Section text changed during cleaning")
    if not value or value.casefold() == "data not available":
        return None, []
    return value.replace(separator, " | "), layouts
