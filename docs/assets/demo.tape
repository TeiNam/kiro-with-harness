# README 데모: 하네스를 클론한 빈 폴더에서 `mkdir -p home app && vhs demo.tape`. 임시 HOME 을 써서 실제 ~/.kiro 를 건드리지 않는다
Output demo.gif
Set Width 1080
Set Height 620
Set FontSize 16
Set FontFamily "MesloLGLDZ Nerd Font Mono"
Set Padding 20
Set Theme "Catppuccin Mocha"
Set TypingSpeed 35ms
Set Framerate 12
Set Shell bash
Hide
Type "export HOME=$PWD/home PS1='$ ' && cd app && git init -q && clear && echo '# Install the frontend kit into this project'" Enter
Sleep 800ms
Show
Sleep 500ms
Type "node ../kiro-with-harness/install.js ide --dev=frontend"
Sleep 400ms
Enter
Sleep 3s
Type "clear; ls .kiro .kiro/agents .kiro/skills .kiro/hooks"
Sleep 300ms
Enter
Sleep 3500ms
Type "node ../kiro-with-harness/install.js --status"
Sleep 300ms
Enter
Sleep 4s
