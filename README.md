# One value for yes and no

> Part of a set of small tools for spreadsheet files: https://mr-noor-aldeen.github.io/csv-tools/

A column holds `Yes`, `TRUE`, `Y`, `1` and `on`, plus their opposites. The import reads the first one it sees and turns the rest into nulls, or into the text `false`, which is true in most languages.

https://mr-noor-aldeen.github.io/boolfix/

## What it does

- Reads `true`, `t`, `yes`, `y`, `1`, `on`, `checked`, `selected`, `نعم`, `صح` as a yes, and `false`, `f`, `no`, `n`, `0`, `off`, `unchecked`, `not selected`, `لا`, `خطأ` as a no.
- Writes the whole column as `true`/`false`, `yes`/`no`, `1`/`0` or `Y`/`N`, whichever the system wants.
- Ignores capitals, spaces around the value and a trailing full stop.
- Counts every form it found, so the mess in the column is visible before it is replaced.
- Leaves anything it cannot read exactly as it was, lists it with its row number, and does not guess at `maybe`.
- Counts changed, already right and empty cells separately.

## What it does not do

It does not decide what a blank means. An empty cell stays empty rather than becoming `false`, because "no answer" and "no" are different facts and only you know which the file means. It does not touch a column it cannot find.

## Runs offline

One page, two scripts, no dependencies, no network calls. Open `index.html` from disk and it works.

## Checks

```
node test.js
```

Thirty-three checks: yes, a capital Y, TRUE, a single t, 1, on, no, FALSE, 0, Arabic yes and no, a trailing full stop, spaces around the value, an empty cell, maybe, 2, every form written to the target, the four targets, an unreadable value kept and reported, empty counted apart, the yes and no totals, every form counted, already-right values, the other columns untouched, the row total, a column that is not there, the input not modified, a semicolon file, a quoted comma round trip, and an unknown target name falling back to true and false.
