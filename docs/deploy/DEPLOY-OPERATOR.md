# Deploy operator (lab candidate)

This wrapper is intended for the existing Gitorg Windows workstation and W1.5.
It does not replace the proven release executor, perform migrations, merge PRs,
push code, create/rotate backups, clear recovery, or run EAS. The current lab
version is not approved for production use until Windows CI and owner review.

## Before every release

- Make changes in DEV, tests, PR, merge and verify all required GitHub checks.
- Use an isolated clone, check out the approved full SHA, and keep it clean.
  The wrapper requires the candidate tree to equal current GitHub main. It
  does not verify CI itself: the operator must do so before approving.
- Verify the current production SHA via Status; never guess it.
- Create a fresh backup using the existing authorized procedure. The wrapper
  verifies a local archive younger than 24h and streams the decrypted S3
  copy to SHA256. It never restores the backup.
- Run the wrapper from a reviewed, unchanged tool checkout (not an editable
  or untrusted copy). It checks the fixed W1.5 launcher hash and candidate
  script blobs; a changed launcher requires review.
- Use a new release SHA; never rely on retry after an ambiguous failure.

## Commands (Windows PowerShell)

Use placeholders for the actual reviewed tool location, clean candidate
checkout, approved SHA, and current production SHA.

```powershell
$tool = "C:\path\to\reviewed\scripts\deploy-windows.ps1"
$repo = "C:\path\to\clean-deploy-clone"
$sha = "FULL_APPROVED_SHA"
$live = "FULL_CURRENT_PRODUCTION_SHA"

powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File $tool -Mode Status

powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File $tool -Mode Preflight -RepoRoot $repo -ApprovedSha $sha -ExpectedLiveSha $live

powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File $tool -Mode Prepare -RepoRoot $repo -ApprovedSha $sha -ExpectedLiveSha $live -ApprovePrepare
```

Check `OPERATOR_PREPARE_PASS`. Build and upload take place only in Prepare.
The separate stdout/stderr logs and build root are stored under
`$HOME\GitorgBackupLab\operator-runs`. Do not launch Execute merely because a
directory was created. Only after explicit cutover approval:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File $tool -Mode ExecutePrepared -RepoRoot $repo -ApprovedSha $sha -ExpectedLiveSha $live -ExecuteLive -IUnderstandProductionExecute

powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File $tool -Mode Monitor -ApprovedSha $sha
```

Verify `OPERATOR_CUTOVER_PASS` then `MONITOR_PASS`, inspect actual site and
1C exchange separately. Monitor checks 11 observations over 10 minutes.
It does not generate customer transactions. No second build during Execute.

## Rollback (separate explicit approval)

Only use for a healthy, known live release with no recovery state and a
verified previous release on an identical migration registry. The clean
checkout must match the **current live SHA**, not the previous target. Main
may be ahead. This invokes the existing rollback command and does not roll
back MongoDB. Review data compatibility separately before approving.

```powershell
$liveRepo = "C:\path\to\clean-current-live-clone"
$current = "FULL_CURRENT_PRODUCTION_SHA"
$previous = "FULL_VERIFIED_PREVIOUS_SHA"

powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File $tool -Mode Rollback -RepoRoot $liveRepo -ApprovedSha $current -ExpectedLiveSha $current -RollbackToSha $previous -ExecuteLive -IUnderstandProductionExecute
```

If any check fails, STOP and inspect. Never remove lock or recovery markers
manually. A missing or ambiguous staged executor, a changed migration
registry, active import, old backup, or changed script requires separate
review. There is deliberately no auto-cleanup, backup rotation, migration
bypass, auto-rollback on wrapper errors, or recovery closure.

The offline fixture substitutes only disposable paths and mocks network,
database, and service calls. It is not a real production test. Windows CI
parses the launcher and verifies unsafe requests stop before SSH.
