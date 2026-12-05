# =============================================================================
# Deploy Gemini Arena to Google Cloud Run (Windows PowerShell)
# Reads GEMINI_API_KEY locally from .env.local without printing it to console.
# Usage: .\deploy-cloud-run.ps1 -ProjectId "your-gcp-project-id" -Region "asia-southeast1"
# =============================================================================
param(
    [Parameter(Mandatory=$false)]
    [string]$ProjectId = "",

    [Parameter(Mandatory=$false)]
    [string]$Region = "asia-southeast1",

    [Parameter(Mandatory=$false)]
    [string]$ServiceName = "gemini-arena"
)

$ErrorActionPreference = "Stop"

if (-not $ProjectId) {
    $ProjectId = (gcloud config get-value project 2>$null).Trim()
}
if (-not $ProjectId -or $ProjectId -eq "(unset)") {
    Write-Error "Please pass -ProjectId <your-gcp-project-id> or run 'gcloud config set project <id>'."
}

$EnvFile = Join-Path $PSScriptRoot ".env.local"
$ApiKey = $env:GEMINI_API_KEY
if (-not $ApiKey -and (Test-Path $EnvFile)) {
    foreach ($line in Get-Content $EnvFile) {
        if ($line -match "^GEMINI_API_KEY=(.+)$") {
            $ApiKey = $Matches[1].Trim().Trim('"').Trim("'")
        }
    }
}

if (-not $ApiKey -or $ApiKey -eq "your_gemini_api_key_here") {
    Write-Error "GEMINI_API_KEY is missing in .env.local"
}

Write-Host "Deploying $ServiceName to Cloud Run (Project: $ProjectId, Region: $Region)..." -ForegroundColor Cyan

# Write temporary env-vars YAML file for gcloud so the key is never echoed in process args, then delete immediately
$TempEnvYaml = Join-Path $env:TEMP ("cr-env-" + [guid]::NewGuid().ToString() + ".yaml")
try {
    $yamlLines = @(
        "GEMINI_API_KEY: `"$ApiKey`"",
        "GEMINI_MODEL_FLASH: `"gemini-3.5-flash-lite`"",
        "GEMINI_MODEL_HYDROGEN: `"gemini-4-hydrogen`"",
        "GEMINI_MODEL_NEON: `"gemini-4-neon`"",
        "GEMINI_MODEL_CARBON: `"gemini-4-carbon`"",
        "GEMINI_JUDGE_MODEL: `"gemini-4-hydrogen`""
    )
    [System.IO.File]::WriteAllLines($TempEnvYaml, $yamlLines, (New-Object System.Text.UTF8Encoding($false)))

    gcloud run deploy $ServiceName `
        --source $PSScriptRoot `
        --project $ProjectId `
        --region $Region `
        --allow-unauthenticated `
        --min-instances 1 `
        --max-instances 10 `
        --concurrency 80 `
        --timeout 120 `
        --memory 1Gi `
        --cpu 2 `
        --quiet `
        --env-vars-file $TempEnvYaml
} finally {
    if (Test-Path $TempEnvYaml) {
        Remove-Item $TempEnvYaml -Force
    }
}
