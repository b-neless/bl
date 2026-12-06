//go:build !windows

package main

import (
	"fmt"
	"os"
	"os/exec"
)

// Non-Windows builds exist for development and automated testing.

func fatal(text string) {
	fmt.Fprintln(os.Stderr, "BL:", text)
	os.Exit(1)
}

func openWindow(url, _ string) error {
	for _, b := range []string{"xdg-open", "open"} {
		if p, err := exec.LookPath(b); err == nil {
			return exec.Command(p, url).Start()
		}
	}
	fmt.Println("Open this address in a browser:", url)
	return nil
}

func runInstaller(string) { fmt.Println("The installer is only available on Windows.") }
func runUninstall(string) { fmt.Println("The uninstaller is only available on Windows.") }
