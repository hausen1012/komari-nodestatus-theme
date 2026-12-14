$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$out = Join-Path $root 'serverstatus-theme.zip'

Push-Location $root
try {
  & node (Join-Path $root 'build.js')
  if ($LASTEXITCODE -ne 0) { throw 'vite build failed' }
} finally {
  Pop-Location
}

# Komari extracts theme zips with Go archive/zip, which uses entry names verbatim.
# On Linux "dist\index.html" is just a weird filename, not dist/index.html, so the
# server cannot find <theme>/dist/index.html ("Index file missing") and silently
# falls back to the default theme. Windows PowerShell 5.1 Compress-Archive writes
# backslash separators, so build the archive here with explicit forward slashes.
if (Test-Path $out) { Remove-Item $out -Force }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$files = @(
  (Get-Item (Join-Path $root 'komari-theme.json')),
  (Get-Item (Join-Path $root 'preview.png'))
) + @(Get-ChildItem -Path (Join-Path $root 'dist') -Recurse -File)

$zip = [System.IO.Compression.ZipFile]::Open($out, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($file in $files) {
    $entryName = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $zip, $file.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
  }
} finally {
  $zip.Dispose()
}

# Post-build sanity check: no backslash entries, manifest and dist/index.html at the right place.
$check = [System.IO.Compression.ZipFile]::OpenRead($out)
try {
  $bad = @($check.Entries | Where-Object { $_.FullName.Contains('\') })
  if ($bad.Count -gt 0) { throw "$($bad.Count) zip entries use backslash separators" }
  if (-not ($check.Entries | Where-Object { $_.FullName -eq 'komari-theme.json' })) { throw 'komari-theme.json missing from zip root' }
  if (-not ($check.Entries | Where-Object { $_.FullName -eq 'dist/index.html' })) { throw 'dist/index.html missing from zip' }
} finally {
  $check.Dispose()
}

$size = [math]::Round((Get-Item $out).Length / 1KB, 1)
Write-Host "Built $out ($size KB)"
