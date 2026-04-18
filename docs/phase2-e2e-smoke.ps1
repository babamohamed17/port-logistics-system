param(
    [string]$GatewayBaseUrl = "http://localhost:8080",
    [string]$Username = "admin",
    [string]$Password = "password"
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Invoke-Api {
    param(
        [ValidateSet("GET", "POST", "PUT", "DELETE", "PATCH")]
        [string]$Method,
        [string]$Url,
        [hashtable]$Headers = @{},
        $Body = $null
    )

    $request = @{
        Method      = $Method
        Uri         = $Url
        Headers     = $Headers
        ContentType = "application/json"
    }

    if ($null -ne $Body) {
        $request.Body = ($Body | ConvertTo-Json -Depth 6 -Compress)
    }

    try {
        return Invoke-RestMethod @request
    }
    catch {
        $response = $_.Exception.Response
        if ($null -eq $response) {
            throw "Request failed on $Method $Url`n$($_.Exception.Message)"
        }
        $statusCode = $response.StatusCode.value__
        $statusText = $response.StatusDescription
        $responseBody = ""
        $stream = $response.GetResponseStream()
        if ($null -ne $stream) {
            $reader = New-Object System.IO.StreamReader($stream)
            $responseBody = $reader.ReadToEnd()
        }
        throw "HTTP $statusCode $statusText on $Method $Url`n$responseBody"
    }
}

try {
    $now = Get-Date
    $stamp = $now.ToString("yyMMddHHmmss")
    $imo = "IMO-P2-$stamp"
    $voyage = "VOY-P2-$stamp"
    $containerNumber = "P2C$stamp"
    $arrival = "2026-04-20T08:00:00Z"
    $departure = "2026-04-21T08:00:00Z"
    $departureUpdated = "2026-04-21T10:00:00Z"

    Write-Step "Login to gateway auth API"
    $login = Invoke-Api -Method "POST" -Url "$GatewayBaseUrl/api/auth/login" -Body @{
        username = $Username
        password = $Password
    }
    if ([string]::IsNullOrWhiteSpace($login.token)) {
        throw "Login succeeded but no token was returned."
    }
    $headers = @{ Authorization = "Bearer $($login.token)" }
    Write-Host "Authenticated as $($login.username) role=$($login.role)"

    Write-Step "Create vessel schedule (planning triggers ETA)"
    $createSchedule = Invoke-Api -Method "POST" -Url "$GatewayBaseUrl/api/planning/vessel-schedules" -Headers $headers -Body @{
        vesselName       = "Phase2 Smoke Vessel"
        imoNumber        = $imo
        voyageNumber     = $voyage
        plannedArrival   = $arrival
        plannedDeparture = $departure
        teuCapacity      = 500
        berthId          = "B-12"
        distanceKm       = 1200
        speedKmh         = 30
        weather          = "calm"
        traffic          = "medium"
    }

    if ($createSchedule.etaSource -ne "SCHEDULE_TRIGGER") {
        throw "Expected etaSource=SCHEDULE_TRIGGER after create; got '$($createSchedule.etaSource)'."
    }
    $scheduleId = $createSchedule.id
    Write-Host "Created schedule id=$scheduleId eta=$($createSchedule.etaPredictedHours)h source=$($createSchedule.etaSource)"

    Write-Step "Update schedule (ETA should remain schedule-driven)"
    $updateSchedule = Invoke-Api -Method "PUT" -Url "$GatewayBaseUrl/api/planning/vessel-schedules/$scheduleId" -Headers $headers -Body @{
        vesselName       = "Phase2 Smoke Vessel"
        imoNumber        = $imo
        voyageNumber     = $voyage
        plannedArrival   = $arrival
        plannedDeparture = $departureUpdated
        teuCapacity      = 520
        berthId          = "B-12"
        distanceKm       = 1200
        speedKmh         = 28
        weather          = "windy"
        traffic          = "medium"
    }

    if ($updateSchedule.etaSource -ne "SCHEDULE_TRIGGER") {
        throw "Expected etaSource=SCHEDULE_TRIGGER after update; got '$($updateSchedule.etaSource)'."
    }
    Write-Host "Updated schedule id=$scheduleId eta=$($updateSchedule.etaPredictedHours)h source=$($updateSchedule.etaSource)"

    Write-Step "Assign planned container to schedule (planning consistency path)"
    $assignPlanning = Invoke-Api -Method "POST" -Url "$GatewayBaseUrl/api/planning/vessel-schedules/$scheduleId/assign-container" -Headers $headers -Body @{
        containerNumber = $containerNumber
        size            = "20"
    }
    Write-Host "Planning assignment accepted load=$($assignPlanning.loadPercentage)%"

    Write-Step "Create operations container via gate-in"
    $slots = Invoke-Api -Method "GET" -Url "$GatewayBaseUrl/api/operations/yard-slots" -Headers $headers
    $freeSlot = $slots | Where-Object { $_.status -eq "FREE" } | Select-Object -First 1
    if ($null -eq $freeSlot) {
        throw "No FREE yard slot found for gate-in test."
    }
    $gateIn = Invoke-Api -Method "POST" -Url "$GatewayBaseUrl/api/operations/gate-in" -Headers $headers -Body @{
        containerNumber = $containerNumber
        size            = "20"
        type            = "DRY"
        owner           = "PHASE2-SMOKE"
        targetSlotCode  = $freeSlot.slotCode
    }
    Write-Host "Gate-in created containerId=$($gateIn.containerId) status=$($gateIn.containerStatus) slot=$($gateIn.slotCode)"

    Write-Step "Assign container to operations vessel (fallback ETA path)"
    $vessels = Invoke-Api -Method "GET" -Url "$GatewayBaseUrl/api/operations/vessels" -Headers $headers
    if ($null -eq $vessels -or $vessels.Count -eq 0) {
        throw "No vessels available in operations-service for assignment."
    }
    $targetVessel = $vessels[0]

    $assignOps = Invoke-Api -Method "POST" -Url "$GatewayBaseUrl/api/operations/assign-container-to-vessel" -Headers $headers -Body @{
        containerNumber = $containerNumber
        vesselId        = $targetVessel.id
        assignmentType  = "LOAD"
    }
    Write-Host "Ops assignmentId=$($assignOps.assignmentId) etaAutoTriggered=$($assignOps.etaAutoTriggered) eta=$($assignOps.etaPredictedHours)"

    Write-Step "Re-check schedule to verify ETA source priority"
    $scheduleAfterOps = Invoke-Api -Method "GET" -Url "$GatewayBaseUrl/api/planning/vessel-schedules/$scheduleId" -Headers $headers
    if ($scheduleAfterOps.etaSource -ne "SCHEDULE_TRIGGER") {
        throw "ETA source priority violation: expected SCHEDULE_TRIGGER, got '$($scheduleAfterOps.etaSource)'."
    }
    Write-Host "Schedule source priority verified: $($scheduleAfterOps.etaSource)"

    Write-Step "Check analytics dashboard health semantics"
    $dashboard = Invoke-Api -Method "GET" -Url "$GatewayBaseUrl/api/analytics/dashboard?days=7" -Headers $headers
    Write-Host "Analytics dataStatus=$($dashboard.dataStatus) dataMessage=$($dashboard.dataMessage)"

    Write-Host ""
    Write-Host "PHASE 2 E2E SMOKE: PASSED" -ForegroundColor Green
}
catch {
    Write-Host ""
    Write-Host "PHASE 2 E2E SMOKE: FAILED" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
