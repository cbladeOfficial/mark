!macro _MARK_CHECK_RUNNING _RETURN
  ${if} $IsPowerShellAvailable == 0
    nsExec::Exec `"$PowerShellPath" -NoProfile -NonInteractive -C "if ((Get-CimInstance -ClassName Win32_Process | ? { $$_.Name -eq '${APP_EXECUTABLE_FILENAME}' -and $$_.ExecutablePath -and $$_.ExecutablePath.StartsWith('$INSTDIR\', 'CurrentCultureIgnoreCase') }).Count -gt 0) { exit 0 } else { exit 1 }"`
    Pop ${_RETURN}
  ${else}
    !ifdef INSTALL_MODE_PER_ALL_USERS
      nsExec::Exec `"$CmdPath" /C tasklist /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO CSV /NH | "$SYSDIR\findstr.exe" /B /I /C:"\"${APP_EXECUTABLE_FILENAME}\""`
      Pop ${_RETURN}
    !else
      nsExec::Exec `"$CmdPath" /C tasklist /FI "USERNAME eq %USERNAME%" /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO CSV /NH | "$SYSDIR\findstr.exe" /B /I /C:"\"${APP_EXECUTABLE_FILENAME}\""`
      Pop ${_RETURN}
    !endif
  ${endIf}
!macroend

!macro _MARK_KILL_RUNNING _FORCE
  Push $0
  ${if} ${_FORCE} == 1
    ${if} $IsPowerShellAvailable == 0
      StrCpy $0 "-Force"
    ${else}
      StrCpy $0 "/F"
    ${endIf}
  ${else}
    StrCpy $0 ""
  ${endIf}

  ${if} $IsPowerShellAvailable == 0
    nsExec::Exec `"$PowerShellPath" -NoProfile -NonInteractive -C "Get-CimInstance -ClassName Win32_Process | ? { $$_.Name -eq '${APP_EXECUTABLE_FILENAME}' -and $$_.ExecutablePath -and $$_.ExecutablePath.StartsWith('$INSTDIR\', 'CurrentCultureIgnoreCase') } | % { Stop-Process -Id $$_.ProcessId $0 -ErrorAction SilentlyContinue }"`
  ${else}
    !ifdef INSTALL_MODE_PER_ALL_USERS
      nsExec::Exec `taskkill $0 /IM "${APP_EXECUTABLE_FILENAME}"`
    !else
      nsExec::Exec `"$CmdPath" /C taskkill $0 /IM "${APP_EXECUTABLE_FILENAME}" /FI "USERNAME eq %USERNAME%"`
    !endif
  ${endIf}
  Pop $0
!macroend

!macro customCheckAppRunning
  !insertmacro IS_POWERSHELL_AVAILABLE

  !insertmacro _MARK_CHECK_RUNNING $R0
  ${if} $R0 == 0
    ${if} ${isUpdated}
      Sleep 1000
      Goto _markDoStop
    ${endIf}
    ${IfNot} ${Silent}
      MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "$(appRunning)" /SD IDOK IDOK _markDoStop
      Quit
    ${endIf}

    _markDoStop:
    DetailPrint "$(appClosing)"
    !insertmacro _MARK_KILL_RUNNING 0
    Sleep 300

    StrCpy $R1 0
    _markLoop:
      IntOp $R1 $R1 + 1
      !insertmacro _MARK_CHECK_RUNNING $R0
      ${if} $R0 == 0
        Sleep 800
        !insertmacro _MARK_KILL_RUNNING 1
        !insertmacro _MARK_CHECK_RUNNING $R0
        ${if} $R0 == 0
          ${if} $R1 > 2
            MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" /SD IDCANCEL IDRETRY _markLoop
            Quit
          ${else}
            Goto _markLoop
          ${endIf}
        ${endIf}
      ${endIf}
  ${endIf}

  ; Pre-clean previous installs that contained unpacked @capacitor/android Gradle build artifacts
  ; whose >245-char paths exceed Win32 MAX_PATH (260) inside old-uninstaller atomicRMDir ($PLUGINSDIR\old-install).
  !ifndef BUILD_UNINSTALLER
    ${if} ${FileExists} "$INSTDIR\resources\app.asar.unpacked\*.*"
      nsExec::Exec `"$CmdPath" /c rd /s /q "\\?\$INSTDIR\resources\app.asar.unpacked"`
      Pop $R0
    ${endIf}

    ReadRegStr $R2 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${if} $R2 != ""
    ${andIf} $R2 != "$INSTDIR"
    ${andIf} ${FileExists} "$R2\resources\app.asar.unpacked\*.*"
      nsExec::Exec `"$CmdPath" /c rd /s /q "\\?\$R2\resources\app.asar.unpacked"`
      Pop $R0
    ${endIf}
  !endif
!macroend
