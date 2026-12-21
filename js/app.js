(function () {
  'use strict';

  var STORE_KEY = 'bmi-tools.records';
  var STD_KEY = 'bmi-tools.standard';
  var GAUGE_MIN = 10;
  var GAUGE_MAX = 45;

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    form: $('bmiForm'), name: $('name'), age: $('age'),
    height: $('height'), heightRange: $('heightRange'),
    weight: $('weight'), weightRange: $('weightRange'), chest: $('chest'),
    hint: $('inputHint'), save: $('saveBtn'), reset: $('resetBtn'),
    result: $('result'), bmiValue: $('bmiValue'), bmiCat: $('bmiCat'),
    gaugeBar: $('gaugeBar'), gaugeMarker: $('gaugeMarker'), gaugeScale: $('gaugeScale'),
    ideal: $('idealRange'), diff: $('diffKg'), advice: $('advice'), ageWarn: $('ageWarn'),
    clsBody: document.querySelector('#clsTable tbody'), stdName: $('stdName'),
    phys: $('phys'), physClass: $('physClass'), physParts: $('physParts'), physNote: $('physNote'),
    physBody: document.querySelector('#physTable tbody'), physGender: $('physGender'),
    histBody: $('histBody'), empty: $('emptyMsg'), count: $('count'),
    exportXlsx: $('exportXlsx'), exportTxt: $('exportTxt'), clear: $('clearBtn'),
    toast: $('toast')
  };

  var state = {
    gender: 'Nam',
    standard: localStorage.getItem(STD_KEY) === 'asia' ? 'asia' : 'who',
    current: null, // { height, weight, chest, ev, phys }
    records: loadRecords()
  };

  function loadRecords() {
    try {
      var r = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(r) ? r.map(refreshRecord) : [];
    } catch (e) { return []; }
  }

  // Records saved by older versions hold a BMI with 1 decimal: work it out again from
  // the stored height and weight, together with everything that depends on it.
  function refreshRecord(r) {
    var ev = r && BMI.evaluate(r.height, r.weight, r.standard);
    return ev ? Object.assign({}, r, bmiFields(ev)) : r;
  }

  function bmiFields(ev) {
    return {
      bmi: ev.bmi,
      category: ev.level.label,
      color: ev.level.color,
      advice: ev.level.advice,
      rangeMin: ev.range.min,
      rangeMax: ev.range.max
    };
  }

  function saveRecords() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.records)); } catch (e) { /* private mode */ }
  }

  function fmt(n) { return String(n).replace('.', ','); }

  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { el.toast.hidden = true; }, 2200);
  }

  function setRadio(group, attr, value) {
    group.forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute(attr) === value)); });
  }

  // ---------- Reading inputs ----------
  function readNumber(input) {
    return BMI.parseNumber(input.value);
  }

  // Keep only digits and a single decimal separator (comma or dot) while typing.
  function sanitizeNumeric(input, allowDecimal) {
    input.addEventListener('input', function () {
      var v = input.value;
      var clean = v.replace(allowDecimal ? /[^\d.,]/g : /\D/g, '');
      if (allowDecimal) {
        var i = clean.search(/[.,]/);
        if (i >= 0) clean = clean.slice(0, i + 1) + clean.slice(i + 1).replace(/[.,]/g, '');
      }
      if (clean === v) return;
      var pos = Math.max(0, (input.selectionStart || 0) - (v.length - clean.length));
      input.value = clean;
      try { input.setSelectionRange(pos, pos); } catch (e) { /* not focused */ }
    });
  }

  // ArrowUp / ArrowDown step the value (Shift = x10), like a number field.
  function addStepper(input, step, min, max) {
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      var cur = readNumber(input);
      if (!isFinite(cur)) cur = parseFloat(input.placeholder.replace(/[^\d.]/g, '')) || min;
      if (input === el.height && cur < 3) cur = BMI.round1(cur * 100); // metres -> cm
      var delta = step * (e.shiftKey ? 10 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
      var next = Math.min(max, Math.max(min, BMI.round1(cur + delta)));
      var text = String(next);
      if (input.value.indexOf(',') >= 0) text = text.replace('.', ',');
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  sanitizeNumeric(el.age, false);
  sanitizeNumeric(el.height, true);
  sanitizeNumeric(el.weight, true);
  sanitizeNumeric(el.chest, true);
  addStepper(el.age, 1, 1, 120);
  addStepper(el.height, 1, 50, 250);
  addStepper(el.weight, 0.5, 2, 300);
  addStepper(el.chest, 1, 40, 200);

  function readHeightCm() {
    var h = readNumber(el.height);
    // Allow typing metres (e.g. 1.7) and convert to cm.
    if (h >= 0.5 && h <= 2.5) return { cm: BMI.round1(h * 100), fromMetres: true };
    return { cm: h, fromMetres: false };
  }

  // ---------- Calculation ----------
  function update() {
    var hr = readHeightCm();
    var h = hr.cm;
    var w = readNumber(el.weight);
    var c = readNumber(el.chest);
    var hint = '';

    if (isFinite(h) && h >= el.heightRange.min && h <= el.heightRange.max) el.heightRange.value = h;
    if (isFinite(w) && w >= el.weightRange.min && w <= el.weightRange.max) el.weightRange.value = w;

    var hasH = el.height.value !== '';
    var hasW = el.weight.value !== '';
    var hasC = el.chest.value !== '';
    var ok = isFinite(h) && isFinite(w) && h >= 50 && h <= 250 && w >= 2 && w <= 300;
    var okC = isFinite(c) && c >= 40 && c <= 200;

    if (hasH && !(isFinite(h) && h >= 50 && h <= 250)) hint = 'Chiều cao hợp lệ từ 50 đến 250 cm.';
    else if (hasW && !(isFinite(w) && w >= 2 && w <= 300)) hint = 'Cân nặng hợp lệ từ 2 đến 300 kg.';
    else if (hasC && !okC) hint = 'Vòng ngực hợp lệ từ 40 đến 200 cm.';
    else if (hr.fromMetres && ok) hint = 'Đã hiểu chiều cao là ' + fmt(h) + ' cm.';

    el.hint.textContent = hint;
    el.hint.classList.toggle('error', hint !== '' && !(hr.fromMetres && ok));
    el.height.classList.toggle('invalid', hasH && !(isFinite(h) && h >= 50 && h <= 250));
    el.weight.classList.toggle('invalid', hasW && !(isFinite(w) && w >= 2 && w <= 300));
    el.chest.classList.toggle('invalid', hasC && !okC);

    var chest = okC ? c : null;
    state.current = ok ? {
      height: h, weight: w, chest: chest,
      ev: BMI.evaluate(h, w, state.standard),
      phys: BMI.evaluatePhysical(state.gender, h, w, chest)
    } : null;
    el.save.disabled = !state.current;
    syncAllClear();
    renderResult();
    renderTable();
    renderPhysical();
  }

  // ---------- Quick clear (×) buttons ----------
  var clearables = [];

  function addClearButton(input) {
    var host = input.parentElement;
    if (!host.classList.contains('num-unit')) {
      host = document.createElement('span');
      host.className = 'input-wrap';
      input.parentNode.insertBefore(host, input);
      host.appendChild(input);
    }
    host.classList.add('has-clear');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'clear-btn';
    btn.tabIndex = -1; // keep Tab moving straight between inputs
    btn.title = 'Xóa';
    btn.setAttribute('aria-label', 'Xóa nội dung ô này');
    // SVG instead of the "×" character: font glyphs sit off-centre in the circle
    btn.innerHTML = '<svg viewBox="0 0 10 10" width="9" height="9" aria-hidden="true">' +
      '<path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
    btn.hidden = true;
    host.appendChild(btn);
    btn.addEventListener('mousedown', function (e) { e.preventDefault(); }); // keep focus in the input
    btn.addEventListener('click', function () {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    });
    input.addEventListener('input', function () { syncClear(input, btn); });
    clearables.push([input, btn]);
  }

  function syncClear(input, btn) {
    btn.hidden = input.value === '' && !(input.validity && input.validity.badInput);
  }

  function syncAllClear() {
    clearables.forEach(function (p) { syncClear(p[0], p[1]); });
  }

  [el.name, el.age, el.height, el.weight, el.chest].forEach(addClearButton);

  // ---------- Click to copy ----------
  // Elements with data-copy copy that text to the clipboard when clicked.
  function setCopy(node, text) {
    if (text === null || text === undefined || text === '') {
      node.removeAttribute('data-copy');
      node.removeAttribute('title');
      node.classList.remove('copyable');
      return;
    }
    node.setAttribute('data-copy', text);
    node.classList.add('copyable');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    // Fallback for http:// or older browsers
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* ignore */ }
      ta.remove();
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  document.addEventListener('click', function (e) {
    var node = e.target.closest ? e.target.closest('[data-copy]') : null;
    if (!node) return;
    var text = node.getAttribute('data-copy');
    copyText(text).then(function () {
      node.classList.remove('copied');
      void node.offsetWidth; // restart the flash animation
      node.classList.add('copied');
      toast('Đã copy: ' + text);
    }, function () {
      toast('Không copy được, hãy bôi đen và nhấn Ctrl+C.');
    });
  });

  // ---------- Rendering ----------
  function renderResult() {
    var cur = state.current;
    var age = parseInt(el.age.value, 10);
    el.ageWarn.hidden = !(age > 0 && age < 20);

    if (!cur) {
      el.result.style.removeProperty('--cat');
      el.bmiValue.textContent = '--';
      el.bmiCat.textContent = 'Nhập chiều cao và cân nặng';
      el.ideal.textContent = '--';
      el.diff.textContent = '--';
      el.advice.textContent = 'BMI được tính tự động ngay khi bạn nhập số liệu.';
      el.gaugeMarker.hidden = true;
      setCopy(el.bmiValue, null);
      setCopy(el.bmiCat, null);
      return;
    }

    var ev = cur.ev;
    el.result.style.setProperty('--cat', ev.level.color);
    el.bmiValue.textContent = BMI.formatBMI(ev.bmi);
    el.bmiCat.textContent = ev.level.label;
    setCopy(el.bmiValue, el.bmiValue.textContent);
    setCopy(el.bmiCat, ev.level.label);
    el.ideal.textContent = fmt(ev.range.min) + ' – ' + fmt(ev.range.max) + ' kg';
    if (ev.diffKg > 0) el.diff.textContent = 'Tăng ' + fmt(ev.diffKg) + ' kg';
    else if (ev.diffKg < 0) el.diff.textContent = 'Giảm ' + fmt(-ev.diffKg) + ' kg';
    else el.diff.textContent = 'Không cần, đang ổn';
    el.advice.textContent = ev.level.advice;

    var pos = (Math.min(Math.max(ev.bmi, GAUGE_MIN), GAUGE_MAX) - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN) * 100;
    el.gaugeMarker.style.left = pos + '%';
    el.gaugeMarker.textContent = BMI.formatBMI(ev.bmi);
    el.gaugeMarker.hidden = false;
  }

  function renderGauge() {
    var std = BMI.STANDARDS[state.standard];
    el.gaugeBar.innerHTML = '';
    el.gaugeScale.innerHTML = '';
    var start = GAUGE_MIN;
    std.levels.forEach(function (lv, i) {
      var end = Math.min(lv.max, GAUGE_MAX);
      if (end <= start) return;
      var seg = document.createElement('span');
      seg.style.width = ((end - start) / (GAUGE_MAX - GAUGE_MIN) * 100) + '%';
      seg.style.background = lv.color;
      seg.title = lv.label + ' (' + lv.range + ')';
      el.gaugeBar.appendChild(seg);
      // Thinness bands (16, 17) are too narrow to label without overlap.
      if (i < std.levels.length - 1 && end >= 18.5) {
        var tick = document.createElement('span');
        tick.style.left = ((end - GAUGE_MIN) / (GAUGE_MAX - GAUGE_MIN) * 100) + '%';
        tick.textContent = fmt(end);
        el.gaugeScale.appendChild(tick);
      }
      start = end;
    });
  }

  function renderTable() {
    var std = BMI.STANDARDS[state.standard];
    var active = state.current ? state.current.ev.level.index : -1;
    el.stdName.textContent = 'Chuẩn ' + std.name;
    el.clsBody.innerHTML = '';
    std.levels.forEach(function (lv, i) {
      var tr = document.createElement('tr');
      if (i === active) tr.className = 'active';
      var td1 = document.createElement('td');
      td1.textContent = lv.range;
      setCopy(td1, lv.range);
      var td2 = document.createElement('td');
      var dot = document.createElement('i');
      dot.className = 'dot';
      dot.style.background = lv.color;
      td2.appendChild(dot);
      td2.appendChild(document.createTextNode(lv.label));
      setCopy(td2, lv.label);
      tr.appendChild(td1);
      tr.appendChild(td2);
      el.clsBody.appendChild(tr);
    });
  }

  // Physical class (thể lực): summary in the result card and the table in the right column.
  function renderPhysical() {
    var P = BMI.PHYSICAL;
    var cur = state.current;
    var p = cur ? cur.phys : null;
    var values = { height: cur && cur.height, weight: cur && cur.weight, chest: cur && cur.chest };

    el.phys.style.setProperty('--cat', p ? p.color : '#94a3b8');
    el.physClass.textContent = p ? 'Loại ' + p.roman : '--';
    setCopy(el.physClass, p ? 'Loại ' + p.roman : null);

    el.physParts.innerHTML = '';
    P.metrics.forEach(function (m) {
      var li = document.createElement('li');
      var idx = p ? p.parts[m.key] : null;
      var name = document.createElement('span');
      name.className = 'pp-name';
      name.textContent = m.name;
      var val = document.createElement('span');
      val.className = 'pp-val';
      val.textContent = values[m.key] ? fmt(values[m.key]) + ' ' + m.unit : '--';
      var cls = document.createElement('span');
      cls.className = 'pp-cls';
      if (idx !== null && idx !== undefined) {
        cls.textContent = P.classes[idx].roman;
        cls.style.setProperty('--c', P.classes[idx].color);
      } else {
        cls.textContent = '–';
        cls.classList.add('none');
      }
      if (p && idx === p.index) li.className = 'lowest';
      li.appendChild(name);
      li.appendChild(val);
      li.appendChild(cls);
      el.physParts.appendChild(li);
    });

    if (!p) el.physNote.textContent = 'Nhập chiều cao, cân nặng và vòng ngực để xếp loại thể lực.';
    else if (!p.complete) el.physNote.textContent = 'Chưa nhập vòng ngực: tạm xếp theo chiều cao và cân nặng.';
    else el.physNote.textContent = 'Xếp theo chỉ tiêu thấp nhất trong 3 chỉ tiêu, bảng dành cho ' + (state.gender === 'Nữ' ? 'nữ' : 'nam') + '.';

    // Reference table for the selected gender
    var lim = P.limits[state.gender];
    el.physGender.textContent = 'Bảng dành cho ' + (state.gender === 'Nữ' ? 'nữ' : 'nam');
    el.physBody.innerHTML = '';
    P.classes.forEach(function (c, i) {
      var tr = document.createElement('tr');
      if (p && i === p.index) tr.className = 'active';
      var td = document.createElement('td');
      var dot = document.createElement('i');
      dot.className = 'dot';
      dot.style.background = c.color;
      td.appendChild(dot);
      td.appendChild(document.createTextNode(c.roman));
      setCopy(td, 'Loại ' + c.roman);
      tr.appendChild(td);
      P.metrics.forEach(function (m) {
        var cell = document.createElement('td');
        var text = BMI.physicalRange(lim[m.key], i);
        cell.textContent = text;
        setCopy(cell, text);
        if (p && p.parts[m.key] === i) cell.classList.add('hit'); // where this person's value falls
        tr.appendChild(cell);
      });
      el.physBody.appendChild(tr);
    });
  }

  var HIST_LABELS = ['STT', 'Thời gian', 'Họ tên', 'Giới tính', 'Tuổi', 'Cao (cm)', 'Nặng (kg)', 'Ngực (cm)',
    'BMI', 'Phân loại', 'Chuẩn', 'Thể lực'];

  function renderHistory() {
    el.histBody.innerHTML = '';
    state.records.forEach(function (r, i) {
      var tr = document.createElement('tr');
      var bmiText = BMI.formatBMI(r.bmi);
      var cells = [i + 1, BMIExport.formatTime(r.time), r.name || '–', r.gender || '–', r.age || '–',
        fmt(r.height), fmt(r.weight), r.chest ? fmt(r.chest) : '–', bmiText,
        { tag: r.category, color: r.color },
        r.standardShort || r.standardName,
        r.physicalRoman ? { tag: 'Loại ' + r.physicalRoman + (r.physicalComplete ? '' : ' (tạm)'), color: r.physicalColor,
          copy: 'Loại ' + r.physicalRoman } : '–'];
      cells.forEach(function (c, ci) {
        var td = document.createElement('td');
        td.setAttribute('data-label', HIST_LABELS[ci]); // used by the mobile card layout
        if (c && c.tag) {
          var tag = document.createElement('span');
          tag.className = 'tag';
          tag.style.setProperty('--c', c.color || '#64748b');
          tag.textContent = c.tag;
          setCopy(tag, c.copy || c.tag);
          td.appendChild(tag);
        } else {
          td.textContent = c;
          if (c === bmiText) { td.className = 'bmi-cell'; setCopy(td, c); }
        }
        tr.appendChild(td);
      });
      var tdDel = document.createElement('td');
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn';
      del.title = 'Xóa dòng này';
      del.setAttribute('aria-label', 'Xóa dòng ' + (i + 1));
      del.innerHTML = '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">' +
        '<path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
      del.addEventListener('click', function () {
        state.records.splice(i, 1);
        saveRecords();
        renderHistory();
      });
      tdDel.appendChild(del);
      tr.appendChild(tdDel);
      el.histBody.appendChild(tr);
    });
    el.count.textContent = state.records.length;
    el.empty.hidden = state.records.length > 0;
  }

  // ---------- Records & export ----------
  function makeRecord() {
    var cur = state.current;
    if (!cur) return null;
    var ev = cur.ev;
    var p = cur.phys;
    return Object.assign({
      time: Date.now(),
      name: el.name.value.trim(),
      gender: state.gender,
      age: el.age.value ? parseInt(el.age.value, 10) : '',
      height: cur.height,
      weight: cur.weight,
      chest: cur.chest || '',
      standard: ev.standard.id,
      standardName: ev.standard.name,
      standardShort: ev.standard.shortName,
      physical: BMI.physicalText(p),
      physicalRoman: p ? p.roman : '',
      physicalColor: p ? p.color : '',
      physicalComplete: p ? p.complete : false
    }, bmiFields(ev));
  }

  function recordsForExport() {
    if (state.records.length) return state.records;
    var r = makeRecord();
    return r ? [r] : [];
  }

  function download(data, filename, mime) {
    var blob = new Blob([data], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function doExport(kind) {
    var recs = recordsForExport();
    if (!recs.length) {
      toast('Chưa có dữ liệu để xuất. Hãy nhập chiều cao và cân nặng.');
      return;
    }
    var name = 'bmi-ket-qua-' + BMIExport.fileStamp();
    if (kind === 'xlsx') {
      download(XLSX.build(BMIExport.buildSheets(recs)), name + '.xlsx', XLSX.MIME);
    } else {
      download('﻿' + BMIExport.buildTxt(recs), name + '.txt', 'text/plain;charset=utf-8');
    }
    toast('Đã xuất ' + recs.length + ' kết quả ra file ' + (kind === 'xlsx' ? 'Excel' : 'TXT') + '.');
  }

  // ---------- Events ----------
  var genderBtns = Array.prototype.slice.call(document.querySelectorAll('[data-gender]'));
  genderBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.gender = b.getAttribute('data-gender');
      setRadio(genderBtns, 'data-gender', state.gender);
      update(); // the physical table differs for men and women
    });
  });

  var stdBtns = Array.prototype.slice.call(document.querySelectorAll('[data-std]'));
  stdBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.standard = b.getAttribute('data-std');
      try { localStorage.setItem(STD_KEY, state.standard); } catch (e) { /* ignore */ }
      setRadio(stdBtns, 'data-std', state.standard);
      renderGauge();
      update();
    });
  });

  el.height.addEventListener('input', update);
  el.weight.addEventListener('input', update);
  el.chest.addEventListener('input', update);
  el.age.addEventListener('input', renderResult);
  el.heightRange.addEventListener('input', function () { el.height.value = el.heightRange.value; update(); });
  el.weightRange.addEventListener('input', function () { el.weight.value = el.weightRange.value; update(); });

  el.form.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = makeRecord();
    if (!r) return;
    state.records.push(r);
    saveRecords();
    renderHistory();
    toast('Đã lưu: BMI ' + BMI.formatBMI(r.bmi) + ' – ' + r.category);
  });

  el.reset.addEventListener('click', function () {
    el.form.reset();
    el.heightRange.value = 165;
    el.weightRange.value = 60;
    state.gender = 'Nam';
    setRadio(genderBtns, 'data-gender', state.gender);
    update();
    el.height.focus();
  });

  el.exportXlsx.addEventListener('click', function () { doExport('xlsx'); });
  el.exportTxt.addEventListener('click', function () { doExport('txt'); });
  el.clear.addEventListener('click', function () {
    if (!state.records.length) return;
    if (!confirm('Xóa toàn bộ ' + state.records.length + ' kết quả đã lưu?')) return;
    state.records = [];
    saveRecords();
    renderHistory();
  });

  // ---------- Theme ----------
  var THEME_KEY = 'bmi-tools.theme';
  var themeBtn = $('themeBtn');
  var darkQuery = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;

  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var dark = t === 'dark';
    themeBtn.setAttribute('aria-label', dark ? 'Chuyển chế độ sáng' : 'Chuyển chế độ tối');
    themeBtn.title = dark ? 'Chế độ sáng' : 'Chế độ tối';
  }

  themeBtn.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    applyTheme(next);
  });

  // Follow the system setting until the user picks a theme themselves.
  if (darkQuery && darkQuery.addEventListener) {
    darkQuery.addEventListener('change', function (e) {
      var saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (err) { /* ignore */ }
      if (!saved) applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  // ---------- Init ----------
  applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  $('year').textContent = new Date().getFullYear();
  setRadio(stdBtns, 'data-std', state.standard);
  renderGauge();
  renderHistory();
  update();
})();
