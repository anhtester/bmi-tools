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

  var api = {
    STANDARDS: STANDARDS,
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
