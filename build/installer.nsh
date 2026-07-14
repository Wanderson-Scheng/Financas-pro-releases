; Custom NSIS script — limpa AppData ao instalar e desinstalar

!macro customInstall
  ; Apaga dados antigos ao reinstalar (garante arranque limpo)
  RMDir /r "$APPDATA\GuiaFin"
!macroend

!macro customUnInstall
  ; Apaga AppData ao desinstalar
  RMDir /r "$APPDATA\GuiaFin"
!macroend
