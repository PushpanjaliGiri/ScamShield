$ErrorActionPreference = 'Stop'
$jar = Join-Path $PSScriptRoot 'target\scamshield-1.1.jar'
if (!(Test-Path $jar)) { throw 'Run mvn package in backend first.' }
$previous = $env:SCAMSHIELD_DB_PASSWORD
$previousUser = $env:SCAMSHIELD_DB_USER
try {
    . "$PSScriptRoot\mysql80.ps1"
    & java -jar $jar @args
    if ($LASTEXITCODE) { throw 'Spring Boot failed. Check the application log.' }
} finally {
    $env:SCAMSHIELD_DB_PASSWORD = $previous
    $env:SCAMSHIELD_DB_USER = $previousUser
}
