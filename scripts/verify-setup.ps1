$ErrorActionPreference = 'Continue'

$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
$env:JAVA_HOME = [System.Environment]::GetEnvironmentVariable("JAVA_HOME", "User")
$env:ANDROID_HOME = [System.Environment]::GetEnvironmentVariable("ANDROID_HOME", "User")

$repoRoot = Split-Path -Parent $PSScriptRoot
$results = New-Object System.Collections.Generic.List[object]
function Add-Check {
    param([string]$Name, [bool]$Passed, [string]$Details)
    $status = if ($Passed) { "PASS" } else { "FAIL" }
    $results.Add([PSCustomObject]@{ Check = $Name; Status = $status; Details = $Details })
}

# 1. git + user config
$gitVer = (& git --version 2>&1 | Out-String).Trim()
$gitName = (& git config --global user.name 2>&1 | Out-String).Trim()
$gitEmail = (& git config --global user.email 2>&1 | Out-String).Trim()
$gitOk = ($gitVer -match "git version") -and ($gitName.Length -gt 0) -and ($gitEmail.Length -gt 0)
Add-Check "git + user config" $gitOk "$gitVer ($gitName <$gitEmail>)"

# 2. gh auth
$ghOut = (& gh auth status 2>&1 | Out-String)
$ghOk = ($LASTEXITCODE -eq 0) -and ($ghOut -match "Logged in")
Add-Check "gh auth" $ghOk $(if ($ghOk) { "Logged in" } else { "Not authenticated" })

# 3. node
$nodeVer = (& node -v 2>&1 | Out-String).Trim()
Add-Check "node" ($LASTEXITCODE -eq 0 -and $nodeVer -match "^v\d+") $nodeVer

# 4. npm
$npmVer = (& npm -v 2>&1 | Out-String).Trim()
Add-Check "npm" ($LASTEXITCODE -eq 0 -and $npmVer -match "^\d+") $npmVer

# 5. java + JAVA_HOME
$javaOut = (cmd /c "java -version 2>&1" | Out-String).Trim()
$javaOk = ($javaOut -match 'version "17\.') -and ($env:JAVA_HOME -and (Test-Path $env:JAVA_HOME))
Add-Check "java + JAVA_HOME" $javaOk "$($javaOut -split "`r?`n" | Select-Object -First 1) | JAVA_HOME=$env:JAVA_HOME"

# 6. ANDROID_HOME
$ahOk = $env:ANDROID_HOME -and (Test-Path $env:ANDROID_HOME)
Add-Check "ANDROID_HOME" $ahOk "$env:ANDROID_HOME"

# 7. adb
$adbExe = Join-Path $env:ANDROID_HOME "platform-tools\adb.exe"
$adbOut = if (Test-Path $adbExe) { (& $adbExe version 2>&1 | Out-String).Trim() } else { "" }
Add-Check "adb" ($adbOut -match "Android Debug Bridge") (($adbOut -split "`r?`n" | Select-Object -First 2) -join "; ")

# 8. sdkmanager
$sdkMgr = Join-Path $env:ANDROID_HOME "cmdline-tools\latest\bin\sdkmanager.bat"
if (Test-Path $sdkMgr) {
    $sdkOut = (& $sdkMgr --list_installed 2>&1 | Out-String)
    $sdkOk = ($LASTEXITCODE -eq 0) -and ($sdkOut -match "platform-tools")
    Add-Check "sdkmanager" $sdkOk $(if ($sdkOk) { "cmdline-tools;latest operational" } else { "sdkmanager check failed" })
} else {
    Add-Check "sdkmanager" $false "sdkmanager.bat not found"
}

# 9. docker
$dockerVer = (& docker version --format "{{.Client.Version}} / {{.Server.Version}}" 2>&1 | Out-String).Trim()
Add-Check "docker" ($LASTEXITCODE -eq 0 -and $dockerVer -match "\d+\.\d+") "Docker $dockerVer"

# 10. supabase CLI
Push-Location $repoRoot
try {
    $supaVer = (& npx supabase --version 2>&1 | Out-String).Trim() -split "`r?`n" | Select-Object -Last 1
    Add-Check "supabase CLI" ($LASTEXITCODE -eq 0 -and $supaVer -match "\d+\.\d+") "supabase $supaVer"
} finally {
    Pop-Location
}

# 11. connected devices
$devOut = if (Test-Path $adbExe) { (& $adbExe devices 2>&1 | Out-String) } else { "" }
$devMatches = [regex]::Matches($devOut, "(?m)^(\S+)\s+device\r?$")
$devNames = ($devMatches | ForEach-Object { $_.Groups[1].Value }) -join ", "
Add-Check "connected devices" ($devMatches.Count -gt 0) $(if ($devMatches.Count -gt 0) { $devNames } else { "None attached" })

$results | Format-Table -AutoSize
$failed = @($results | Where-Object { $_.Status -eq "FAIL" })
if ($failed.Count -gt 0) { exit 1 } else { exit 0 }
