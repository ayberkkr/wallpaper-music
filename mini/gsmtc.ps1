# Windows medya oturumunu (Spotify, tarayıcı, Groove vb.) okur; her saniye bir JSON satırı yazar.
# Komutlar standart girdiden: pp / next / prev. Kapak ana süreçte iTunes aramasından alınır
# (PowerShell 5.1 kapak akışını .NET akışına çeviremiyor).
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskG = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type]$t) { $task = $asTaskG.MakeGenericMethod($t).Invoke($null, @($op)); [void]$task.Wait(4000); $task.Result }

$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$mgr = Wait-Op ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

$stdin = New-Object IO.StreamReader([Console]::OpenStandardInput())   # Console.In.ReadLineAsync .NET Framework'te bekletir
$inTask = $stdin.ReadLineAsync()
while ($true) {
  $s = $mgr.GetCurrentSession()
  if ($inTask.IsCompleted) {
    $c = $inTask.Result
    if ($null -eq $c) { break }
    if ($s) {
      switch ($c.Trim()) {
        'pp'   { $null = Wait-Op ($s.TryTogglePlayPauseAsync()) ([bool]) }
        'next' { $null = Wait-Op ($s.TrySkipNextAsync()) ([bool]) }
        'prev' { $null = Wait-Op ($s.TrySkipPreviousAsync()) ([bool]) }
      }
      Start-Sleep -Milliseconds 250
    }
    $inTask = $stdin.ReadLineAsync()
    continue
  }
  if (-not $s) {
    '{"none":true}'
  } else {
    $p = Wait-Op ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    $pb = $s.GetPlaybackInfo(); $tl = $s.GetTimelineProperties()
    $playing = [int]$pb.PlaybackStatus -eq 4
    $pos = $tl.Position.TotalSeconds
    if ($playing -and $tl.LastUpdatedTime.Year -gt 2000) { $pos += ([DateTimeOffset]::Now - $tl.LastUpdatedTime).TotalSeconds }
    $o = [ordered]@{ title = "$($p.Title)"; artist = "$($p.Artist)"; album = "$($p.AlbumTitle)"; playing = $playing; pos = [math]::Round([math]::Max(0, $pos), 2); dur = [math]::Round($tl.EndTime.TotalSeconds, 2); app = "$($s.SourceAppUserModelId)" }
    $o | ConvertTo-Json -Compress
  }
  Start-Sleep -Milliseconds 1000
}
