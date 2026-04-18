param(
    [string]$GatewayBaseUrl = "http://localhost:8080",
    [string]$AdminUsername = "admin",
    [string]$AdminPassword = "password",
    [string]$ClientUsername = "client1",
    [string]$ClientPassword = "password"
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Invoke-Api {
    param(
        [ValidateSet("GET", "POST", "PUT", "PATCH", "DELETE")]
        [string]$Method,
        [string]$Url,
        [hashtable]$Headers = @{},
        $Body = $null
    )
    $args = @{
        Method = $Method
        Uri = $Url
        Headers = $Headers
        TimeoutSec = 20
    }
    if ($null -ne $Body) {
        $args.ContentType = "application/json"
        $args.Body = ($Body | ConvertTo-Json -Depth 6 -Compress)
    }
    return Invoke-RestMethod @args
}

function Parse-ErrorJson {
    param($ExceptionRecord)
    if ($ExceptionRecord.ErrorDetails -and -not [string]::IsNullOrWhiteSpace($ExceptionRecord.ErrorDetails.Message)) {
        try {
            return $ExceptionRecord.ErrorDetails.Message | ConvertFrom-Json
        } catch {
            # fall through and try response stream
        }
    }
    $response = $ExceptionRecord.Exception.Response
    if ($null -ne $response) {
        try {
            $stream = $response.GetResponseStream()
            if ($null -ne $stream) {
                $reader = New-Object System.IO.StreamReader($stream)
                $raw = $reader.ReadToEnd()
                if (-not [string]::IsNullOrWhiteSpace($raw)) {
                    return $raw | ConvertFrom-Json
                }
            }
        } catch {
            # keep null fallback
        }
    }
    return $null
}

function Assert-ExpectedFailure {
    param(
        [string]$Label,
        [scriptblock]$Action,
        [int]$ExpectedStatus,
        [string]$ExpectedCode = ""
    )

    try {
        & $Action | Out-Null
        throw "$Label expected HTTP $ExpectedStatus but request succeeded."
    } catch {
        $response = $_.Exception.Response
        if ($null -eq $response) {
            throw "$Label failed without HTTP response: $($_.Exception.Message)"
        }
        $status = [int]$response.StatusCode
        if ($status -ne $ExpectedStatus) {
            throw "$Label expected HTTP $ExpectedStatus but got $status."
        }

        $errorJson = Parse-ErrorJson -ExceptionRecord $_
        if ($null -eq $errorJson) {
            throw "$Label expected JSON error response but could not parse it."
        }
        if ([string]::IsNullOrWhiteSpace([string]$errorJson.code) -or [string]::IsNullOrWhiteSpace([string]$errorJson.message)) {
            throw "$Label response missing error contract fields (code/message)."
        }
        if (-not [string]::IsNullOrWhiteSpace($ExpectedCode) -and ([string]$errorJson.code -ne $ExpectedCode)) {
            throw "$Label expected code '$ExpectedCode' but got '$($errorJson.code)'."
        }
        Write-Host "$Label OK -> status=$status code=$($errorJson.code)"
    }
}

try {
    Write-Step "Login as admin and client"
    $adminLogin = Invoke-Api -Method POST -Url "$GatewayBaseUrl/api/auth/login" -Body @{
        username = $AdminUsername
        password = $AdminPassword
    }
    if ([string]::IsNullOrWhiteSpace($adminLogin.token)) {
        throw "Admin login failed: token missing."
    }
    $adminHeaders = @{ Authorization = "Bearer $($adminLogin.token)" }

    $clientLogin = Invoke-Api -Method POST -Url "$GatewayBaseUrl/api/auth/login" -Body @{
        username = $ClientUsername
        password = $ClientPassword
    }
    if ([string]::IsNullOrWhiteSpace($clientLogin.token)) {
        throw "Client login failed: token missing."
    }
    $clientHeaders = @{ Authorization = "Bearer $($clientLogin.token)" }

    Write-Step "Case 1: Role denial (CLIENT cannot access planning schedules)"
    Assert-ExpectedFailure -Label "Role denial" -ExpectedStatus 403 -ExpectedCode "forbidden" -Action {
        Invoke-Api -Method GET -Url "$GatewayBaseUrl/api/planning/vessel-schedules" -Headers $clientHeaders
    }

    Write-Step "Case 2: Capacity violation in planning assignment"
    $stamp = (Get-Date).ToString("yyMMddHHmmss")
    $schedule = Invoke-Api -Method POST -Url "$GatewayBaseUrl/api/planning/vessel-schedules" -Headers $adminHeaders -Body @{
        vesselName       = "NEG-CAP-$stamp"
        imoNumber        = "IMO-NC-$stamp"
        voyageNumber     = "VOY-NC-$stamp"
        plannedArrival   = "2026-04-20T08:00:00Z"
        plannedDeparture = "2026-04-21T08:00:00Z"
        teuCapacity      = 1
        berthId          = "B-NEG"
        distanceKm       = 100
        speedKmh         = 20
        weather          = "calm"
        traffic          = "low"
    }
    $scheduleId = $schedule.id
    if ($null -eq $scheduleId) {
        throw "Failed to create schedule for capacity test."
    }

    Assert-ExpectedFailure -Label "Capacity violation" -ExpectedStatus 409 -ExpectedCode "planning_error" -Action {
        Invoke-Api -Method POST -Url "$GatewayBaseUrl/api/planning/vessel-schedules/$scheduleId/assign-container" -Headers $adminHeaders -Body @{
            containerNumber = "NEGCONT$stamp"
            size = "40"
        }
    }

    Write-Step "Case 3: Invalid lifecycle transition in operations (LOAD without ASSIGNED)"
    $slots = Invoke-Api -Method GET -Url "$GatewayBaseUrl/api/operations/yard-slots" -Headers $adminHeaders
    $freeSlot = $slots | Where-Object { $_.status -eq "FREE" } | Select-Object -First 1
    if ($null -eq $freeSlot) {
        throw "No free slot found for invalid transition setup."
    }

    $gateIn = Invoke-Api -Method POST -Url "$GatewayBaseUrl/api/operations/gate-in" -Headers $adminHeaders -Body @{
        containerNumber = "NEGMOV$stamp"
        size = "20"
        type = "DRY"
        owner = "NEG-TEST"
        targetSlotCode = $freeSlot.slotCode
    }

    $vessels = Invoke-Api -Method GET -Url "$GatewayBaseUrl/api/operations/vessels" -Headers $adminHeaders
    if ($null -eq $vessels -or $vessels.Count -eq 0) {
        throw "No vessels available for invalid transition case."
    }
    $vesselId = $vessels[0].id

    Assert-ExpectedFailure -Label "Invalid transition" -ExpectedStatus 409 -ExpectedCode "invalid_operation" -Action {
        Invoke-Api -Method POST -Url "$GatewayBaseUrl/api/operations/move-container" -Headers $adminHeaders -Body @{
            containerId = $gateIn.containerId
            movementType = "LOAD"
            vesselId = $vesselId
        }
    }

    Write-Host ""
    Write-Host "PHASE 2 NEGATIVE REGRESSION: PASSED" -ForegroundColor Green
}
catch {
    Write-Host ""
    Write-Host "PHASE 2 NEGATIVE REGRESSION: FAILED" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
