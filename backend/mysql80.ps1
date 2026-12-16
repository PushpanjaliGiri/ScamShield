# Shared by start.ps1 and verify.ps1. Never fall back to the separate port 3307 instance.
$env:SCAMSHIELD_DB_PORT = '3306'
if (!$env:SCAMSHIELD_DB_USER -and !$env:SCAMSHIELD_DB_PASSWORD) {
    $path = Join-Path $env:LOCALAPPDATA 'ScamShield\mysql80.xml'
    if (!(Test-Path $path)) { throw 'Run .\backend\configure-mysql80.ps1 first.' }
    $credential = Import-Clixml -LiteralPath $path
    $env:SCAMSHIELD_DB_USER = $credential.UserName
    $env:SCAMSHIELD_DB_PASSWORD = $credential.GetNetworkCredential().Password
}
if (!$env:SCAMSHIELD_DB_USER -or !$env:SCAMSHIELD_DB_PASSWORD) {
    throw 'Set both SCAMSHIELD_DB_USER and SCAMSHIELD_DB_PASSWORD.'
}
