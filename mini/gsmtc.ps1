# Windows medya oturumunu (Spotify, tarayıcı, Groove vb.) okur; her saniye bir JSON satırı yazar.
# Komutlar standart girdiden: pp / next / prev. Kapak ana süreçte iTunes aramasından alınır
# (PowerShell 5.1 kapak akışını .NET akışına çeviremiyor).
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskG = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [Type]$t) { $task = $asTaskG.MakeGenericMethod($t).Invoke($null, @($op)); [void]$task.Wait(4000); $task.Result }

# Tam ekran (oyun, tam ekran video): öndeki pencere monitörün tamamını kaplıyor ve büyütülmüş değil.
# Büyütülmüş pencere görev çubuğunu açık bırakır, o sayılmaz. Masaüstü ve görev çubuğu da sayılmaz.
Add-Type -Namespace PlakMini -Name Fs -UsingNamespace System.Text -MemberDefinition @'
[StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
[StructLayout(LayoutKind.Sequential)] public struct MONITORINFO { public int cbSize; public RECT rcMonitor, rcWork; public int dwFlags; }
[DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
[DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
[DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, int f);
[DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref MONITORINFO mi);
[DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
public static bool Check() {
  IntPtr h = GetForegroundWindow(); if (h == IntPtr.Zero || IsZoomed(h)) return false;
  var sb = new StringBuilder(64); GetClassName(h, sb, 64); string c = sb.ToString();
  if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd") return false;
  RECT r; if (!GetWindowRect(h, out r)) return false;
  var mi = new MONITORINFO(); mi.cbSize = Marshal.SizeOf(mi);
  if (!GetMonitorInfo(MonitorFromWindow(h, 2), ref mi)) return false;
  return r.L <= mi.rcMonitor.L && r.T <= mi.rcMonitor.T && r.R >= mi.rcMonitor.R && r.B >= mi.rcMonitor.B;
}
'@
[void][PlakMini.Fs]::SetProcessDPIAware()
function Get-Fs { [PlakMini.Fs]::Check() }

$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$mgr = Wait-Op ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

[System.GC]::Collect()   # Add-Type derlemesinden kalan belleği bırak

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
    [ordered]@{ none = $true; fs = (Get-Fs) } | ConvertTo-Json -Compress
  } else {
    $p = Wait-Op ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    $pb = $s.GetPlaybackInfo(); $tl = $s.GetTimelineProperties()
    $playing = [int]$pb.PlaybackStatus -eq 4
    $pos = $tl.Position.TotalSeconds
    if ($playing -and $tl.LastUpdatedTime.Year -gt 2000) { $pos += ([DateTimeOffset]::Now - $tl.LastUpdatedTime).TotalSeconds }
    $o = [ordered]@{ title = "$($p.Title)"; artist = "$($p.Artist)"; album = "$($p.AlbumTitle)"; playing = $playing; pos = [math]::Round([math]::Max(0, $pos), 2); dur = [math]::Round($tl.EndTime.TotalSeconds, 2); app = "$($s.SourceAppUserModelId)"; fs = (Get-Fs) }
    $o | ConvertTo-Json -Compress
  }
  Start-Sleep -Milliseconds 1000
}
