$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'ScamShield'
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$user = Read-Host 'MySQL80 username (use your Workbench connection username)'
if ([string]::IsNullOrWhiteSpace($user)) { throw 'A MySQL username is required.' }
$password = Read-Host 'MySQL80 password (hidden)' -AsSecureString
if (!$password.Length) { throw 'A MySQL password is required.' }
$credential = [PSCredential]::new($user.Trim(), $password)
$previous = $env:MYSQL_PWD
try {
    $env:MYSQL_PWD = $credential.GetNetworkCredential().Password
    & 'C:\SQLPROGRAM\bin\mysql.exe' --no-defaults '--host=127.0.0.1' --port=3306 "--user=$($credential.UserName)" --ssl-mode=REQUIRED --database=scamshield_db --execute='SELECT DATABASE(), @@port;'
    if ($LASTEXITCODE) { throw 'Connection failed. Credentials were not saved.' }
    $credential | Export-Clixml -LiteralPath "$dir\mysql80.xml"
    Write-Host 'Connection verified. The password was encrypted for your Windows account.'
} finally {
    $env:MYSQL_PWD = $previous
}
