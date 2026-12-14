// console.table: the rows and columns of a table, drawn as Node draws them. Evaluated the
// first time console.table is called; see table in guest.js. The host gives it the guest's own
// helpers, captured before any program ran.
(function (host) {
  "use strict";
  const { render, write, getKeys, objectToString, isArray, toText, hasOwn, numberToString, mapForEach, setForEach, columns, cut } = host;
  const MAX_TABLE_ROWS = 50;
  const MAX_TABLE_COLUMNS = 8;
  const TABLE_CELL_WIDTH = 24;

  function cell(value) {
    const text = render(value, TABLE_CELL_WIDTH, false).text;
    let out = "";
    for (let i = 0; i < text.length; i++) out += text[i] === "\n" ? " " : text[i];
    return out;
  }

  // Laid out like Node's console.table: an (index) column, one column for each
  // key found in the rows, and a Values column for rows that are not objects.
  function table(data, only) {
    if (typeof data !== "object" || data === null) {
      write(data);
      return;
    }

    const tag = objectToString(data);
    if (tag === "[object Map]" || tag === "[object Set]") {
      tableOfCollection(data, tag === "[object Map]");
      return;
    }

    const columns = [];
    const known = Object.create(null);
    // The columns the caller asked for, which stay even when no row has them.
    const chosen = isArray(only);
    if (chosen) {
      for (let i = 0; i < only.length && columns.length < MAX_TABLE_COLUMNS; i++) {
        const name = toText(only[i]);
        if (!known[name]) {
          known[name] = true;
          columns[columns.length] = name;
        }
      }
    }
    const rows = [];
    let hasValues = false;
    const keys = getKeys(data);
    if (keys.length > MAX_TABLE_ROWS) cut();

    for (let i = 0; i < keys.length && i < MAX_TABLE_ROWS; i++) {
      const row = { index: keys[i], cells: Object.create(null), value: "" };
      let item;
      try {
        item = data[keys[i]];
      } catch (ignored) {
        item = undefined;
      }

      if (typeof item === "function" || (typeof item === "object" && item !== null)) {
        const fields = chosen ? columns : getKeys(item);
        for (let j = 0; j < fields.length; j++) {
          if (!known[fields[j]]) {
            if (columns.length >= MAX_TABLE_COLUMNS) {
              cut();
              continue;
            }
            known[fields[j]] = true;
            columns[columns.length] = fields[j];
          }
          if (chosen && !hasOwn(item, fields[j])) continue;
          try {
            row.cells[fields[j]] = cell(item[fields[j]]);
          } catch (ignored) {
            row.cells[fields[j]] = "[Unreadable]";
          }
        }
      } else if (!chosen) {
        hasValues = true;
        row.value = cell(item);
      }
      rows[rows.length] = row;
    }

    // The columns the rows found are ordered as the keys of an object are, so a number-like key comes first.
    const names = keys.length > 0 ? getKeys(known) : [];
    const headers = ["(index)"];
    for (let i = 0; i < names.length; i++) headers[headers.length] = names[i];
    if (hasValues) headers[headers.length] = "Values";

    const body = [];
    for (let i = 0; i < rows.length; i++) {
      const parts = [rows[i].index];
      for (let j = 0; j < names.length; j++) parts[parts.length] = rows[i].cells[names[j]] || "";
      if (hasValues) parts[parts.length] = rows[i].value;
      body[body.length] = parts;
    }

    drawTable(headers, body);
  }

  // A map or a set, one row for each entry.
  function tableOfCollection(collection, isMap) {
    const headers = isMap ? ["(iteration index)", "Key", "Values"] : ["(iteration index)", "Values"];
    const body = [];
    let count = 0;
    function add(value, key) {
      if (count++ >= MAX_TABLE_ROWS) {
        cut();
        return;
      }
      const row = [numberToString(body.length, 10)];
      if (isMap) row[row.length] = cell(key);
      row[row.length] = cell(value);
      body[body.length] = row;
    }
    if (isMap) mapForEach(collection, add);
    else setForEach(collection, add);

    drawTable(headers, body);
  }

  function drawTable(headers, body) {
    const widths = [];
    for (let i = 0; i < headers.length; i++) {
      let width = columns(headers[i]);
      for (let j = 0; j < body.length; j++) {
        const own = columns(body[j][i]);
        if (own > width) width = own;
      }
      widths[i] = width + 2;
    }

    function rule(left, middle, right) {
      let out = left;
      for (let i = 0; i < widths.length; i++) {
        for (let j = 0; j < widths[i]; j++) out += "─";
        out += i < widths.length - 1 ? middle : right;
      }
      return out;
    }

    function line(parts) {
      let out = "│";
      for (let i = 0; i < parts.length; i++) {
        out += " " + parts[i];
        for (let j = columns(parts[i]) + 1; j < widths[i]; j++) out += " ";
        out += "│";
      }
      return out;
    }

    let out = rule("┌", "┬", "┐") + "\n" + line(headers) + "\n" + rule("├", "┼", "┤");
    for (let i = 0; i < body.length; i++) out += "\n" + line(body[i]);
    write(out + "\n" + rule("└", "┴", "┘"));
  }

  return table;
})
