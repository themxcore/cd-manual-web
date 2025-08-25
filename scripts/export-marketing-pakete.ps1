<#
Export Marketing-Pakete workbook to CSVs used by the site

Default behavior:
- If the workbook has 2+ worksheets: exports sheet 1 to marketing_pakete_2026.csv and sheet 2 to marketing_pakete_2026_optionen.csv
- If the workbook has 1 sheet: auto-detects the two tables by header texts "Paket" and "Option" and exports each block

Notes:
- Multi-line cells (e.g., Leistungen/Beschreibung) are flattened to a single line using the pipe character (|)
- Delimiter is semicolon (;), matching the site’s CSVs
- Requires Microsoft Excel installed (uses COM automation)
#>
[CmdletBinding()]
param(
  [string]$ExcelPath = "C:\Users\markus.meixner\Desktop\Marketing_Pakete_Preise_.xlsx",
  [string]$OutDir    = "W:\00_TRIOTRONIK\Corporate\TRIO_CD Manual\CD-Manual-Web\assets\data",
  [string]$PackagesOut = "marketing_pakete_2026.csv",
  [string]$OptionsOut  = "marketing_pakete_2026_optionen.csv",
  [string]$Delimiter   = ";"
)

$ErrorActionPreference = 'Stop'

function Ensure-Dir {
  param([string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) { [void](New-Item -ItemType Directory -Path $Path) }
}

function Convert-ToCsvLine {
  param([object[]]$Cells, [string]$Delimiter)
  $encoded = foreach ($v in $Cells) {
    if ($null -eq $v) { $s = '' } else { $s = [string]$v }
    # Replace newlines inside cells with a pipe so lists survive as single-line items
    $s = $s -replace "`r?`n", '|'
    # Escape quotes
    $s = $s -replace '"', '""'
    '"{0}"' -f $s
  }
  return ($encoded -join $Delimiter)
}

function Write-RangeToCsv {
  param(
    [Parameter(Mandatory)]$Range,
    [Parameter(Mandatory)][string]$CsvPath,
    [string]$Delimiter = ';'
  )
  $values = $Range.Value2
  if ($null -eq $values) { '' | Out-File -FilePath $CsvPath -Encoding UTF8; return }

  # Normalize to 2D array
  if ($values.GetType().IsArray -and $values.Rank -eq 1) {
    $values = @($values)
  }

  $rows = $Range.Rows.Count
  $cols = $Range.Columns.Count
  $lines = New-Object System.Collections.Generic.List[string]
  for ($r = 1; $r -le $rows; $r++) {
    $row = for ($c = 1; $c -le $cols; $c++) { $values[$r, $c] }
    $lines.Add((Convert-ToCsvLine -Cells $row -Delimiter $Delimiter))
  }
  $lines | Out-File -FilePath $CsvPath -Encoding UTF8
}

function Find-TableRangeByHeader {
  param(
    $Worksheet,
    [string]$HeaderText
  )
  $used = $Worksheet.UsedRange
  $rows = $used.Rows.Count
  $cols = $used.Columns.Count

  $headerRow = $null
  $headerCol = $null
  for ($r = 1; $r -le $rows; $r++) {
    for ($c = 1; $c -le $cols; $c++) {
      $val = [string]$Worksheet.Cells.Item($r, $c).Text
      if ($val.Trim() -eq $HeaderText) { $headerRow = $r; $headerCol = $c; break }
    }
    if ($headerRow) { break }
  }
  if (-not $headerRow) { return $null }

  # Determine last column of the table by scanning header row until first empty cell after header
  $lastCol = $cols
  for ($c = $headerCol; $c -le $cols; $c++) {
    $t = [string]$Worksheet.Cells.Item($headerRow, $c).Text
    if ([string]::IsNullOrWhiteSpace($t)) { $lastCol = $c - 1; break }
  }
  if ($lastCol -lt $headerCol) { $lastCol = $cols }

  # Determine last row: stop at first fully empty row (within headerCol..lastCol)
  $lastRow = $rows
  for ($r = $headerRow + 1; $r -le $rows; $r++) {
    $empty = $true
    for ($c = $headerCol; $c -le $lastCol; $c++) {
      $txt = [string]$Worksheet.Cells.Item($r, $c).Text
      if (-not [string]::IsNullOrWhiteSpace($txt)) { $empty = $false; break }
    }
    if ($empty) { $lastRow = $r - 1; break }
  }

  return $Worksheet.Range($Worksheet.Cells.Item($headerRow, $headerCol), $Worksheet.Cells.Item($lastRow, $lastCol))
}

Ensure-Dir -Path $OutDir
$packagesCsv = Join-Path $OutDir $PackagesOut
$optionsCsv  = Join-Path $OutDir $OptionsOut

$excel = $null
try {
  $excel = New-Object -ComObject Excel.Application
  $excel.Visible = $false
  $wb = $excel.Workbooks.Open($ExcelPath)

  $wsCount = $wb.Worksheets.Count
  if ($wsCount -ge 2) {
    $wsPkg = $wb.Worksheets.Item(1)
    $wsOpt = $wb.Worksheets.Item(2)
    Write-RangeToCsv -Range $wsPkg.UsedRange -CsvPath $packagesCsv -Delimiter $Delimiter
    Write-RangeToCsv -Range $wsOpt.UsedRange -CsvPath $optionsCsv -Delimiter $Delimiter
  } else {
    $ws = $wb.Worksheets.Item(1)
    $pkgRange = Find-TableRangeByHeader -Worksheet $ws -HeaderText 'Paket'
    $optRange = Find-TableRangeByHeader -Worksheet $ws -HeaderText 'Option'

    if (-not $pkgRange) { throw "Konnte Header 'Paket' nicht finden." }
    if (-not $optRange) { throw "Konnte Header 'Option' nicht finden." }

    Write-RangeToCsv -Range $pkgRange -CsvPath $packagesCsv -Delimiter $Delimiter
    Write-RangeToCsv -Range $optRange -CsvPath $optionsCsv  -Delimiter $Delimiter
  }
}
finally {
  if ($wb) { $wb.Close($false) | Out-Null }
  if ($excel) { $excel.Quit() | Out-Null }
}

Write-Host "Export abgeschlossen:" -ForegroundColor Green
Write-Host "  $packagesCsv" -ForegroundColor Green
Write-Host "  $optionsCsv"  -ForegroundColor Green

