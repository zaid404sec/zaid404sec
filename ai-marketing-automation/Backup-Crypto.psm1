Set-StrictMode -Version Latest

function Get-PacBackupKeys {
  param([Parameter(Mandatory)][string]$Password,[Parameter(Mandatory)][byte[]]$Salt)
  $kdf = [System.Security.Cryptography.Rfc2898DeriveBytes]::new($Password,$Salt,250000,[System.Security.Cryptography.HashAlgorithmName]::SHA256)
  try {
    $material = $kdf.GetBytes(64)
    return @{ EncryptionKey = [byte[]]$material[0..31]; MacKey = [byte[]]$material[32..63] }
  } finally { $kdf.Dispose() }
}

function Get-PacBackupHmac {
  param([Parameter(Mandatory)][string]$Path,[Parameter(Mandatory)][byte[]]$Key,[Parameter(Mandatory)][long]$Length)
  $hmac = [System.Security.Cryptography.HMACSHA256]::new($Key)
  $stream = [System.IO.File]::OpenRead($Path)
  $buffer = New-Object byte[] (1024 * 1024)
  $remaining = $Length
  try {
    while ($remaining -gt 0) {
      $count = [int][Math]::Min($buffer.Length,$remaining)
      $read = $stream.Read($buffer,0,$count)
      if ($read -le 0) { throw 'Encrypted backup ended before its integrity check completed.' }
      [void]$hmac.TransformBlock($buffer,0,$read,$buffer,0)
      $remaining -= $read
    }
    [void]$hmac.TransformFinalBlock([byte[]]@(),0,0)
    return [byte[]]$hmac.Hash
  } finally { $stream.Dispose(); $hmac.Dispose() }
}

function Protect-PacBackupArchive {
  param(
    [Parameter(Mandatory)][string]$InputPath,
    [Parameter(Mandatory)][string]$OutputPath,
    [Parameter(Mandatory)][string]$Password
  )
  if (-not (Test-Path -LiteralPath $InputPath -PathType Leaf)) { throw 'Backup archive input file was not found.' }
  if ($Password.Length -lt 14) { throw 'Use a backup password of at least 14 characters.' }
  $salt = New-Object byte[] 16
  $iv = New-Object byte[] 16
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($salt); $rng.GetBytes($iv); $rng.Dispose()
  $keys = Get-PacBackupKeys -Password $Password -Salt $salt
  $aes = [System.Security.Cryptography.Aes]::Create()
  $input = [System.IO.File]::OpenRead($InputPath)
  $output = [System.IO.File]::Create($OutputPath)
  $crypto = $null
  try {
    $aes.KeySize = 256
    $aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
    $aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
    $aes.Key = $keys.EncryptionKey
    $aes.IV = $iv
    $magic = [System.Text.Encoding]::ASCII.GetBytes('PACBKP01')
    $output.Write($magic,0,$magic.Length)
    $output.Write($salt,0,$salt.Length)
    $output.Write($iv,0,$iv.Length)
    $crypto = [System.Security.Cryptography.CryptoStream]::new($output,$aes.CreateEncryptor(),[System.Security.Cryptography.CryptoStreamMode]::Write)
    $buffer = New-Object byte[] (1024 * 1024)
    while (($read = $input.Read($buffer,0,$buffer.Length)) -gt 0) { $crypto.Write($buffer,0,$read) }
    $crypto.FlushFinalBlock()
  } finally {
    $input.Dispose()
    if ($crypto) { $crypto.Dispose() } else { $output.Dispose() }
    $aes.Dispose()
  }
  try {
    $unsignedLength = (Get-Item -LiteralPath $OutputPath).Length
    $mac = Get-PacBackupHmac -Path $OutputPath -Key $keys.MacKey -Length $unsignedLength
    $append = [System.IO.File]::Open($OutputPath,[System.IO.FileMode]::Open,[System.IO.FileAccess]::Write,[System.IO.FileShare]::None)
    try { $append.Seek(0,[System.IO.SeekOrigin]::End) | Out-Null; $append.Write($mac,0,$mac.Length) } finally { $append.Dispose() }
    return $OutputPath
  } catch {
    if (Test-Path -LiteralPath $OutputPath) { Remove-Item -LiteralPath $OutputPath -Force }
    throw
  }
}

function Unprotect-PacBackupArchive {
  param(
    [Parameter(Mandatory)][string]$InputPath,
    [Parameter(Mandatory)][string]$OutputPath,
    [Parameter(Mandatory)][string]$Password
  )
  if (-not (Test-Path -LiteralPath $InputPath -PathType Leaf)) { throw 'Encrypted backup file was not found.' }
  if ($Password.Length -lt 14) { throw 'Backup password is invalid or too short.' }
  $stream = [System.IO.File]::OpenRead($InputPath)
  $cipherTemp = [System.IO.Path]::GetTempFileName()
  $keys = $null
  $aes = $null
  $success = $false
  try {
    if ($stream.Length -lt 72) { throw 'Encrypted backup is too small to be valid.' }
    $magic = New-Object byte[] 8
    $salt = New-Object byte[] 16
    $iv = New-Object byte[] 16
    if ($stream.Read($magic,0,8) -ne 8 -or [System.Text.Encoding]::ASCII.GetString($magic) -ne 'PACBKP01') { throw 'Backup file header is invalid.' }
    if ($stream.Read($salt,0,16) -ne 16 -or $stream.Read($iv,0,16) -ne 16) { throw 'Backup encryption header is incomplete.' }
    $cipherLength = $stream.Length - 72
    $keys = Get-PacBackupKeys -Password $Password -Salt $salt
    $expectedMac = Get-PacBackupHmac -Path $InputPath -Key $keys.MacKey -Length ($stream.Length - 32)
    $stream.Seek(-32,[System.IO.SeekOrigin]::End) | Out-Null
    $storedMac = New-Object byte[] 32
    if ($stream.Read($storedMac,0,32) -ne 32) { throw 'Backup integrity record is incomplete.' }
    $difference = 0
    for ($i=0; $i -lt 32; $i++) { $difference = $difference -bor ($expectedMac[$i] -bxor $storedMac[$i]) }
    if ($difference -ne 0) { throw 'Backup password is incorrect or the encrypted backup has been modified.' }
    $stream.Seek(40,[System.IO.SeekOrigin]::Begin) | Out-Null
    $cipherOut = [System.IO.File]::Create($cipherTemp)
    try {
      $buffer = New-Object byte[] (1024 * 1024)
      $remaining = $cipherLength
      while ($remaining -gt 0) {
        $count = [int][Math]::Min($buffer.Length,$remaining)
        $read = $stream.Read($buffer,0,$count)
        if ($read -le 0) { throw 'Encrypted backup ciphertext is truncated.' }
        $cipherOut.Write($buffer,0,$read)
        $remaining -= $read
      }
    } finally { $cipherOut.Dispose() }
    $aes = [System.Security.Cryptography.Aes]::Create()
    $aes.KeySize = 256
    $aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
    $aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
    $aes.Key = $keys.EncryptionKey
    $aes.IV = $iv
    $cipherIn = [System.IO.File]::OpenRead($cipherTemp)
    $plainOut = [System.IO.File]::Create($OutputPath)
    $crypto = [System.Security.Cryptography.CryptoStream]::new($cipherIn,$aes.CreateDecryptor(),[System.Security.Cryptography.CryptoStreamMode]::Read)
    try {
      $buffer = New-Object byte[] (1024 * 1024)
      while (($read = $crypto.Read($buffer,0,$buffer.Length)) -gt 0) { $plainOut.Write($buffer,0,$read) }
    } finally { $crypto.Dispose(); $plainOut.Dispose(); $aes.Dispose() }
    $success = $true
    return $OutputPath
  } finally {
    $stream.Dispose()
    if (Test-Path -LiteralPath $cipherTemp) { Remove-Item -LiteralPath $cipherTemp -Force }
    if (-not $success -and (Test-Path -LiteralPath $OutputPath)) { Remove-Item -LiteralPath $OutputPath -Force }
  }
}

Export-ModuleMember -Function Protect-PacBackupArchive,Unprotect-PacBackupArchive
