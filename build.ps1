param([string]$AndroidRoot='C:\Program Files\Unity\Hub\Editor\6000.6.11f1\Editor\Data\PlaybackEngines\AndroidPlayer')
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$env:JAVA_HOME="$AndroidRoot\OpenJDK"
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$tools="$AndroidRoot\SDK\build-tools\36.0.0"
$platform="$AndroidRoot\SDK\platforms\android-36\android.jar"
function Invoke-BuildStep($exe){
  & $exe @args
  if($LASTEXITCODE -ne 0){throw "$exe failed ($LASTEXITCODE)"}
}
$src='app\src\main'
$out="build\run-$([guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Path "$out\classes","$out\dex" | Out-Null
$manifest=(Get-Content -Raw "$src\AndroidManifest.xml").Replace('<manifest ','<manifest package="local.sabr.reset" android:versionCode="2" android:versionName="1.1" ').Replace('<application ','<uses-sdk android:minSdkVersion="28" android:targetSdkVersion="35"/><application android:debuggable="false" ')
[IO.File]::WriteAllText("$PWD\$out\AndroidManifest.xml",$manifest)
Invoke-BuildStep "$tools\aapt2.exe" compile --dir "$src\res" -o "$out\res.zip"
Invoke-BuildStep "$tools\aapt2.exe" link -I $platform --manifest "$out\AndroidManifest.xml" -A "$src\assets" --java "$out\gen" -o "$out\base.apk" "$out\res.zip"
$files=(Get-ChildItem "$src\java","$out\gen" -Recurse -Filter *.java).FullName
Invoke-BuildStep javac -encoding UTF-8 -source 8 -target 8 -classpath $platform -d "$out\classes" @files
Invoke-BuildStep jar cf "$out\app.jar" -C "$out\classes" .
Invoke-BuildStep java -cp "$tools\lib\d8.jar" com.android.tools.r8.D8 --lib $platform --min-api 28 --output "$out\dex" "$out\app.jar"
Invoke-BuildStep jar uf "$out\base.apk" -C "$out\dex" classes.dex
Invoke-BuildStep "$tools\zipalign.exe" -f -p 4 "$out\base.apk" "$out\aligned.apk"
# Personal testing key only. Keep outside the distributed archive.
$key='build\test.jks'
if(!(Test-Path $key)){
  Invoke-BuildStep keytool -genkeypair -keystore $key -storepass android -keypass android -alias sabr -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Sabr Test'
}
Invoke-BuildStep java -jar "$tools\lib\apksigner.jar" sign --ks $key --ks-pass pass:android --out build\Sabr.apk "$out\aligned.apk"
Invoke-BuildStep java -jar "$tools\lib\apksigner.jar" verify --verbose build\Sabr.apk
Invoke-BuildStep "$tools\aapt2.exe" dump badging build\Sabr.apk
