//go:build windows && installer

package main

// The per-user installer, compiled only into BL-Setup.exe (go build -tags installer).
// Shortcuts are created through the Windows Shell's IShellLink interface and the
// Apps & Features entry through the registry API — no scripts or helper programs.

import (
	"errors"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

const installerBuild = true

var (
	ole32                = syscall.NewLazyDLL("ole32.dll")
	advapi32             = syscall.NewLazyDLL("advapi32.dll")
	coInitializeEx       = ole32.NewProc("CoInitializeEx")
	coUninitialize       = ole32.NewProc("CoUninitialize")
	coCreateInstance     = ole32.NewProc("CoCreateInstance")
	coTaskMemFree        = ole32.NewProc("CoTaskMemFree")
	shGetKnownFolderPath = shell32.NewProc("SHGetKnownFolderPath")
	regCreateKeyExW      = advapi32.NewProc("RegCreateKeyExW")
	regSetValueExW       = advapi32.NewProc("RegSetValueExW")
	regCloseKey          = advapi32.NewProc("RegCloseKey")
	regDeleteTreeW       = advapi32.NewProc("RegDeleteTreeW")
)

type guid struct {
	d1     uint32
	d2, d3 uint16
	d4     [8]byte
}

var (
	clsidShellLink   = guid{0x00021401, 0, 0, [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	iidShellLinkW    = guid{0x000214F9, 0, 0, [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	iidPersistFile   = guid{0x0000010B, 0, 0, [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	folderDesktop    = guid{0xB4BFCC3A, 0xDB2C, 0x424C, [8]byte{0xB0, 0x29, 0x7F, 0xE9, 0x9A, 0x87, 0xC6, 0x41}}
	folderStartMenuP = guid{0xA77F5D77, 0x2E2B, 0x44C3, [8]byte{0xA6, 0xA2, 0xAB, 0xA6, 0x01, 0x05, 0x4A, 0x51}}
)

const (
	hkeyCurrentUser = 0x80000001
	keyWrite        = 0x20006
	regSZ           = 1
	regDWORD        = 4
	uninstallKey    = `Software\Microsoft\Windows\CurrentVersion\Uninstall\BL`
)

func knownFolder(id *guid) (string, error) {
	var p *uint16
	r, _, _ := shGetKnownFolderPath.Call(uintptr(unsafe.Pointer(id)), 0, 0, uintptr(unsafe.Pointer(&p)))
	if r != 0 || p == nil {
		return "", errors.New("folder not found")
	}
	defer coTaskMemFree.Call(uintptr(unsafe.Pointer(p)))
	n := 0
	for *(*uint16)(unsafe.Add(unsafe.Pointer(p), n*2)) != 0 {
		n++
	}
	return syscall.UTF16ToString(unsafe.Slice(p, n)), nil
}

// comCall invokes method i of a COM object's vtable.
func comCall(obj unsafe.Pointer, i int, args ...uintptr) uintptr {
	vt := *(**[32]uintptr)(obj)
	r, _, _ := syscall.SyscallN(vt[i], append([]uintptr{uintptr(obj)}, args...)...)
	return r
}

func createShortcut(lnk, target, dir string) error {
	var link unsafe.Pointer
	if r, _, _ := coCreateInstance.Call(uintptr(unsafe.Pointer(&clsidShellLink)), 0, 1 /* CLSCTX_INPROC_SERVER */, uintptr(unsafe.Pointer(&iidShellLinkW)), uintptr(unsafe.Pointer(&link))); r != 0 || link == nil {
		return errors.New("shell link unavailable")
	}
	defer comCall(link, 2)                                                      // Release
	comCall(link, 20, uintptr(unsafe.Pointer(utf16(target))))                   // SetPath
	comCall(link, 9, uintptr(unsafe.Pointer(utf16(dir))))                       // SetWorkingDirectory
	comCall(link, 7, uintptr(unsafe.Pointer(utf16("BL - The Life Simulator")))) // SetDescription
	comCall(link, 17, uintptr(unsafe.Pointer(utf16(target))), 0)                // SetIconLocation
	var pf unsafe.Pointer
	if r := comCall(link, 0, uintptr(unsafe.Pointer(&iidPersistFile)), uintptr(unsafe.Pointer(&pf))); r != 0 || pf == nil {
		return errors.New("cannot save shortcut")
	}
	defer comCall(pf, 2)
	if r := comCall(pf, 6, uintptr(unsafe.Pointer(utf16(lnk))), 1); r != 0 { // IPersistFile::Save
		return errors.New("cannot save shortcut")
	}
	return nil
}

func regWrite(values map[string]string, dwords map[string]uint32) error {
	var key syscall.Handle
	if r, _, _ := regCreateKeyExW.Call(hkeyCurrentUser, uintptr(unsafe.Pointer(utf16(uninstallKey))), 0, 0, 0, keyWrite, 0, uintptr(unsafe.Pointer(&key)), 0); r != 0 {
		return errors.New("registry unavailable")
	}
	defer regCloseKey.Call(uintptr(key))
	for k, v := range values {
		data, _ := syscall.UTF16FromString(v)
		regSetValueExW.Call(uintptr(key), uintptr(unsafe.Pointer(utf16(k))), 0, regSZ, uintptr(unsafe.Pointer(&data[0])), uintptr(len(data)*2))
	}
	for k, v := range dwords {
		d := v
		regSetValueExW.Call(uintptr(key), uintptr(unsafe.Pointer(utf16(k))), 0, regDWORD, uintptr(unsafe.Pointer(&d)), 4)
	}
	return nil
}

func shortcutPaths() []string {
	var out []string
	if p, err := knownFolder(&folderStartMenuP); err == nil {
		out = append(out, filepath.Join(p, "BL.lnk"))
	}
	if p, err := knownFolder(&folderDesktop); err == nil {
		out = append(out, filepath.Join(p, "BL.lnk"))
	}
	return out
}

// runInstaller performs a per-user install (no administrator rights needed).
func runInstaller(self string) {
	if msgBox("Install BL", "Install BL — The Life Simulator for your Windows account?\n\nIt will be installed to your user programs folder with a Start Menu shortcut. No administrator rights are needed.", mbYesNo|mbIconQuestion) != idYes {
		return
	}
	runtime.LockOSThread()
	coInitializeEx.Call(0, 2 /* COINIT_APARTMENTTHREADED */)
	defer coUninitialize.Call()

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
	links := shortcutPaths()
	if len(links) > 0 {
		_ = createShortcut(links[0], target, dir)
	}
	if len(links) > 1 && msgBox("Install BL", "Add a shortcut to your desktop as well?", mbYesNo|mbIconQuestion) == idYes {
		_ = createShortcut(links[1], target, dir)
	}
	_ = regWrite(map[string]string{
		"DisplayName": "BL — The Life Simulator", "DisplayVersion": version, "Publisher": "BL Project",
		"DisplayIcon": target + ",0", "InstallLocation": dir, "UninstallString": "\"" + target + "\" --uninstall",
	}, map[string]uint32{"NoModify": 1, "NoRepair": 1, "EstimatedSize": uint32(len(data) / 1024)})
	if msgBox("BL installed", "BL is installed. You can find it in the Start Menu.\n\nLaunch it now?", mbYesNo|mbIconInfo) == idYes {
		_ = shellOpen(target, dir)
	}
}

func runUninstall(self string) {
	if msgBox("Uninstall BL", "Remove BL from this PC?\n\nYour saved lives in %APPDATA%\\BL are kept.", mbYesNo|mbIconQuestion) != idYes {
		return
	}
	runtime.LockOSThread()
	coInitializeEx.Call(0, 2)
	defer coUninitialize.Call()
	for _, l := range shortcutPaths() {
		_ = os.Remove(l)
	}
	regDeleteTreeW.Call(hkeyCurrentUser, uintptr(unsafe.Pointer(utf16(uninstallKey))))
	dir := filepath.Dir(self)
	note := ""
	if strings.EqualFold(filepath.Base(dir), "BL") {
		// A running program cannot delete itself, but Windows lets it be moved aside;
		// the temp folder is cleaned up by Windows over time.
		aside := filepath.Join(os.TempDir(), "BL-removed-"+strconv.FormatInt(time.Now().Unix(), 10)+".exe")
		if err := os.Rename(self, aside); err == nil {
			_ = os.Remove(dir)
		} else {
			note = "\n\nYou can delete the folder " + dir + " yourself."
		}
	}
	msgBox("BL", "BL has been uninstalled."+note, mbOK|mbIconInfo)
}
