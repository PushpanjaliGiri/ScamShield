$ErrorActionPreference = 'Stop'
$previous = $env:MYSQL_PWD
$previousPassword = $env:SCAMSHIELD_DB_PASSWORD
$previousUser = $env:SCAMSHIELD_DB_USER
try {
    . "$PSScriptRoot\mysql80.ps1"
    $env:MYSQL_PWD = $env:SCAMSHIELD_DB_PASSWORD
    Get-Content "$PSScriptRoot\verify.sql" | & 'C:\SQLPROGRAM\bin\mysql.exe' --no-defaults '--host=127.0.0.1' --port=3306 "--user=$env:SCAMSHIELD_DB_USER" --ssl-mode=REQUIRED --table
    if ($LASTEXITCODE) { throw 'MySQL80 verification failed.' }
} finally {
    $env:MYSQL_PWD = $previous
    $env:SCAMSHIELD_DB_PASSWORD = $previousPassword
    $env:SCAMSHIELD_DB_USER = $previousUser
}
