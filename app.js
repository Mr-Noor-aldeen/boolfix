(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE = [
    'id,name,subscribed,active',
    '1,Ana,Yes,Y',
    '2,Ben,TRUE,true',
    '3,Cara,1,1',
    '4,Dan,no,N',
    '5,Eve,0,FALSE',
    '6,Fay,,y',
    '7,Gus,maybe,نعم'
  ].join('\n');

  var state = { rows: null, output: null, fileName: 'data.csv' };

  function toCSV(rows) {
    return '\uFEFF' + rows.map(function (row) {
      return row.map(function (cell) {
        var s = String(cell == null ? '' : cell);
        return /[",\r\n]/.test(s) || /^[+=@]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n') + '\r\n';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildControls() {
    var head = BOOLFIX.headerNames(state.rows);
    var select = $('column');
    select.innerHTML = '';
    head.forEach(function (name, index) {
      var option = document.createElement('option');
      option.value = String(index);
      option.textContent = name;
      select.appendChild(option);
    });
    var guess = 0;
    head.forEach(function (name, index) {
      if (/subscri|active|flag|enabled|consent|opt|bool|paid|verified/i.test(name)) guess = index;
    });
    select.value = String(guess);
  }

  function load(text, name) {
    var rows = BOOLFIX.parseCsv(text);
    if (!rows.length) { alert('That file is empty.'); return; }
    state.rows = rows;
    if (name) state.fileName = name;
    buildControls();
    $('workspace').classList.remove('hidden');
    $('result').classList.remove('hidden');
    render();
    $('workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    if (!state.rows) return;
    var out = BOOLFIX.fixColumn(state.rows, { column: $('column').value, target: $('target').value });
    var column = Number(out.column);

    if (out.reason) {
      $('summary').innerHTML = '<span class="warn">' + escapeHtml(out.reason) + '</span>';
      $('preview').innerHTML = '';
      $('detail').innerHTML = '';
      $('download').disabled = true;
      state.output = null;
      return;
    }

    var summary = '<span class="count">' + (out.yes + out.no) + '</span> of <span class="count">' + out.total +
      '</span> ' + (out.total === 1 ? 'value' : 'values') + ' read as a yes or a no: <span class="count">' + out.yes + '</span> yes, <span class="count">' +
      out.no + '</span> no, <span class="count">' + out.changed + '</span> rewritten, <span class="count">' +
      out.already + '</span> already right.';
    if (out.empty) summary += ' <span class="count">' + out.empty + '</span> ' + (out.empty === 1 ? 'cell was' : 'cells were') + ' empty.';
    if (out.unknown.length) {
      summary += ' <span class="warn"><span class="count">' + out.unknown.length +
        '</span> ' + (out.unknown.length === 1 ? 'is neither a yes nor a no and kept the text it had.' : 'are neither a yes nor a no and kept the text they had.') + '</span>';
    }
    $('summary').innerHTML = summary;

    var forms = Object.keys(out.forms).sort(function (a, b) { return out.forms[b] - out.forms[a]; });
    var detail = forms.length
      ? '<h3>What the column said</h3><ul class="list">' + forms.map(function (form) {
          return '<li><span class="mono">' + escapeHtml(form) + '</span> ' + out.forms[form] +
            ' time' + (out.forms[form] === 1 ? '' : 's') + '</li>';
        }).join('') + '</ul>'
      : '';
    if (out.unknown.length) {
      detail += '<h3>Left as they were</h3><ul class="list">' + out.unknown.slice(0, 20).map(function (item) {
        return '<li>Row ' + item.row + ': <span class="mono">' + escapeHtml(item.value) + '</span></li>';
      }).join('') + '</ul>' + (out.unknown.length > 20 ? '<p class="note">and ' + (out.unknown.length - 20) + ' more.</p>' : '');
    }
    $('detail').innerHTML = detail;

    var rows = out.rows;
    var html = '<tr>' + (rows[0] || []).map(function (name) { return '<th>' + escapeHtml(name) + '</th>'; }).join('') + '</tr>';
    var limit = Math.min(rows.length, 11);
    for (var r = 1; r < limit; r++) {
      html += '<tr>' + rows[r].map(function (cell, index) {
        var cellHtml = escapeHtml(cell);
        if (index === column && String(state.rows[r][column]) !== String(cell)) {
          cellHtml = '<span class="was">' + escapeHtml(state.rows[r][column]) + '</span> <span class="arrow">&rarr;</span> <strong>' + cellHtml + '</strong>';
        }
        return '<td class="mono">' + cellHtml + '</td>';
      }).join('') + '</tr>';
    }
    $('preview').innerHTML = html;
    $('more').textContent = rows.length > limit ? 'Showing the first ' + (limit - 1) + ' rows. The download has all of them.' : '';
    state.output = toCSV(rows);
    $('download').disabled = false;
  }

  // Reads a file as text. UTF-8 first, and only when the bytes are not valid UTF-8 does it
  // fall back: Windows-1256 when the high bytes look Arabic, Windows-1252 otherwise.
  // Reads a file as text. The sniffing lives in core.js so it can be tested: UTF-8
  // first, then the UTF-16 byte order marks Excel writes, then the code-page guess.
  function readFileText(file, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var result = BOOLFIX.decodeBytes(new Uint8Array(reader.result));
      done(result.text, result.encoding);
    };
    reader.readAsArrayBuffer(file);
  }

  function showEncoding(encoding) {
    var note = $('encoding-note');
    if (!note) return;
    if (encoding === 'utf-8') {
      note.textContent = '';
      note.classList.add('hidden');
      return;
    }
    note.textContent = 'Read as ' + encoding + '. If the text looks wrong, save the file as CSV UTF-8 and load it again.';
    note.classList.remove('hidden');
  }

  $('drop').addEventListener('click', function () { $('file').click(); });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); $('drop').classList.add('hot'); });
  $('drop').addEventListener('dragleave', function () { $('drop').classList.remove('hot'); });
  $('drop').addEventListener('drop', function (e) {
    e.preventDefault();
    $('drop').classList.remove('hot');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      var file = e.dataTransfer.files[0];
      readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
    }
  });
  $('file').addEventListener('change', function () {
    if (!this.files || !this.files[0]) return;
    var file = this.files[0];
    readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
  });
  $('sample').addEventListener('click', function () { load(SAMPLE, 'sample-flags.csv'); });
  $('paste-toggle').addEventListener('click', function () { $('paste-wrap').classList.toggle('hidden'); });
  $('paste-go').addEventListener('click', function () {
    if (!$('paste').value.trim()) return;
    load($('paste').value, 'pasted.csv');
  });
  ['column', 'target'].forEach(function (id) {
    $(id).addEventListener('change', function () { if (state.rows) render(); });
  });

  $('download').addEventListener('click', function () {
    if (!state.output) return;
    var blob = new Blob([state.output], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = state.fileName.replace(/\.(csv|txt)$/i, '') + '-flags.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  });

  $('reset').addEventListener('click', function () {
    state.rows = null;
    state.output = null;
    $('workspace').classList.add('hidden');
    $('result').classList.add('hidden');
    $('paste').value = '';
    $('file').value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
