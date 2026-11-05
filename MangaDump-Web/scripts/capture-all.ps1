$artifactDir = "C:\Users\Bhushan\.gemini\antigravity\brain\a1d723ef-595d-485e-a74f-fc8659dc5084\screenshots"
if (!(Test-Path $artifactDir)) {
    New-Item -ItemType Directory -Path $artifactDir -Force | Out-Null
}

$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"

# Start the node static server
$serverProcess = Start-Process node -ArgumentList "MangaDump-Web/scripts/serve-spa.mjs" -PassThru
Start-Sleep -Seconds 2

$screens = @(
    @{ name = "home"; path = "/" },
    @{ name = "browse"; path = "/browse" },
    @{ name = "manga-detail"; path = "/series/blade-of-shadows" },
    @{ name = "reader"; path = "/series/blade-of-shadows/chapter/1" },
    @{ name = "library"; path = "/library" }
)

$viewports = @(
    @{ name = "mobile-390"; w = 390; h = 844 },
    @{ name = "tablet-768"; w = 768; h = 1024 },
    @{ name = "desktop-1440"; w = 1440; h = 900 }
)

foreach ($s in $screens) {
    foreach ($vp in $viewports) {
        $filename = "$($s.name)-$($vp.name).png"
        $outPath = Join-Path $artifactDir $filename
        $url = "http://127.0.0.1:4173$($s.path)"

        Write-Host "Capturing $filename at $($vp.w)x$($vp.h)..."
        Start-Process -FilePath $chrome -ArgumentList "--headless=new", "--no-sandbox", "--disable-gpu", "--window-size=$($vp.w),$($vp.h)", "--screenshot=$outPath", $url -Wait

        if (Test-Path $outPath) {
            $len = (Get-Item $outPath).Length
            Write-Host "[OK] Captured $filename ($len bytes)"
        } else {
            Write-Host "[FAIL] Failed: $filename"
        }
    }
}

# Stop server process
Stop-Process -Id $serverProcess.Id -Force
Write-Host "All captures finished."
