//go:build !(windows && installer)

package main

// Game builds (BL.exe, BL-Portable.exe and the test builds) contain no installer
// code at all; only BL-Setup.exe is built with the installer tag.
const installerBuild = false

func runInstaller(string) {}
func runUninstall(string) {}
