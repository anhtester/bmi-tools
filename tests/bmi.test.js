// Run: node --test tests/
// Also writes tests/.out/sample.xlsx for tests/check_xlsx.py to validate.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const BMI = require('../js/bmi.js');
const XLSX = require('../js/xlsx.js');
const EX = require('../js/export.js');

const label = (bmi, std) => BMI.classify(bmi, std).label;

test('parseNumber accepts comma and dot decimals', () => {
  assert.equal(BMI.parseNumber('65,5'), 65.5);
  assert.equal(BMI.parseNumber('65.5'), 65.5);
  assert.equal(BMI.parseNumber(' 70 '), 70);
  assert.equal(BMI.parseNumber('65,'), 65); // while typing
  assert.equal(BMI.parseNumber('.5'), 0.5);
  assert.equal(BMI.parseNumber('1,7'), 1.7);
});

test('parseNumber rejects garbage', () => {
  for (const bad of ['', '   ', 'abc', '65abc', '6.5.5', '6,5,5', '-5', '1e3', null, undefined]) {
    assert.ok(Number.isNaN(BMI.parseNumber(bad)), `expected NaN for ${JSON.stringify(bad)}`);
  }
});

test('calcBMI rounds to 2 decimals', () => {
  assert.equal(BMI.calcBMI(170, 65), 22.49);
  assert.equal(BMI.calcBMI(175, 70), 22.86);
  assert.equal(BMI.calcBMI(160, 59), 23.05);
  assert.equal(BMI.calcBMI(160, 64), 25);
  assert.ok(Number.isNaN(BMI.calcBMI(0, 60)));
  assert.ok(Number.isNaN(BMI.calcBMI(170, 0)));
});

test('formatBMI always shows 2 decimals with a comma', () => {
  assert.equal(BMI.formatBMI(24.45), '24,45');
  assert.equal(BMI.formatBMI(22.5), '22,50');
  assert.equal(BMI.formatBMI(25), '25,00');
});

test('WHO thresholds (lower bound inclusive)', () => {
  const cases = [
    [15.99, 'Gầy độ III'], [16, 'Gầy độ II'], [16.99, 'Gầy độ II'], [17, 'Gầy độ I'],
    [18.49, 'Gầy độ I'], [18.5, 'Bình thường'], [24.99, 'Bình thường'], [25, 'Thừa cân'],
    [29.99, 'Thừa cân'], [30, 'Béo phì độ I'], [34.99, 'Béo phì độ I'], [35, 'Béo phì độ II'],
    [39.99, 'Béo phì độ II'], [40, 'Béo phì độ III'], [60, 'Béo phì độ III'],
  ];
  for (const [bmi, expected] of cases) assert.equal(label(bmi, 'who'), expected, `BMI ${bmi}`);
});

test('Asia-Pacific (IDI & WPRO) thresholds', () => {
  const cases = [
    [18.49, 'Thiếu cân'], [18.5, 'Bình thường'], [22.99, 'Bình thường'], [23, 'Thừa cân'],
    [24.99, 'Thừa cân'], [25, 'Béo phì độ I'], [29.99, 'Béo phì độ I'], [30, 'Béo phì độ II'],
  ];
  for (const [bmi, expected] of cases) assert.equal(label(bmi, 'asia'), expected, `BMI ${bmi}`);
});

test('every standard covers the whole BMI range with ordered bands', () => {
  for (const std of Object.values(BMI.STANDARDS)) {
    const maxes = std.levels.map((l) => l.max);
    assert.deepEqual([...maxes].sort((a, b) => a - b), maxes, `${std.id} bands out of order`);
    assert.equal(maxes[maxes.length - 1], Infinity, `${std.id} must end at Infinity`);
  }
});

test('healthy range and kg to gain/lose', () => {
  assert.deepEqual(BMI.healthyRange(170, 'who'), { min: 53.5, max: 72.2 });
  assert.deepEqual(BMI.healthyRange(170, 'asia'), { min: 53.5, max: 66.4 });
  assert.equal(BMI.evaluate(170, 80, 'asia').diffKg, -13.6);
  assert.equal(BMI.evaluate(170, 50, 'who').diffKg, 3.5);
  assert.equal(BMI.evaluate(170, 65, 'who').diffKg, 0);
  assert.equal(BMI.evaluate(NaN, 65, 'who'), null);
});

test('healthy range, kg to gain/lose and BMI class always agree', () => {
  for (const std of ['who', 'asia']) {
    for (let h = 50; h <= 250; h++) {
      const { min, max } = BMI.healthyRange(h, std);
      const at = (w) => BMI.evaluate(h, Math.round(w * 10) / 10, std);
      for (const w of [min, max]) assert.equal(at(w).level.label, 'Bình thường', `${std} ${h} cm ${w} kg`);
      for (const w of [min - 0.1, max + 0.1]) assert.notEqual(at(w).level.label, 'Bình thường', `${std} ${h} cm ${w} kg`);
      assert.equal(at(min).diffKg, 0);
      assert.equal(at(max).diffKg, 0);
      assert.equal(at(min - 0.1).diffKg, 0.1);
      assert.equal(at(max + 0.1).diffKg, -0.1);
    }
  }
});

test('physical class of each measurement follows the table (Nam)', () => {
  const L = BMI.PHYSICAL.limits['Nam'];
  const cls = (v, key) => BMI.PHYSICAL.classes[BMI.physicalIndex(v, L[key])].roman;
  const cases = [
    [163, 'height', 'I'], [200, 'height', 'I'], [162, 'height', 'II'], [158, 'height', 'II'],
    [157, 'height', 'III'], [154, 'height', 'III'], [153, 'height', 'IV'], [150, 'height', 'IV'], [149.9, 'height', 'V'],
    [50, 'weight', 'I'], [49.5, 'weight', 'II'], [47, 'weight', 'II'], [46, 'weight', 'III'], [45, 'weight', 'III'],
    [44, 'weight', 'IV'], [41, 'weight', 'IV'], [40, 'weight', 'V'], [39, 'weight', 'V'],
    [82, 'chest', 'I'], [81, 'chest', 'II'], [79, 'chest', 'II'], [78, 'chest', 'III'], [76, 'chest', 'III'],
    [75, 'chest', 'IV'], [74, 'chest', 'IV'], [73, 'chest', 'V'],
  ];
  for (const [v, key, expected] of cases) assert.equal(cls(v, key), expected, `Nam ${key} ${v}`);
});

test('physical class of each measurement follows the table (Nữ)', () => {
  const L = BMI.PHYSICAL.limits['Nữ'];
  const cls = (v, key) => BMI.PHYSICAL.classes[BMI.physicalIndex(v, L[key])].roman;
  const cases = [
    [155, 'height', 'I'], [154, 'height', 'II'], [151, 'height', 'II'], [150, 'height', 'III'], [147, 'height', 'III'],
    [146, 'height', 'IV'], [143, 'height', 'IV'], [142, 'height', 'V'],
    [45, 'weight', 'I'], [44, 'weight', 'II'], [43, 'weight', 'II'], [42, 'weight', 'III'], [40, 'weight', 'III'],
    [39, 'weight', 'IV'], [38, 'weight', 'IV'], [37, 'weight', 'V'],
    [76, 'chest', 'I'], [75, 'chest', 'II'], [74, 'chest', 'II'], [73, 'chest', 'III'], [72, 'chest', 'III'],
    [71, 'chest', 'IV'], [70, 'chest', 'IV'], [69, 'chest', 'V'],
  ];
  for (const [v, key, expected] of cases) assert.equal(cls(v, key), expected, `Nữ ${key} ${v}`);
});

test('range texts match the printed table', () => {
  const N = BMI.PHYSICAL.limits['Nam'];
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => BMI.physicalRange(N.height, i)),
    ['≥ 163', '158 – 162', '154 – 157', '150 – 153', '< 150']);
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => BMI.physicalRange(BMI.PHYSICAL.limits['Nữ'].weight, i)),
    ['≥ 45', '43 – 44', '40 – 42', '38 – 39', '< 38']);
});

test('overall physical class is the lowest of the measurements', () => {
  const p = BMI.evaluatePhysical('Nam', 170, 48, 85);
  assert.equal(p.roman, 'II');
  assert.deepEqual(p.parts, { height: 0, weight: 1, chest: 0 });
  assert.equal(p.complete, true);
  assert.equal(BMI.evaluatePhysical('Nam', 170, 60, 75).roman, 'IV');
  assert.equal(BMI.evaluatePhysical('Nữ', 156, 46, 77).roman, 'I');
  assert.equal(BMI.physicalText(BMI.evaluatePhysical('Nữ', 156, 46, 77)), 'Loại I');
  // Without chest: height and weight only, flagged as incomplete
  const q = BMI.evaluatePhysical('Nam', 160, 60);
  assert.equal(q.roman, 'II');
  assert.equal(q.complete, false);
  assert.equal(BMI.physicalText(q), 'Loại II (chưa đo vòng ngực)');
  assert.equal(BMI.evaluatePhysical('', 170, 60, 80), null);
  assert.equal(BMI.evaluatePhysical('Nam', NaN, 60, 80), null);
});

function sampleRecords() {
  return [[170, 60, 80, 'Nguyễn Văn A', 'Nam'], [155, 70, '', 'Trần Thị <B> & "C"', 'Nữ']].map(([h, w, chest, name, gender]) => {
    const e = BMI.evaluate(h, w, 'who');
    const p = BMI.evaluatePhysical(gender, h, w, chest);
    return {
      time: Date.UTC(2026, 11, 17, 8, 30), name, gender, age: 30, height: h, weight: w, chest,
      bmi: e.bmi, category: e.level.label, advice: e.level.advice, standard: 'who',
      standardName: e.standard.name, rangeMin: e.range.min, rangeMax: e.range.max,
      physical: BMI.physicalText(p),
    };
  });
}

test('TXT export contains every record', () => {
  const txt = EX.buildTxt(sampleRecords());
  assert.match(txt, /Nguyễn Văn A/);
  assert.match(txt, /Chỉ số BMI {2}: 20,76\r\n/);
  assert.match(txt, /Phân loại {3}: Thừa cân/);
  assert.match(txt, /Vòng ngực {3}: 80 cm/);
  assert.match(txt, /Thể lực {5}: Loại II\r\n/); // Nam 170 cm, 60 kg, 80 cm
  assert.match(txt, /Thể lực {5}: Loại I \(chưa đo vòng ngực\)/);
  assert.ok(txt.includes('\r\n'), 'uses Windows line endings for Notepad');
});

test('XLSX export is a valid zip with the expected parts', () => {
  const bytes = XLSX.build(EX.buildSheets(sampleRecords()));
  const buf = Buffer.from(bytes);
  assert.equal(buf.readUInt32LE(0), 0x04034b50, 'starts with a local file header');
  const text = buf.toString('latin1');
  for (const part of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml']) {
    assert.ok(text.includes(part), `missing ${part}`);
  }
  const out = path.join(__dirname, '.out');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'sample.xlsx'), buf);
});
