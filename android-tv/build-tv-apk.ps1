$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$tvDir = $PSScriptRoot
$buildDir = Join-Path $tvDir 'build'
$outDir = Join-Path $root 'release\tv'
$resDir = Join-Path $tvDir 'res'
$drawDir = Join-Path $resDir 'drawable-xhdpi'
$assetsWeb = Join-Path $tvDir 'assets\web'

$sdk = 'D:\AndroidSDK'
$aapt2 = "$sdk\build-tools\35.0.0\aapt2.exe"
$d8 = "$sdk\build-tools\35.0.0\d8.bat"
$zipalign = "$sdk\build-tools\35.0.0\zipalign.exe"
$apksigner = "$sdk\build-tools\35.0.0\apksigner.bat"
$androidJar = "$sdk\platforms\android-34\android.jar"
$jdkBin = 'D:\Programs\java\jdk-21.0.6+7\bin'
$javac = "$jdkBin\javac.exe"
$keystore = Join-Path $env:USERPROFILE '.android\debug.keystore'

# 1. Build web frontend
Push-Location $root
try {
    npm run build
} finally {
    Pop-Location
}

# 2. Prepare clean asset & build directories
New-Item -ItemType Directory -Force -Path $drawDir, $outDir | Out-Null
if (Test-Path $buildDir) { Remove-Item -Recurse -Force $buildDir }
if (Test-Path $assetsWeb) { Remove-Item -Recurse -Force $assetsWeb }
New-Item -ItemType Directory -Force -Path "$buildDir\res_flat", "$buildDir\gen", "$buildDir\classes", "$buildDir\dex", $assetsWeb | Out-Null

# Copy dist/* to assets/web/ (exclude sw.js & icons not needed inside webview)
Copy-Item -Recurse -Force "$root\dist\*" $assetsWeb
Remove-Item -Force -ErrorAction SilentlyContinue "$assetsWeb\sw.js", "$assetsWeb\manifest.webmanifest", "$assetsWeb\icon-512.png", "$assetsWeb\icon-192.png", "$assetsWeb\icon.svg"

# 3. Generate cinematic Red Room TV Banner (640x360) and App Icon (256x256)
Add-Type -AssemblyName System.Drawing

$srcIconPath = Join-Path $root 'src-tauri\icons\icon.png'
$srcIcon = [System.Drawing.Image]::FromFile($srcIconPath)

function New-RoundedRectPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $p.AddArc($x, $y, $d, $d, 180, 90)
    $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $p.CloseFigure()
    return $p
}

# --- Generate 640x360 TV Banner ---
$bw = 640; $bh = 360
$banner = New-Object System.Drawing.Bitmap($bw, $bh)
$g = [System.Drawing.Graphics]::FromImage($banner)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

# Deep velvet Red Room gradient background
$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)),
    (New-Object System.Drawing.Point($bw, $bh)),
    [System.Drawing.Color]::FromArgb(255, 68, 10, 14),
    [System.Drawing.Color]::FromArgb(255, 14, 5, 7)
)
$g.FillRectangle($bgBrush, 0, 0, $bw, $bh)

# Subtle vertical velvet curtain folds
for ($cx = 0; $cx -lt $bw; $cx += 40) {
    $p1 = New-Object System.Drawing.Point($cx, 0)
    $p2 = New-Object System.Drawing.Point(($cx + 40), 0)
    $foldBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $p1,
        $p2,
        [System.Drawing.Color]::FromArgb(28, 0, 0, 0),
        [System.Drawing.Color]::FromArgb(20, 210, 40, 40)
    )
    $g.FillRectangle($foldBrush, $cx, 0, 40, $bh - 34)
    $foldBrush.Dispose()
}

# Classic Twin Peaks chevron floor along bottom 34px
$floorY = $bh - 34
$creamBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 240, 232, 214))
$inkBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 18, 14, 14))
$g.FillRectangle($creamBrush, 0, $floorY, $bw, 34)
$step = 32
$zigPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 18, 14, 14), 10)
$zigPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Miter
$pts = New-Object System.Collections.Generic.List[System.Drawing.PointF]
for ($i = -1; $i -le ($bw / $step) + 2; $i++) {
    $px = [float]($i * $step)
    $py = if (($i % 2) -eq 0) { [float]($floorY + 8) } else { [float]($floorY + 26) }
    $pts.Add((New-Object System.Drawing.PointF($px, $py)))
}
$g.DrawLines($zigPen, $pts.ToArray())
$goldLine = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(200, 212, 168, 92), 2)
$g.DrawLine($goldLine, 0, $floorY, $bw, $floorY)

# Framed Crimson Watercolor Eye Emblem on the left
$cardX = 48; $cardY = 58; $cardS = 208
$shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(140, 0, 0, 0))
$shPath = New-RoundedRectPath ($cardX + 6) ($cardY + 8) $cardS $cardS 22
$g.FillPath($shadowBrush, $shPath)
$clipPath = New-RoundedRectPath $cardX $cardY $cardS $cardS 22
$state = $g.Save()
$g.SetClip($clipPath)
$g.DrawImage($srcIcon, $cardX, $cardY, $cardS, $cardS)
$g.Restore($state)
$framePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 232, 198, 132), 3)
$g.DrawPath($framePen, $clipPath)

# Editorial Typography on the right
$titleFont = New-Object System.Drawing.Font('Georgia', 34, [System.Drawing.FontStyle]::Bold)
$subFont = New-Object System.Drawing.Font('Microsoft YaHei UI', 16, [System.Drawing.FontStyle]::Bold)
$tagFont = New-Object System.Drawing.Font('Segoe UI', 11, [System.Drawing.FontStyle]::Bold)
$creamText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 248, 242, 230))
$goldText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 238, 198, 122))
$mutedText = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(210, 224, 180, 174))

$g.DrawString('THE BLACK LODGE', $tagFont, $goldText, 294, 86)
$g.DrawString('LYNCH', $titleFont, $creamText, 290, 114)
$g.DrawString('MATCH', $titleFont, $creamText, 290, 166)

# Explicit Unicode escapes for Chinese subtitle: 红房间 · TV 版
$zhSub = -join ([char[]]@(0x7EA2, 0x623F, 0x95F4, 0x0020, 0x00B7, 0x0020)) + 'TV EDITION'
$g.DrawString($zhSub, $subFont, $mutedText, 294, 234)

$bannerPath = Join-Path $drawDir 'tv_banner.png'
$banner.Save($bannerPath, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $banner.Dispose()

# --- Generate 256x256 App Icon ---
$iw = 256
$iconBmp = New-Object System.Drawing.Bitmap($iw, $iw)
$ig = [System.Drawing.Graphics]::FromImage($iconBmp)
$ig.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$ig.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$ibBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 24, 8, 10))
$ig.FillRectangle($ibBg, 0, 0, $iw, $iw)
$iPath = New-RoundedRectPath 14 14 ($iw - 28) ($iw - 28) 32
$iState = $ig.Save()
$ig.SetClip($iPath)
$ig.DrawImage($srcIcon, 14, 14, $iw - 28, $iw - 28)
$ig.Restore($iState)
$iPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 232, 198, 132), 4)
$ig.DrawPath($iPen, $iPath)
$iconPath = Join-Path $drawDir 'ic_launcher.png'
$iconBmp.Save($iconPath, [System.Drawing.Imaging.ImageFormat]::Png)
$ig.Dispose(); $iconBmp.Dispose(); $srcIcon.Dispose()

# 4. Compile resources with aapt2 (do not use -A on Windows as aapt2 writes backslash zip entries)
& $aapt2 compile --dir $resDir -o "$buildDir\res_flat.zip"
& $aapt2 link `
    -o "$buildDir\unsigned.apk" `
    -I $androidJar `
    --manifest "$tvDir\AndroidManifest.xml" `
    --java "$buildDir\gen" `
    --min-sdk-version 24 `
    --target-sdk-version 34 `
    "$buildDir\res_flat.zip"

# 5. Compile Java & DEX
$javaFiles = @(
    "$tvDir\src\io\github\braineno\lynchmatch\tv\MainActivity.java"
) + (Get-ChildItem -Recurse "$buildDir\gen" -Filter '*.java' | ForEach-Object { $_.FullName })

& $javac -source 11 -target 11 -encoding UTF-8 -classpath $androidJar -d "$buildDir\classes" @javaFiles
$classFiles = Get-ChildItem -Recurse "$buildDir\classes" -Filter '*.class' | ForEach-Object { $_.FullName }
& $d8 --min-api 24 --lib $androidJar --output "$buildDir\dex" @classFiles

# 6. Inject classes.dex and assets/ (with POSIX forward slashes) into APK, zipalign, and sign
Push-Location "$buildDir\dex"
try {
    & "$jdkBin\jar.exe" uf "$buildDir\unsigned.apk" classes.dex
} finally {
    Pop-Location
}
Push-Location $tvDir
try {
    & "$jdkBin\jar.exe" uf "$buildDir\unsigned.apk" assets
} finally {
    Pop-Location
}

& $zipalign -f -p 4 "$buildDir\unsigned.apk" "$buildDir\aligned.apk"
$finalApk = Join-Path $outDir 'LynchMatch-TV-v1.2.0.apk'
& $apksigner sign `
    --ks $keystore `
    --ks-key-alias androiddebugkey `
    --ks-pass pass:android `
    --key-pass pass:android `
    --out $finalApk `
    "$buildDir\aligned.apk"

Get-Item $finalApk | Select-Object FullName, Length
