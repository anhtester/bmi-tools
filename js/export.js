/* Turns saved BMI records into Excel sheets and plain text. */
(function (root) {
  'use strict';

  var BMI = root.BMI || (typeof require !== 'undefined' ? require('./bmi.js') : null);

  var HEADERS = ['STT', 'Thời gian', 'Họ tên', 'Giới tính', 'Tuổi', 'Chiều cao (cm)',
    'Cân nặng (kg)', 'Vòng ngực (cm)', 'BMI', 'Phân loại BMI', 'Chuẩn phân loại', 'Thể lực',
    'Cân nặng lý tưởng (kg)', 'Lời khuyên'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function formatTime(ts) {
    var d = new Date(ts);
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function fileStamp(d) {
    d = d || new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
  }

  function num(n) {
    return String(n).replace('.', ',');
  }

  function idealText(r) {
    return num(r.rangeMin) + ' – ' + num(r.rangeMax);
  }

  function buildSheets(records) {
    var rows = [HEADERS.map(function (h) { return { v: h, s: 'head' }; })];
    records.forEach(function (r, i) {
      rows.push([
        i + 1,
        formatTime(r.time),
        r.name || '',
        r.gender || '',
        r.age ? Number(r.age) : '',
        r.height,
        r.weight,
        r.chest ? Number(r.chest) : '',
        { v: r.bmi, s: 'dec1' },
        r.category,
        r.standardName,
        r.physical || '',
        idealText(r),
        r.advice || ''
      ]);
    });

    var table = [[{ v: 'Chuẩn', s: 'head' }, { v: 'Chỉ số BMI', s: 'head' }, { v: 'Phân loại', s: 'head' }]];
    ['who', 'asia'].forEach(function (id) {
      var std = BMI.STANDARDS[id];
      std.levels.forEach(function (lv, i) {
        table.push([i === 0 ? { v: std.name, s: 'bold' } : '', lv.range, lv.label]);
      });
      table.push([]);
    });
    table.push(['Công thức: BMI = Cân nặng (kg) / [Chiều cao (m)]²']);
    table.push(['Bảng phân loại áp dụng cho người trưởng thành (từ 20 tuổi). BMI chỉ mang tính tham khảo, không thay thế chẩn đoán của bác sĩ.']);
    table.push([]);
    table.push([]);

    // Physical classification table: one block of columns per gender
    var P = BMI.PHYSICAL;
    var head = [{ v: 'Phân loại thể lực', s: 'head' }];
    ['Nam', 'Nữ'].forEach(function (g) {
      P.metrics.forEach(function (m) { head.push({ v: g + ': ' + m.name + ' (' + m.unit + ')', s: 'head' }); });
    });
    table.push(head);
    P.classes.forEach(function (c, i) {
      var row = [{ v: 'Loại ' + c.roman + ' – ' + c.label, s: 'bold' }];
      ['Nam', 'Nữ'].forEach(function (g) {
        P.metrics.forEach(function (m) { row.push(BMI.physicalRange(P.limits[g][m.key], i)); });
      });
      table.push(row);
    });
    table.push(['Loại thể lực lấy theo chỉ tiêu thấp nhất trong 3 chỉ tiêu: chiều cao, cân nặng, vòng ngực.']);

    return [
      { name: 'Kết quả BMI', widths: [6, 18, 22, 10, 7, 15, 14, 15, 8, 16, 34, 34, 22, 70], rows: rows, freezeHeader: true },
      { name: 'Bảng phân loại', widths: [38, 18, 18, 18, 18, 18, 18], rows: table, freezeHeader: true }
    ];
  }

  function buildTxt(records) {
    var line = '='.repeat(60);
    var out = [];
    out.push(line);
    out.push('  KẾT QUẢ CHỈ SỐ BMI - BMI Tools');
    out.push('  Xuất lúc: ' + formatTime(Date.now()) + '   |   Số bản ghi: ' + records.length);
    out.push(line);
    records.forEach(function (r, i) {
      out.push('');
      out.push('#' + (i + 1) + '  ' + formatTime(r.time) + (r.name ? '  -  ' + r.name : ''));
      if (r.gender || r.age) {
        out.push('   Giới tính   : ' + (r.gender || '-') + (r.age ? '   |   Tuổi: ' + r.age : ''));
      }
      out.push('   Chiều cao   : ' + num(r.height) + ' cm');
      out.push('   Cân nặng    : ' + num(r.weight) + ' kg');
      if (r.chest) out.push('   Vòng ngực   : ' + num(r.chest) + ' cm');
      out.push('   Chỉ số BMI  : ' + num(r.bmi.toFixed(1)));
      out.push('   Phân loại   : ' + r.category + '  (chuẩn ' + r.standardName + ')');
      if (r.physical) out.push('   Thể lực     : ' + r.physical);
      out.push('   Cân nặng lý tưởng: ' + idealText(r) + ' kg');
      if (r.advice) out.push('   Lời khuyên  : ' + r.advice);
      out.push('-'.repeat(60));
    });
    out.push('');
    out.push('Công thức: BMI = Cân nặng (kg) / [Chiều cao (m)]²');
    out.push('Lưu ý: BMI chỉ mang tính tham khảo, không thay thế chẩn đoán của bác sĩ.');
    return out.join('\r\n') + '\r\n';
  }

  var api = { buildSheets: buildSheets, buildTxt: buildTxt, formatTime: formatTime, fileStamp: fileStamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BMIExport = api;
})(this);
