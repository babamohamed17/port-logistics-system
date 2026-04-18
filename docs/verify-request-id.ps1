param(
    [string]$GatewayBaseUrl = "http://localhost:8080",
    [string]$Username = "admin",
    [string]$Password = "password",
    [string]$RequestId = "",
    [switch]$SkipLogs
)

$ErrorActionPreference = "Stop"

function Write-Step {
    param([string]$Message)
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Invoke-JsonApi {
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
        $args.Body = ($Body | ConvertTo-Json -Compress)
    }
    return Invoke-RestMethod @args
}

function Invoke-HttpApi {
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
        $args.Body = ($Body | ConvertTo-Json -Compress)
    }
    $args.UseBasicParsing = $true
    return Invoke-WebRequest @args
}

function Resolve-RequestId {
    param([string]$Incoming)
    if ([string]::IsNullOrWhiteSpace($Incoming)) {
        return [Guid]::NewGuid().ToString()
    }
    return $Incoming.Trim()
}

function Parse-JsonSafe {
    param([string]$Raw)
    if ([string]::IsNullOrWhiteSpace($Raw)) {
        return $null
    }
    try {
        return $Raw | ConvertFrom-Json
    } catch {
        return $null
    }
}

function Assert-Equal {
    param(
        [string]$Label,
        [string]$Expected,
        [string]$Actual
    )
    if ($Expected -ne $Actual) {
        throw "$Label mismatch. expected='$Expected' actual='$Actual'"
    }
}

function Get-ResponseBodyText {
    param(
        $WebResponse,
        [string]$Fallback = ""
    )
    if (-not [string]::IsNullOrWhiteSpace($Fallback)) {
        return $Fallback
    }
    if ($null -eq $WebResponse) { return "" }
    $stream = $WebResponse.GetResponseStream()
    if ($null -eq $stream) { return "" }
    $reader = New-Object System.IO.StreamReader($stream)
    return $reader.ReadToEnd()
}

try {
    $rid = Resolve-RequestId -Incoming $RequestId
    Write-Host "Using request id: $rid"

    Write-Step "Unauthorized check (gateway should return request-id in header and body)"
    $unauthorizedUrl = "$GatewayBaseUrl/api/planning/vessel-schedules"
    try {
        Invoke-JsonApi -Method GET -Url $unauthorizedUrl -Headers @{ "X-Request-Id" = $rid } | Out-Null
        throw "Expected 401 on unauthorized request, but call succeeded."
    } catch {
        $resp = $_.Exception.Response
        if ($null -eq $resp) {
            throw "Unauthorized probe failed without HTTP response: $($_.Exception.Message)"
        }
        $statusCode = [int]$resp.StatusCode
        if ($statusCode -ne 401) {
            throw "Expected 401 for unauthorized probe, got $statusCode."
        }
        $headerRid = $resp.Headers["X-Request-Id"]
        Assert-Equal -Label "Unauthorized response header X-Request-Id" -Expected $rid -Actual $headerRid

        $rawFromErrorDetails = ""
        if ($_.ErrorDetails -and -not [string]::IsNullOrWhiteSpace($_.ErrorDetails.Message)) {
            $rawFromErrorDetails = $_.ErrorDetails.Message
        }
        $bodyRaw = Get-ResponseBodyText -WebResponse $resp -Fallback $rawFromErrorDetails
        $bodyJson = Parse-JsonSafe -Raw $bodyRaw
        if ($null -eq $bodyJson) {
            throw "Unauthorized response body is not valid JSON."
        }
        Assert-Equal -Label "Unauthorized JSON requestId" -Expected $rid -Actual ([string]$bodyJson.requestId)
        if ([string]::IsNullOrWhiteSpace([string]$bodyJson.code) -or [string]::IsNullOrWhiteSpace([string]$bodyJson.message)) {
            throw "Unauthorized JSON missing required fields (code/message)."
        }
        Write-Host "Unauthorized contract OK (status=401, requestId/header/body aligned)"
    }

    Write-Step "Login and authorized analytics call with same request-id"
    $loginRes = Invoke-JsonApi -Method POST -Url "$GatewayBaseUrl/api/auth/login" -Body @{
        username = $Username
        password = $Password
    }

    if ([string]::IsNullOrWhiteSpace($loginRes.token)) {
        throw "Login succeeded but token is missing."
    }

    $authHeaders = @{
        Authorization = "Bearer $($loginRes.token)"
        "X-Request-Id" = $rid
    }
    $authorizedOk = Invoke-HttpApi -Method GET -Url "$GatewayBaseUrl/api/analytics/dashboard?days=1" -Headers $authHeaders
    if ([int]$authorizedOk.StatusCode -ne 200) {
        throw "Expected 200 from authorized analytics endpoint, got $($authorizedOk.StatusCode)."
    }
    Assert-Equal -Label "Authorized response header X-Request-Id" -Expected $rid -Actual $authorizedOk.Headers["X-Request-Id"]
    Write-Host "Authorized request header propagation OK (status=200)"

    if (-not $SkipLogs) {
        Write-Step "Log correlation check (gateway + analytics containers)"
        $gatewayLogs = docker logs --since 3m port-logistics-gateway 2>&1
        $analyticsLogs = docker logs --since 3m port-logistics-analytics 2>&1

        $gatewayMatch = $gatewayLogs | Select-String -SimpleMatch $rid
        $analyticsMatch = $analyticsLogs | Select-String -SimpleMatch $rid

        if ($null -eq $gatewayMatch) {
            throw "Request id not found in gateway logs: $rid"
        }
        if ($null -eq $analyticsMatch) {
            throw "Request id not found in analytics logs: $rid"
        }
        Write-Host "Log correlation OK (gateway + analytics contain request id)"
    }

    Write-Host ""
    Write-Host "REQUEST-ID VERIFICATION: PASSED" -ForegroundColor Green
}
catch {
    Write-Host ""
    Write-Host "REQUEST-ID VERIFICATION: FAILED" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
