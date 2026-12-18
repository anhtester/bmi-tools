/* BMI calculation and classification (pure functions, no DOM). */
(function (root) {
  'use strict';

  // Each level: upper bound (exclusive), label, colour, short advice.
  var STANDARDS = {
    who: {
      id: 'who',
      name: 'WHO (người trưởng thành)',
      shortName: 'WHO',
      normalMax: 24.9,
      levels: [
        { max: 16, range: '< 16', label: 'Gầy độ III', color: '#1e40af',
          advice: 'Thiếu cân rất nặng. Nên đi khám dinh dưỡng sớm để tìm nguyên nhân và có chế độ ăn phù hợp.' },
        { max: 17, range: '16 – 16.9', label: 'Gầy độ II', color: '#2563eb',
          advice: 'Thiếu cân mức vừa. Tăng năng lượng khẩu phần, bổ sung đạm và tham khảo ý kiến bác sĩ.' },
        { max: 18.5, range: '17 – 18.4', label: 'Gầy độ I', color: '#60a5fa',
          advice: 'Hơi thiếu cân. Ăn đủ bữa, đa dạng thực phẩm và kết hợp tập luyện tăng cơ.' },
        { max: 25, range: '18.5 – 24.9', label: 'Bình thường', color: '#16a34a',
          advice: 'Cân nặng hợp lý. Duy trì chế độ ăn cân bằng và vận động đều đặn.' },
        { max: 30, range: '25 – 29.9', label: 'Thừa cân', color: '#f59e0b',
          advice: 'Thừa cân. Giảm tinh bột tinh chế, đồ ngọt, tăng vận động ít nhất 150 phút mỗi tuần.' },
        { max: 35, range: '30 – 34.9', label: 'Béo phì độ I', color: '#f97316',
          advice: 'Béo phì độ I, tăng nguy cơ tim mạch, tiểu đường. Nên có kế hoạch giảm cân và kiểm tra sức khỏe.' },
        { max: 40, range: '35 – 39.9', label: 'Béo phì độ II', color: '#ef4444',
          advice: 'Béo phì độ II, nguy cơ bệnh lý cao. Nên được bác sĩ tư vấn chế độ giảm cân.' },
        { max: Infinity, range: '≥ 40', label: 'Béo phì độ III', color: '#b91c1c',
          advice: 'Béo phì nặng, nguy cơ biến chứng rất cao. Cần thăm khám và điều trị chuyên khoa.' }
      ]
    },
    asia: {
      id: 'asia',
      name: 'Châu Á – Thái Bình Dương (IDI & WPRO)',
      shortName: 'IDI & WPRO',
      normalMax: 22.9,
      levels: [
        { max: 18.5, range: '< 18.5', label: 'Thiếu cân', color: '#3b82f6',
          advice: 'Thiếu cân. Tăng năng lượng khẩu phần, bổ sung đạm và tham khảo ý kiến bác sĩ.' },
        { max: 23, range: '18.5 – 22.9', label: 'Bình thường', color: '#16a34a',
          advice: 'Cân nặng hợp lý. Duy trì chế độ ăn cân bằng và vận động đều đặn.' },
        { max: 25, range: '23 – 24.9', label: 'Thừa cân', color: '#f59e0b',
          advice: 'Thừa cân theo chuẩn châu Á. Hạn chế đồ ngọt, chất béo và tăng vận động.' },
        { max: 30, range: '25 – 29.9', label: 'Béo phì độ I', color: '#f97316',
          advice: 'Béo phì độ I, tăng nguy cơ tim mạch, tiểu đường. Nên có kế hoạch giảm cân và kiểm tra sức khỏe.' },
        { max: Infinity, range: '≥ 30', label: 'Béo phì độ II', color: '#dc2626',
          advice: 'Béo phì độ II, nguy cơ bệnh lý cao. Cần thăm khám và được bác sĩ tư vấn giảm cân.' }
      ]
    }
  };

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  /**
   * Parse a number typed by a person: accepts "65,5" and "65.5" (and "65," while typing).
   * Returns NaN for anything else, e.g. "65abc", "6.5.5", "".
   */
  function parseNumber(value) {
    var s = String(value === null || value === undefined ? '' : value).trim().replace(',', '.');
    if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return NaN;
    return parseFloat(s);
  }

  /** BMI = weight (kg) / height (m)^2, rounded to 1 decimal. */
  function calcBMI(heightCm, weightKg) {
    var h = heightCm / 100;
    if (!(h > 0) || !(weightKg > 0)) return NaN;
    return round1(weightKg / (h * h));
  }

  /** Classify a BMI (already rounded) against a standard. */
  function classify(bmi, standardId) {
    var std = STANDARDS[standardId] || STANDARDS.who;
    for (var i = 0; i < std.levels.length; i++) {
      if (bmi < std.levels[i].max) {
        return Object.assign({ index: i }, std.levels[i]);
      }
    }
    return null;
  }

  /** Healthy weight range (kg) for a height, according to the standard's "normal" band. */
  function healthyRange(heightCm, standardId) {
    var std = STANDARDS[standardId] || STANDARDS.who;
    var h = heightCm / 100;
    return { min: round1(18.5 * h * h), max: round1(std.normalMax * h * h) };
  }

  /** Full evaluation; returns null if inputs are not usable. */
  function evaluate(heightCm, weightKg, standardId) {
    var bmi = calcBMI(heightCm, weightKg);
    if (!isFinite(bmi)) return null;
    var std = STANDARDS[standardId] || STANDARDS.who;
    var level = classify(bmi, std.id);
    var range = healthyRange(heightCm, std.id);
    var diff = 0;
    if (weightKg < range.min) diff = round1(range.min - weightKg);
    else if (weightKg > range.max) diff = -round1(weightKg - range.max);
    return {
      bmi: bmi,
      standard: std,
      level: level,
      range: range,
      diffKg: diff // >0 need to gain, <0 need to lose, 0 within range
    };
  }

  // ---------- Physical classification (thể lực) ----------
  // Five classes from height, weight and chest circumference, separate tables for men and women.
  var PHYSICAL = {
    classes: [
      { roman: 'I', label: 'Rất khỏe', color: '#16a34a' },
      { roman: 'II', label: 'Khỏe', color: '#65a30d' },
      { roman: 'III', label: 'Trung bình', color: '#f59e0b' },
      { roman: 'IV', label: 'Yếu', color: '#f97316' },
      { roman: 'V', label: 'Rất yếu', color: '#dc2626' }
    ],
    metrics: [
      { key: 'height', name: 'Chiều cao', unit: 'cm' },
      { key: 'weight', name: 'Cân nặng', unit: 'kg' },
      { key: 'chest', name: 'Vòng ngực', unit: 'cm' }
    ],
    // Lowest value (inclusive) for classes I, II, III, IV; anything below the last is class V.
    limits: {
      'Nam': { height: [163, 158, 154, 150], weight: [50, 47, 45, 41], chest: [82, 79, 76, 74] },
      'Nữ': { height: [155, 151, 147, 143], weight: [45, 43, 40, 38], chest: [76, 74, 72, 70] }
    }
  };

  /** Class index 0..4 (I..V) of one measurement against its four lower bounds. */
  function physicalIndex(value, bounds) {
    for (var i = 0; i < bounds.length; i++) {
      if (value >= bounds[i]) return i;
    }
    return bounds.length;
  }

  /** Range text of class i for one measurement, e.g. "≥ 163", "158 – 162", "< 150". */
  function physicalRange(bounds, i) {
    if (i === 0) return '≥ ' + bounds[0];
    if (i >= bounds.length) return '< ' + bounds[bounds.length - 1];
    return bounds[i] + ' – ' + (bounds[i - 1] - 1);
  }

  /**
   * Physical class from gender ('Nam' | 'Nữ'), height, weight and (optional) chest.
   * The overall class is the lowest class among the measurements given.
   * Returns null without gender, height or weight.
   */
  function evaluatePhysical(gender, heightCm, weightKg, chestCm) {
    var lim = PHYSICAL.limits[gender];
    if (!lim || !(heightCm > 0) || !(weightKg > 0)) return null;
    var parts = {
      height: physicalIndex(heightCm, lim.height),
      weight: physicalIndex(weightKg, lim.weight),
      chest: chestCm > 0 ? physicalIndex(chestCm, lim.chest) : null
    };
    var index = Math.max(parts.height, parts.weight, parts.chest === null ? 0 : parts.chest);
    return Object.assign({ index: index, parts: parts, complete: parts.chest !== null, gender: gender },
      PHYSICAL.classes[index]);
  }

  /** "Loại II – Khỏe", plus a note when the chest measurement is missing. */
  function physicalText(p) {
    if (!p) return '';
    return 'Loại ' + p.roman + ' – ' + p.label + (p.complete ? '' : ' (chưa đo vòng ngực)');
  }

  var api = {
    STANDARDS: STANDARDS,
    PHYSICAL: PHYSICAL,
    evaluatePhysical: evaluatePhysical,
    physicalIndex: physicalIndex,
    physicalRange: physicalRange,
    physicalText: physicalText,
    parseNumber: parseNumber,
    calcBMI: calcBMI,
    classify: classify,
    healthyRange: healthyRange,
    evaluate: evaluate,
    round1: round1
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BMI = api;
})(this);
