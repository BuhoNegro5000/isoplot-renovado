$ErrorActionPreference = 'Stop'
$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$cacheRoot = Join-Path $repoRoot '.engine-cache'
$runtimeRoot = Join-Path $repoRoot 'runtime'
$lock = Get-Content -LiteralPath (Join-Path $repoRoot 'engine/runtime-lock.json') -Raw | ConvertFrom-Json
New-Item -ItemType Directory -Force -Path $cacheRoot,$runtimeRoot | Out-Null
function Expand-VerifiedZip($archivePath,$destination) {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zipRoot = [IO.Path]::GetFullPath($destination).TrimEnd('\') + '\'
  [IO.Directory]::CreateDirectory($zipRoot) | Out-Null
  $archive = [IO.Compression.ZipFile]::OpenRead($archivePath)
  try {
    foreach ($entry in $archive.Entries) {
      $entryPath = [IO.Path]::GetFullPath((Join-Path $zipRoot $entry.FullName))
      if (-not $entryPath.StartsWith($zipRoot,[StringComparison]::OrdinalIgnoreCase)) { throw 'Ruta ZIP fuera del destino' }
      if ($entry.Name -eq '') { [IO.Directory]::CreateDirectory($entryPath) | Out-Null; continue }
      [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($entryPath)) | Out-Null
      $inputStream = $entry.Open()
      try { $outputStream = [IO.File]::Create($entryPath); try { $inputStream.CopyTo($outputStream) } finally { $outputStream.Dispose() } }
      finally { $inputStream.Dispose() }
    }
  } finally { $archive.Dispose() }
}
function Get-VerifiedArtifact($artifact,$filename) {
  $target = Join-Path $cacheRoot $filename
  if (-not (Test-Path -LiteralPath $target)) { Invoke-WebRequest -UseBasicParsing -Uri $artifact.url -OutFile $target }
  $stream = [IO.File]::OpenRead($target)
  $hasher = [Security.Cryptography.SHA256]::Create()
  try { $actual = ([BitConverter]::ToString($hasher.ComputeHash($stream))).Replace('-','').ToLowerInvariant() }
  finally { $stream.Dispose(); $hasher.Dispose() }
  if ($actual -ne $artifact.sha256) { throw "SHA-256 incorrecto: $filename. No se ejecutará el archivo." }
  return $target
}
$installer = Get-VerifiedArtifact $lock.R 'R-installer.exe'
$extractorZip = Get-VerifiedArtifact $lock.extractor 'innoextract.zip'
$package = Get-VerifiedArtifact $lock.IsoplotR 'IsoplotR.zip'
$rExecutable = Join-Path $runtimeRoot 'R/bin/x64/Rscript.exe'
if (-not (Test-Path -LiteralPath $rExecutable)) {
  $extractorRoot = Join-Path $cacheRoot 'extractor'
  Expand-VerifiedZip $extractorZip $extractorRoot
  $extractor = Join-Path $extractorRoot 'innoextract.exe'
  $extractRoot = Join-Path $cacheRoot 'R-extracted'
  & $extractor --silent --extract --output-dir $extractRoot $installer
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo extraer R. El instalador no se ejecutó.' }
  Copy-Item -LiteralPath (Join-Path $extractRoot 'app') -Destination (Join-Path $runtimeRoot 'R') -Recurse
}
Expand-VerifiedZip $package (Join-Path $runtimeRoot 'R/library')
$env:LC_ALL = 'C'
$env:LANGUAGE = 'en'
$verificationScript = Join-Path $cacheRoot 'verify.R'
[IO.File]::WriteAllText($verificationScript,'stopifnot(as.character(getRversion()) == "4.6.2"); library(IsoplotR); library(MASS); stopifnot(as.character(packageVersion("IsoplotR")) == "7.2"); cat("Motor local verificado: R 4.6.2 / IsoplotR 7.2\n")')
& $rExecutable --vanilla $verificationScript
if ($LASTEXITCODE -ne 0) { throw 'El motor no supera su comprobación de arranque' }
Copy-Item -LiteralPath (Join-Path $repoRoot 'engine/runtime-lock.json') -Destination (Join-Path $runtimeRoot 'runtime-lock.json')
