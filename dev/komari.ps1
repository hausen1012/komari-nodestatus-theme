<#
.SYNOPSIS
  Local Komari server + agent harness for developing the ServerStatus theme.

.DESCRIPTION
  Keeps a real Komari instance (server + agent + this theme) running on this
  machine so the theme can be tested against real data at any time.

  All state lives under dev/:
    dev/bin       downloaded komari.exe / komari-agent.exe (pinned versions)
    dev/runtime   Komari working dir (data/, logs/, agent.json, *.pid)

.PARAMETER Action
  setup         first run: download tools, guide the install wizard, deploy
                theme, create a node, start the agent
  start         start server (+ agent) and deploy the latest theme build
  stop          stop server and agent
  restart       stop + start
  status        show process / http / theme / node status
  deploy-theme  rebuild theme zip, deploy it and activate it
  logs          tail server and agent logs
  reset         stop and delete dev/runtime (next start goes through wizard)

.PARAMETER Port
  Listen port, default 25774.

.PARAMETER NoAgent
  Do not start the agent (server only).

.EXAMPLE
  .\dev\komari.ps1 setup
  .\dev\komari.ps1 start -NoAgent
  .\dev\komari.ps1 status
#>
[CmdletBinding()]
param(
  [ValidateSet('setup', 'start', 'stop', 'restart', 'status', 'deploy-theme', 'logs', 'reset')]
  [string]$Action = 'start',
  [int]$Port = 25774,
  [switch]$NoAgent,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

# ---------------------------------------------------------------- constants --
$DevRoot = $PSScriptRoot
$RepoRoot = Split-Path $DevRoot -Parent
$BinDir = Join-Path $DevRoot 'bin'
$RuntimeDir = Join-Path $DevRoot 'runtime'
$LogDir = Join-Path $RuntimeDir 'logs'
$ThemeDir = Join-Path $RuntimeDir 'data\theme'
$AgentStateFile = Join-Path $RuntimeDir 'agent.json'
$ServerPidFile = Join-Path $RuntimeDir 'server.pid'
$AgentPidFile = Join-Path $RuntimeDir 'agent.pid'
$ServerExe = Join-Path $BinDir 'komari.exe'
$AgentExe = Join-Path $BinDir 'komari-agent.exe'

$ServerVersion = '1.6.2'
$AgentVersion = '1.6.20'
$AdminUser = 'admin'
$AdminPass = 'Komari123456!'
$ThemeShort = 'ServerStatus'
$BaseUrl = "http://127.0.0.1:$Port"

# ------------------------------------------------------------------ helpers --
function Write-Step([string]$Text) { Write-Host "==> $Text" -ForegroundColor Cyan }
function Write-Ok([string]$Text) { Write-Host "    $Text" -ForegroundColor Green }
function Write-Warn2([string]$Text) { Write-Host "    $Text" -ForegroundColor Yellow }
function Write-Fail([string]$Text) { Write-Host "    $Text" -ForegroundColor Red }

function Initialize-Dirs {
  foreach ($d in @($BinDir, $RuntimeDir, $LogDir)) {
    if (-not (Test-Path $d)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }
  }
}

function Get-Arch {
  if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { return 'arm64' }
  return 'amd64'
}

function Get-Tool([string]$Url, [string]$Destination) {
  if (Test-Path $Destination) { return }
  $name = Split-Path $Destination -Leaf
  Write-Step "Downloading $name"
  $part = "$Destination.part"
  try {
    Invoke-WebRequest -Uri $Url -OutFile $part -UseBasicParsing
    Move-Item -Path $part -Destination $Destination -Force
  } catch {
    if (Test-Path $part) { Remove-Item $part -Force }
    throw "Failed to download $name : $($_.Exception.Message)"
  }
}

function Get-Tools {
  Initialize-Dirs
  $arch = Get-Arch
  Get-Tool "https://github.com/komari-monitor/komari/releases/download/$ServerVersion/komari-windows-$arch.exe" $ServerExe
  Get-Tool "https://github.com/komari-monitor/komari-agent/releases/download/$AgentVersion/komari-agent-windows-$arch.exe" $AgentExe
}

function Get-OurProcess([string]$ProcessName) {
  Get-Process -Name $ProcessName -ErrorAction SilentlyContinue | Where-Object {
    try { $_.Path -and ($_.Path.StartsWith($BinDir, [StringComparison]::OrdinalIgnoreCase)) } catch { $false }
  }
}

function Get-ServerState {
  # Raw WebRequest: Invoke-WebRequest wraps the exception on 4xx in Windows
  # PowerShell, which hides the response body we need to detect install mode.
  $request = [System.Net.WebRequest]::Create("$BaseUrl/api/version")
  $request.Timeout = 3000
  try {
    $response = $request.GetResponse()
    $response.Close()
    return 'ready'
  } catch [System.Net.WebException] {
    $response = $_.Exception.Response
    if ($response) {
      try {
        $reader = New-Object System.IO.StreamReader($response.GetResponseStream())
        $body = $reader.ReadToEnd()
        $reader.Dispose()
        $response.Close()
        if ($body -match 'install mode') { return 'install' }
      } catch { }
      return 'http-error'
    }
    return 'down'
  } catch {
    return 'down'
  }
}

function Wait-Server([int]$Seconds) {
  $deadline = (Get-Date).AddSeconds([Math]::Max(1, $Seconds))
  do {
    $state = Get-ServerState
    if ($state -ne 'down') { return $state }
    Start-Sleep -Milliseconds 700
  } while ((Get-Date) -lt $deadline)
  return 'down'
}

function Test-PortBusy {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $iar = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne(600, $false)
    if ($ok -and $client.Connected) { return $true }
    return $false
  } catch {
    return $false
  } finally {
    $client.Close()
  }
}

function Start-Server {
  $existing = Get-OurProcess 'komari'
  if ($existing) {
    Write-Ok "server already running (pid $($existing.Id -join ','))"
    return
  }
  if (Test-PortBusy) {
    throw "Port $Port is already used by another process. Pass -Port <free port>."
  }
  Write-Step "Starting Komari server on $BaseUrl"
  $serverArgs = @('server', '-l', "127.0.0.1:$Port")
  $p = Start-Process -FilePath $ServerExe -ArgumentList $serverArgs -WorkingDirectory $RuntimeDir `
    -RedirectStandardOutput (Join-Path $LogDir 'server.log') `
    -RedirectStandardError (Join-Path $LogDir 'server.err.log') `
    -WindowStyle Hidden -PassThru
  Set-Content -Path $ServerPidFile -Value $p.Id -Encoding utf8

  $state = Wait-Server 25
  switch ($state) {
    'ready' { Write-Ok 'server ready' }
    'install' { Write-Warn2 'server is in install mode (see setup action)' }
    default { throw "Server did not become ready, check $LogDir\server.err.log" }
  }
}

function New-ApiSession {
  $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $body = @{ username = $AdminUser; password = $AdminPass } | ConvertTo-Json
  try {
    $login = Invoke-RestMethod -Uri "$BaseUrl/api/login" -Method Post -Body $body `
      -ContentType 'application/json' -WebSession $session -TimeoutSec 10
  } catch {
    throw "Admin login failed. Check credentials in dev/komari.ps1 (admin / Komari123456!)."
  }
  if ($login.status -ne 'success') { throw "Admin login failed: $($login.message)" }
  return $session
}

function Assert-ServerReady {
  $state = Get-ServerState
  if ($state -eq 'install') {
    throw "Komari is still in install mode. Run: .\dev\komari.ps1 setup"
  }
  if ($state -ne 'ready') {
    throw "Server is not reachable at $BaseUrl (see $LogDir\server.err.log)"
  }
}

function Invoke-ThemeDeploy([object]$Session) {
  Write-Step 'Building theme package'
  & (Join-Path $RepoRoot 'build.ps1') | Out-Null

  $zip = Join-Path $RepoRoot 'serverstatus-theme.zip'
  if (-not (Test-Path $zip)) { throw 'serverstatus-theme.zip was not produced by build.ps1' }

  $target = Join-Path $ThemeDir $ThemeShort
  if (Test-Path $target) { Remove-Item $target -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $target | Out-Null
  Expand-Archive -Path $zip -DestinationPath $target -Force
  Write-Ok "deployed to dev/runtime/data/theme/$ThemeShort"

  $set = Invoke-RestMethod -Uri "$BaseUrl/api/admin/theme/set?theme=$ThemeShort" -WebSession $Session -TimeoutSec 10
  if ($set.status -ne 'success') { throw "Activating theme failed: $($set.message)" }
  Write-Ok "active theme: $ThemeShort"
}

function Read-JsonFile([string]$Path) {
  # Explicit UTF8: theme manifests are UTF-8 without BOM and Get-Content would
  # read them as ANSI in Windows PowerShell, breaking ConvertFrom-Json.
  $text = [System.IO.File]::ReadAllText($Path, [System.Text.Encoding]::UTF8)
  return $text | ConvertFrom-Json
}

function Get-ThemeVersion {
  $manifest = Join-Path $ThemeDir "$ThemeShort\komari-theme.json"
  if (-not (Test-Path $manifest)) { return $null }
  try { return (Read-JsonFile $manifest).version } catch { return $null }
}

function Get-AgentState([object]$Session) {
  if (Test-Path $AgentStateFile) {
    try {
      $state = Read-JsonFile $AgentStateFile
      if ($state.token) { return $state }
    } catch { }
  }

  $state = $null
  try {
    $clients = Invoke-RestMethod -Uri "$BaseUrl/api/admin/client/list" -WebSession $Session -TimeoutSec 10
    if ($clients -and @($clients).Count -gt 0 -and @($clients)[0].token) {
      $state = @{ token = @($clients)[0].token; uuid = @($clients)[0].uuid; name = @($clients)[0].name }
    }
  } catch { }

  if (-not $state) {
    Write-Step 'Creating node for the local agent'
    $body = @{ name = 'Local-Dev'; group = 'Dev'; weight = 1 } | ConvertTo-Json
    $created = Invoke-RestMethod -Uri "$BaseUrl/api/admin/client/add" -Method Post -Body $body `
      -ContentType 'application/json' -WebSession $Session -TimeoutSec 10
    if (-not $created.token) { throw 'Creating node failed (no token returned)' }
    $state = @{ token = $created.token; uuid = $created.uuid; name = 'Local-Dev' }
  }

  $state | ConvertTo-Json | Set-Content -Path $AgentStateFile -Encoding utf8
  return $state
}

function Start-AgentStack([object]$Session) {
  if ($NoAgent) { Write-Warn2 'agent skipped (-NoAgent)'; return }
  $existing = Get-OurProcess 'komari-agent'
  if ($existing) {
    Write-Ok "agent already running (pid $($existing.Id -join ','))"
    return
  }
  $state = Get-AgentState $Session
  Write-Step "Starting agent for node '$($state.name)'"
  $agentArgs = @('-e', $BaseUrl, '-t', $state.token, '--disable-auto-update', '--disable-web-ssh')
  $p = Start-Process -FilePath $AgentExe -ArgumentList $agentArgs -WorkingDirectory $RuntimeDir `
    -RedirectStandardOutput (Join-Path $LogDir 'agent.log') `
    -RedirectStandardError (Join-Path $LogDir 'agent.err.log') `
    -WindowStyle Hidden -PassThru
  Set-Content -Path $AgentPidFile -Value $p.Id -Encoding utf8
  Start-Sleep -Seconds 3
  Write-Ok 'agent started'
}

function Stop-Stack {
  Write-Step 'Stopping local Komari'
  foreach ($name in @('komari-agent', 'komari')) {
    $procs = Get-OurProcess $name
    if ($procs) {
      $procs | Stop-Process -Force -ErrorAction SilentlyContinue
      Write-Ok "stopped $name (pid $($procs.Id -join ','))"
    }
  }
  foreach ($pidFile in @($AgentPidFile, $ServerPidFile)) {
    if (Test-Path $pidFile) { Remove-Item $pidFile -Force -ErrorAction SilentlyContinue }
  }
  Start-Sleep -Milliseconds 600
}

function Show-Status {
  Write-Step "Komari dev stack ($BaseUrl)"
  $server = Get-OurProcess 'komari'
  $agent = Get-OurProcess 'komari-agent'
  $state = Get-ServerState

  Write-Host ("  server   : " + $(if ($server) { "running (pid $($server.Id -join ','))" } else { 'stopped' }) + " / http=$state")
  Write-Host ("  agent    : " + $(if ($agent) { "running (pid $($agent.Id -join ','))" } else { 'stopped' }))

  if ($state -ne 'ready') {
    Write-Warn2 'server is not ready, run .\dev\komari.ps1 logs'
    return
  }

  try {
    $pub = (Invoke-RestMethod -Uri "$BaseUrl/api/public" -TimeoutSec 5).data
    Write-Host ("  theme    : " + $pub.theme + " (installed " + (Get-ThemeVersion) + ")")
    $keys = $pub.theme_settings.PSObject.Properties.Name
    if ($keys.Count -gt 0) {
      $pairs = foreach ($k in $keys) { "$k=$($pub.theme_settings.$k)" }
      Write-Host ("  settings : " + ($pairs -join ', '))
    } else {
      Write-Warn2 'settings : theme_settings is empty (defaults are used)'
    }
  } catch {
    Write-Warn2 "could not read /api/public : $($_.Exception.Message)"
  }

  try {
    $nodes = @(Invoke-RestMethod -Uri "$BaseUrl/api/nodes" -TimeoutSec 5)
    $online = 0
    try {
      $rpc = Invoke-RestMethod -Uri "$BaseUrl/api/rpc2" -Method Post -TimeoutSec 5 `
        -ContentType 'application/json' -Body '{"jsonrpc":"2.0","id":1,"method":"common:getNodesLatestStatus","params":{}}'
      $res = $rpc.result
      if ($res.online) { $online = @($res.online).Count } else { $online = @($res.PSObject.Properties.Name).Count }
    } catch { }
    Write-Host ("  nodes    : " + $nodes.Count + " total, " + $online + " reporting")
  } catch {
    Write-Warn2 "could not read /api/nodes : $($_.Exception.Message)"
  }

  Write-Host ''
  Write-Host ('  site  : ' + $BaseUrl + '/        (debug: ' + $BaseUrl + '/?ss_debug=1)')
  Write-Host ('  admin : ' + $BaseUrl + '/admin   ' + $AdminUser + ' / ' + $AdminPass)
  Write-Host ('  logs  : ' + $LogDir)
}

function Show-Logs {
  foreach ($file in @('server.log', 'server.err.log', 'agent.log', 'agent.err.log')) {
    $path = Join-Path $LogDir $file
    if (-not (Test-Path $path)) { continue }
    Write-Step $file
    Get-Content $path -Tail 12
  }
}

function Initialize-Server {
  Get-Tools
  Start-Server

  $state = Get-ServerState
  if ($state -eq 'install') {
    Write-Step 'Komari first-run wizard'
    Write-Host ''
    if ($NoBrowser) {
      Write-Host "  Open $BaseUrl in a browser and finish the wizard with:"
    } else {
      Write-Host '  A browser window was opened. Finish the wizard with:'
    }
    Write-Host '    user     : admin'
    Write-Host '    password : Komari123456!'
    Write-Host '    (site name / DSN can stay default)'
    Write-Host ''
    if (-not $NoBrowser) { Start-Process $BaseUrl | Out-Null }
    $deadline = (Get-Date).AddMinutes(15)
    while ((Get-ServerState) -eq 'install' -and (Get-Date) -lt $deadline) {
      Start-Sleep -Seconds 3
    }
    if ((Get-ServerState) -eq 'install') { throw 'Install wizard was not completed in time.' }
    Write-Ok 'install wizard completed'
  }

  $session = New-ApiSession
  Invoke-ThemeDeploy $session | Out-Null
  Start-AgentStack $session
}

# -------------------------------------------------------------------- action --
switch ($Action) {
  'setup' {
    Initialize-Server
    Write-Host ''
    Show-Status
  }
  'start' {
    Get-Tools
    Start-Server
    Assert-ServerReady
    $session = New-ApiSession
    Invoke-ThemeDeploy $session | Out-Null
    Start-AgentStack $session
    Write-Host ''
    Show-Status
  }
  'restart' {
    Stop-Stack
    Get-Tools
    Start-Server
    Assert-ServerReady
    $session = New-ApiSession
    Invoke-ThemeDeploy $session | Out-Null
    Start-AgentStack $session
    Write-Host ''
    Show-Status
  }
  'stop' { Stop-Stack }
  'status' { Show-Status }
  'deploy-theme' {
    Start-Server
    Assert-ServerReady
    $session = New-ApiSession
    Invoke-ThemeDeploy $session | Out-Null
    Write-Host ''
    Show-Status
  }
  'logs' { Show-Logs }
  'reset' {
    Stop-Stack
    if (Test-Path (Join-Path $RuntimeDir 'data')) {
      Remove-Item (Join-Path $RuntimeDir 'data') -Recurse -Force
      Write-Ok 'runtime data removed (next start runs the install wizard)'
    }
    if (Test-Path $AgentStateFile) { Remove-Item $AgentStateFile -Force }
  }
}
