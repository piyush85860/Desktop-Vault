@echo off
call "C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\Common7\Tools\VsDevCmd.bat" -no_logo -host_arch=x64 -arch=x64
if errorlevel 1 exit /b %errorlevel%
call "C:\Users\Asus\Desktop\Desktop Locker\tmp\vcpkg\vcpkg.exe" install libsodium:x64-no-sdk --overlay-triplets=tmp/vcpkg-triplets
