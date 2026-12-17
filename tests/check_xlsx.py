"""Validate an .xlsx written by js/xlsx.js using only the Python standard library.

Usage: python3 tests/check_xlsx.py tests/.out/sample.xlsx
Checks: the zip and every CRC are intact, every XML part parses, and the
first sheet holds the header row plus the sample records with Vietnamese text.
"""
import sys
import zipfile
import xml.etree.ElementTree as ET

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def main(path):
    with zipfile.ZipFile(path) as z:
        bad = z.testzip()
        assert bad is None, f"corrupt entry: {bad}"
        for name in z.namelist():
            if name.endswith((".xml", ".rels")):
                ET.fromstring(z.read(name))  # raises if not well-formed

        wb = ET.fromstring(z.read("xl/workbook.xml"))
        names = [s.get("name") for s in wb.find("m:sheets", NS)]
        assert names == ["Kết quả BMI", "Bảng phân loại"], names

        sheet = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
        rows = sheet.findall("m:sheetData/m:row", NS)
        assert len(rows) == 3, f"expected header + 2 records, got {len(rows)} rows"
        texts = ["".join(t.text or "" for t in c.iter(f"{{{NS['m']}}}t")) for c in rows[1]]
        assert "Nguyễn Văn A" in texts, texts
        header = ["".join(t.text or "" for t in c.iter(f"{{{NS['m']}}}t")) for c in rows[0]]
        assert header[:3] == ["STT", "Thời gian", "Họ tên"], header

    print(f"OK: {path} ({len(names)} sheets, {len(rows) - 1} records)")


if __name__ == "__main__":
    main(sys.argv[1])
