//go:build windows

package main

import (
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

var (
	user32      = syscall.NewLazyDLL("user32.dll")
	messageBoxW = user32.NewProc("MessageBoxW")
)

const (
	mbOK           = 0x00000000
	mbYesNo        = 0x00000004
	mbIconInfo     = 0x00000040
	mbIconError    = 0x00000010
	mbIconQuestion = 0x00000020
	idYes          = 6
)

func msgBox(title, text string, flags uintptr) int {
	t, _ := syscall.UTF16PtrFromString(title)
	m, _ := syscall.UTF16PtrFromString(text)
	r, _, _ := messageBoxW.Call(0, uintptr(unsafe.Pointer(m)), uintptr(unsafe.Pointer(t)), flags)
	return int(r)
}

func fatal(text string) {
	msgBox("BL", text, mbOK|mbIconError)
	os.Exit(1)
}

func hidden(cmd *exec.Cmd) *exec.Cmd {
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	return cmd
}

func browserCandidates() []string {
	var out []string
	for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		base := os.Getenv(env)
		if base == "" {
			continue
		}
		out = append(out,
			filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe"),
			filepath.Join(base, "Google", "Chrome", "Application", "chrome.exe"),
			filepath.Join(base, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"),
		)
	}
	return out
}

// openWindow opens the game in a chromeless app window with its own profile.
func openWindow(url, profile string) error {
	_ = os.MkdirAll(profile, 0o755)
	for _, b := range browserCandidates() {
		if _, err := os.Stat(b); err != nil {
			continue
		}
		cmd := exec.Command(b,
			"--app="+url,
			"--user-data-dir="+profile,
			"--no-first-run",
			"--no-default-browser-check",
			"--disable-features=Translate,msEdgeSidebarV2,msHubApps",
			"--window-size=1440,920",
			"--disable-extensions",
		)
		if err := cmd.Start(); err == nil {
			go cmd.Wait()
			return nil
		}
	}
	// last resort: the default browser
	cmd := hidden(exec.Command("rundll32", "url.dll,FileProtocolHandler", url))
	if err := cmd.Start(); err != nil {
		return errors.New("no supported browser found")
	}
	return nil
}

func psQuote(s string) string { return "'" + strings.ReplaceAll(s, "'", "''") + "'" }

func runPS(script string) error {
	return hidden(exec.Command("powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script)).Run()
}

func shortcutScript(lnk, target, dir string) string {
	return fmt.Sprintf("$w=New-Object -ComObject WScript.Shell;$s=$w.CreateShortcut(%s);$s.TargetPath=%s;$s.WorkingDirectory=%s;$s.IconLocation=%s;$s.Description='BL - The Life Simulator';$s.Save();",
		lnk, psQuote(target), psQuote(dir), psQuote(target+",0"))
}

// runInstaller performs a per-user install (no administrator rights needed).
func runInstaller(self string) {
	if msgBox("Install BL", "Install BL — The Life Simulator for your Windows account?\n\nIt will be installed to your user programs folder with a Start Menu shortcut. No administrator rights are needed.", mbYesNo|mbIconQuestion) != idYes {
		return
	}
	dir := filepath.Join(localDir(), "Programs", "BL")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		fatal("Could not create " + dir + ": " + err.Error())
	}
	target := filepath.Join(dir, "BL.exe")
	data, err := os.ReadFile(self)
	if err != nil {
		fatal("Could not read the installer: " + err.Error())
	}
	if err := os.WriteFile(target, data, 0o755); err != nil {
		fatal("Could not copy BL into place (is BL already running?): " + err.Error())
	}
	startMenu := filepath.Join(os.Getenv("APPDATA"), "Microsoft", "Windows", "Start Menu", "Programs", "BL.lnk")
	script := shortcutScript(psQuote(startMenu), target, dir)
	desktop := msgBox("Install BL", "Add a shortcut to your desktop as well?", mbYesNo|mbIconQuestion) == idYes
	if desktop {
		script += shortcutScript("(Join-Path ([Environment]::GetFolderPath('Desktop')) 'BL.lnk')", target, dir)
	}
	_ = runPS(script)
	key := `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\BL`
	for _, kv := range [][2]string{
		{"DisplayName", "BL — The Life Simulator"}, {"DisplayVersion", version}, {"Publisher", "BL Project"},
		{"DisplayIcon", target + ",0"}, {"InstallLocation", dir}, {"UninstallString", "\"" + target + "\" --uninstall"},
	} {
		_ = hidden(exec.Command("reg", "add", key, "/v", kv[0], "/t", "REG_SZ", "/d", kv[1], "/f")).Run()
	}
	_ = hidden(exec.Command("reg", "add", key, "/v", "NoModify", "/t", "REG_DWORD", "/d", "1", "/f")).Run()
	_ = hidden(exec.Command("reg", "add", key, "/v", "NoRepair", "/t", "REG_DWORD", "/d", "1", "/f")).Run()
	if msgBox("BL installed", "BL is installed. You can find it in the Start Menu.\n\nLaunch it now?", mbYesNo|mbIconInfo) == idYes {
		_ = exec.Command(target).Start()
	}
}

func runUninstall(self string) {
	if msgBox("Uninstall BL", "Remove BL from this PC?\n\nYour saved lives in %APPDATA%\\BL are kept.", mbYesNo|mbIconQuestion) != idYes {
		return
	}
	dir := filepath.Dir(self)
	script := "Remove-Item -Force -ErrorAction SilentlyContinue " + psQuote(filepath.Join(os.Getenv("APPDATA"), "Microsoft", "Windows", "Start Menu", "Programs", "BL.lnk")) + ";" +
		"Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path ([Environment]::GetFolderPath('Desktop')) 'BL.lnk');"
	_ = runPS(script)
	_ = hidden(exec.Command("reg", "delete", `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\BL`, "/f")).Run()
	// the running exe cannot delete itself; let cmd remove the folder after we exit
	if strings.EqualFold(filepath.Base(dir), "BL") {
		_ = hidden(exec.Command("cmd", "/c", "ping -n 3 127.0.0.1 >nul & rmdir /s /q \""+dir+"\"")).Start()
	}
	msgBox("BL", "BL has been uninstalled.", mbOK|mbIconInfo)
}
