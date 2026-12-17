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

test('calcBMI rounds to 1 decimal', () => {
  assert.equal(BMI.calcBMI(170, 65), 22.5);
  assert.equal(BMI.calcBMI(175, 70), 22.9);
  assert.equal(BMI.calcBMI(160, 59), 23);
  assert.ok(Number.isNaN(BMI.calcBMI(0, 60)));
  assert.ok(Number.isNaN(BMI.calcBMI(170, 0)));
});

test('WHO thresholds (lower bound inclusive)', () => {
  const cases = [
    [15.9, 'Gầy độ III'], [16, 'Gầy độ II'], [16.9, 'Gầy độ II'], [17, 'Gầy độ I'],
    [18.4, 'Gầy độ I'], [18.5, 'Bình thường'], [24.9, 'Bình thường'], [25, 'Thừa cân'],
    [29.9, 'Thừa cân'], [30, 'Béo phì độ I'], [34.9, 'Béo phì độ I'], [35, 'Béo phì độ II'],
    [39.9, 'Béo phì độ II'], [40, 'Béo phì độ III'], [60, 'Béo phì độ III'],
  ];
  for (const [bmi, expected] of cases) assert.equal(label(bmi, 'who'), expected, `BMI ${bmi}`);
});

test('Asia-Pacific (IDI & WPRO) thresholds', () => {
  const cases = [
    [18.4, 'Thiếu cân'], [18.5, 'Bình thường'], [22.9, 'Bình thường'], [23, 'Thừa cân'],
    [24.9, 'Thừa cân'], [25, 'Béo phì độ I'], [29.9, 'Béo phì độ I'], [30, 'Béo phì độ II'],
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
  assert.deepEqual(BMI.healthyRange(170, 'who'), { min: 53.5, max: 72 });
  assert.deepEqual(BMI.healthyRange(170, 'asia'), { min: 53.5, max: 66.2 });
  assert.equal(BMI.evaluate(170, 80, 'asia').diffKg, -13.8);
  assert.equal(BMI.evaluate(170, 50, 'who').diffKg, 3.5);
  assert.equal(BMI.evaluate(170, 65, 'who').diffKg, 0);
  assert.equal(BMI.evaluate(NaN, 65, 'who'), null);
});

function sampleRecords() {
  return [[170, 60, 'Nguyễn Văn A', 'Nam'], [155, 70, 'Trần Thị <B> & "C"', 'Nữ']].map(([h, w, name, gender]) => {
    const e = BMI.evaluate(h, w, 'who');
    return {
      time: Date.UTC(2026, 11, 17, 8, 30), name, gender, age: 30, height: h, weight: w,
      bmi: e.bmi, category: e.level.label, advice: e.level.advice, standard: 'who',
      standardName: e.standard.name, rangeMin: e.range.min, rangeMax: e.range.max,
    };
  });
}

test('TXT export contains every record', () => {
  const txt = EX.buildTxt(sampleRecords());
  assert.match(txt, /Nguyễn Văn A/);
  assert.match(txt, /Chỉ số BMI {2}: 20,8/);
  assert.match(txt, /Phân loại {3}: Thừa cân/);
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
