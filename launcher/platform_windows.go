//go:build windows

package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"
)

// Everything here uses ordinary documented Win32 calls. The game never runs
// shell scripts, hidden console windows or helper programs.

var (
	user32        = syscall.NewLazyDLL("user32.dll")
	shell32       = syscall.NewLazyDLL("shell32.dll")
	messageBoxW   = user32.NewProc("MessageBoxW")
	shellExecuteW = shell32.NewProc("ShellExecuteW")
)

const (
	mbOK           = 0x00000000
	mbYesNo        = 0x00000004
	mbIconInfo     = 0x00000040
	mbIconError    = 0x00000010
	mbIconQuestion = 0x00000020
	idYes          = 6
	swShowNormal   = 1
)

func utf16(s string) *uint16 {
	p, _ := syscall.UTF16PtrFromString(s)
	return p
}

func msgBox(title, text string, flags uintptr) int {
	r, _, _ := messageBoxW.Call(0, uintptr(unsafe.Pointer(utf16(text))), uintptr(unsafe.Pointer(utf16(title))), flags)
	return int(r)
}

func fatal(text string) {
	msgBox("BL", text, mbOK|mbIconError)
	os.Exit(1)
}

// shellOpen asks Windows to open a file or address with its default handler.
func shellOpen(target, dir string) error {
	var d uintptr
	if dir != "" {
		d = uintptr(unsafe.Pointer(utf16(dir)))
	}
	r, _, _ := shellExecuteW.Call(0, uintptr(unsafe.Pointer(utf16("open"))), uintptr(unsafe.Pointer(utf16(target))), 0, d, swShowNormal)
	if r <= 32 {
		return errors.New("Windows could not open " + target)
	}
	return nil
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
	if err := shellOpen(url, ""); err != nil {
		return errors.New("no supported browser found")
	}
	return nil
}
