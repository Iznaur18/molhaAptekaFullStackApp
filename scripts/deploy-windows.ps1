# Operator wrapper; does not push, merge, or run migrations.
[CmdletBinding()]
param(
    [ValidateSet('Status','Preflight','Prepare','ExecutePrepared','Monitor','Rollback')]
    [string]$Mode = 'Status',
    [string]$RepoRoot,
    [string]$ApprovedSha,
    [string]$ExpectedLiveSha,
    [string]$RollbackToSha,
    [switch]$ApprovePrepare,
    [switch]$ExecuteLive,
    [switch]$IUnderstandProductionExecute
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Assert-Sha([string]$Value, [string]$Name) {
    if ($Value -cnotmatch '^[0-9a-f]{40}$') { throw "$Name must be a full lowercase Git SHA" }
}
function Invoke-Git {
    $out = & $git -C $RepoRoot @args
    if ($LASTEXITCODE -ne 0) { throw "Git failed: $($args[0])" }
    return $out
}
function Assert-Candidate {
    if (-not (Test-Path -LiteralPath $RepoRoot -PathType Container)) { throw 'RepoRoot must be a clean isolated clone' }
    $script:RepoRoot = (Resolve-Path -LiteralPath $RepoRoot).Path
    Invoke-Git merge-base --is-ancestor ff3be196a321949c6e416ea415c0ee597db8ed9e HEAD
    if ((Invoke-Git rev-parse HEAD) -cne $ApprovedSha) { throw 'HEAD does not match ApprovedSha' }
    if (@(Invoke-Git status --porcelain --untracked-files=all).Count -ne 0) { throw 'Dirty checkout: STOP' }
    if ((Invoke-Git remote get-url origin) -cnotin @('https://github.com/Iznaur18/molhaAptekaFullStackApp.git','git@github.com:Iznaur18/molhaAptekaFullStackApp.git')) { throw 'Wrong remote' }
    if ($Mode -ne 'Rollback') {
        $remote = @(Invoke-Git ls-remote origin refs/heads/main)
        if ($remote.Count -ne 1) { throw 'Cannot verify current GitHub main' }
        $match = [regex]::Match($remote[0], '^([0-9a-f]{40})\s+refs/heads/main$')
        if (-not $match.Success) { throw 'Cannot verify current GitHub main' }
        $mainSha = $match.Groups[1].Value
        $mainTree = Invoke-Git rev-parse "$mainSha^{tree}"
        if ((Invoke-Git rev-parse 'HEAD^{tree}') -cne $mainTree) { throw 'Candidate differs from current main; clone again after approved merge' }
    }
}
function Invoke-Remote([string]$Phase) {
    $helper = Join-Path $PSScriptRoot 'deploy-operator-remote.sh'
    $source = (Get-Content -LiteralPath $helper -Raw).Replace("`r",'')
    $encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($source))
    $values = @($Phase,$shaArg,$oldArg,$rollbackArg,$registryArg) + $hashes
    # All arguments are fixed mode names, lowercase hashes or '-'.
    foreach ($v in $values) { if ($v -cnotmatch '^[A-Za-z0-9-]+$') { throw 'Invalid remote argument' } }
    # Use a short, plain SSH argv and an LF-only file redirected to native stdin.
    # No PowerShell object pipeline or nested remote shell quoting.
    $hasher = [Security.Cryptography.SHA256]::Create()
    try {
        $digest = [BitConverter]::ToString($hasher.ComputeHash([Text.Encoding]::ASCII.GetBytes($encoded))).Replace('-','').ToLowerInvariant()
    } finally { $hasher.Dispose() }
    $envelope = @'
set -euo pipefail
data='__ENCODED__'
digest=$(printf '%s' "$data" | sha256sum)
if [ "${digest%% *}" != '__HASH__' ]; then
  echo 'SSH_PAYLOAD_HASH_MISMATCH' >&2
  exit 1
fi
payload=$(printf '%s' "$data" | base64 -d) || { echo 'SSH_PAYLOAD_DECODE_FAILED' >&2; exit 1; }
printf '%s\n' "$payload" | bash -s -- "$@"
echo OPERATOR_TRANSPORT_OK
'@
    $envelope = $envelope.Replace('__ENCODED__',$encoded).Replace('__HASH__',$digest).Replace([string][char]13,'') + [char]10
    $inputFile = [IO.Path]::GetTempFileName()
    try {
        [IO.File]::WriteAllText($inputFile,$envelope,([Text.UTF8Encoding]::new($false)))
        $arguments = @('-T','-o','BatchMode=yes','-o','ConnectTimeout=15','gitorg','bash','-s','--') + $values
        $p = Start-Process -FilePath $ssh -ArgumentList $arguments -NoNewWindow -Wait -PassThru -RedirectStandardInput $inputFile
        if ($p.ExitCode -ne 0) { throw "Remote $Phase stopped (exit $($p.ExitCode)). Do not retry blindly." }
    } finally {
        Remove-Item -LiteralPath $inputFile -Force
    }
}

try {
    if ($Mode -eq 'Prepare' -and -not $ApprovePrepare) { throw 'Prepare requires -ApprovePrepare' }
    if ($Mode -in @('ExecutePrepared','Rollback') -and (-not $ExecuteLive -or -not $IUnderstandProductionExecute)) {
        throw 'Live change requires -ExecuteLive -IUnderstandProductionExecute'
    }
    if ($Mode -eq 'Rollback') {
        Assert-Sha $RollbackToSha 'RollbackToSha'
        if ($RollbackToSha -ceq $ExpectedLiveSha -or $ApprovedSha -cne $ExpectedLiveSha) { throw 'Rollback requires ApprovedSha=ExpectedLiveSha and a distinct explicit RollbackToSha' }
    }
    if ($Mode -ne 'Status') { Assert-Sha $ApprovedSha 'ApprovedSha' }
    if ($Mode -in @('Preflight','Prepare','ExecutePrepared','Rollback')) {
        Assert-Sha $ExpectedLiveSha 'ExpectedLiveSha'
        if ($Mode -ne 'Rollback' -and $ApprovedSha -ceq $ExpectedLiveSha) { throw 'Already live; use Status or Monitor' }
        if ([string]::IsNullOrWhiteSpace($RepoRoot)) { throw 'RepoRoot required' }
    }
    $git = Join-Path $env:ProgramFiles 'Git\cmd\git.exe'
    $ssh = Join-Path $env:ProgramFiles 'Git\usr\bin\ssh.exe'
    if (-not (Test-Path -LiteralPath $ssh -PathType Leaf)) { throw 'Git SSH not found' }
    $shaArg = if ($ApprovedSha) { $ApprovedSha } else { '-' }
    $oldArg = if ($ExpectedLiveSha) { $ExpectedLiveSha } else { '-' }
    $rollbackArg = if ($RollbackToSha) { $RollbackToSha } else { '-' }
    $registryArg = '-'
    $hashes = @('-','-','-','-','-')
    if ($Mode -in @('Preflight','Prepare','ExecutePrepared','Rollback')) {
        Assert-Candidate
        $registryArg = Invoke-Git rev-parse 'HEAD:server/scripts/migrations/index.js'
        $paths = @('scripts/safe-deploy-remote.sh','scripts/lib/safe-deploy-ops.sh','scripts/lib/deploy-guards.sh','scripts/lib/safe-release.sh','scripts/lib/safe-deploy-adapters.sh')
        $hashes = @($paths | ForEach-Object { Invoke-Git rev-parse "HEAD:$_" })
        foreach ($h in @($registryArg) + $hashes) { Assert-Sha $h 'blob SHA' }
    }
    if ($Mode -in @('Preflight','Prepare')) {
        $launcher = Join-Path $HOME 'GitorgBackupLab\W1.5\safe-deploy-windows.ps1'
        if ((Get-FileHash -LiteralPath $launcher -Algorithm SHA256).Hash -cne '3643E56BFE5A1CA895B45BCC1A197DD93EA1CA5C4D8D4A8289490F8FAA8F6C0F') {
            throw 'W1.5 launcher hash changed; review first'
        }
        & powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File $launcher -Mode Preflight -RepoRoot $RepoRoot -ApprovedSha $ApprovedSha -SkipRemote
        if ($LASTEXITCODE -ne 0) { throw 'Local toolchain failed' }
        Invoke-Remote 'Preflight'
        if ($Mode -eq 'Preflight') { return }
        $work = Join-Path $HOME 'GitorgBackupLab\operator-runs'
        New-Item -ItemType Directory -Force -Path $work | Out-Null
        $stamp = (Get-Date -Format 'yyyyMMddTHHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8)
        $build = Join-Path $work "build-$stamp"
        $stdout = Join-Path $work "$stamp.stdout.txt"
        $stderr = Join-Path $work "$stamp.stderr.txt"
        $arguments = @('-NoProfile','-ExecutionPolicy','RemoteSigned','-File',('"{0}"' -f $launcher),'-Mode','Prepare','-RepoRoot',('"{0}"' -f $RepoRoot),'-ApprovedSha',$ApprovedSha,'-BuildRoot',('"{0}"' -f $build))
        Write-Host "PREPARE logs: $stdout / $stderr"
        $p = Start-Process -FilePath 'powershell.exe' -ArgumentList $arguments -NoNewWindow -Wait -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
        Get-Content -LiteralPath $stdout -Tail 40
        Get-Content -LiteralPath $stderr -Tail 20
        if ($p.ExitCode -ne 0 -or -not (Select-String -LiteralPath $stdout -SimpleMatch "SAFE_DEPLOY_PREPARE_OK sha=$ApprovedSha" -Quiet)) { throw 'PREPARE not confirmed; inspect logs, no retry' }
        Invoke-Remote 'VerifyPrepared'
        Write-Host 'OPERATOR_PREPARE_PASS (not live)'
        return
    }
    Invoke-Remote $Mode
} catch {
    Write-Error -ErrorAction Continue $_.Exception.Message
    exit 1
}
