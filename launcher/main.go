// BL launcher: a small native Windows program that embeds the whole game,
// serves it on a private localhost port, stores saves in %APPDATA%\BL with
// atomic writes and rolling backups, and opens the game in its own app window
// (Microsoft Edge "app mode", which ships with Windows 10 and 11).
package main

import (
	"crypto/rand"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"mime"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"
)

//go:embed app
var appFiles embed.FS

var version = "dev"

func init() {
	// fonts bundled with the game; Windows does not always register these types
	_ = mime.AddExtensionType(".woff", "font/woff")
	_ = mime.AddExtensionType(".woff2", "font/woff2")
}

var (
	token      string
	dataDir    string
	lastBeat   time.Time
	beatMu     sync.Mutex
	slotRe     = regexp.MustCompile(`^[A-Za-z0-9_-]{1,64}$`)
	writeLock  sync.Mutex
	listenAddr string
)

func main() {
	noBrowser := flag.Bool("no-browser", false, "do not open a window (testing)")
	port := flag.Int("port", 0, "port to listen on (0 = random)")
	dataFlag := flag.String("data", "", "override data directory")
	portable := flag.Bool("portable", false, "store saves next to the executable")
	uninstall := flag.Bool("uninstall", false, "remove BL from this PC")
	install := flag.Bool("install", false, "install BL for the current user")
	flag.Parse()

	exe, _ := os.Executable()
	exeName := strings.ToLower(filepath.Base(exe))
	if installerBuild && *uninstall {
		runUninstall(exe)
		return
	}
	if installerBuild && (*install || strings.Contains(exeName, "setup")) {
		runInstaller(exe)
		return
	}

	dataDir = resolveDataDir(*dataFlag, *portable || strings.Contains(exeName, "portable"), exe)
	if err := os.MkdirAll(filepath.Join(dataDir, "saves"), 0o755); err != nil {
		fatal("Could not create the save folder:\n" + dataDir + "\n\n" + err.Error())
	}
	logFile, err := os.OpenFile(filepath.Join(dataDir, "launcher.log"), os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o644)
	if err == nil {
		log.SetOutput(io.MultiWriter(logFile, os.Stderr))
	}
	log.Printf("BL %s starting; data dir %s", version, dataDir)

	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		fatal("No secure random source: " + err.Error())
	}
	token = hex.EncodeToString(b)

	ln, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", *port))
	if err != nil {
		fatal("Could not start the local game server: " + err.Error())
	}
	listenAddr = ln.Addr().String()
	url := fmt.Sprintf("http://%s/index.html?token=%s", listenAddr, token)

	sub, _ := fs.Sub(appFiles, "app")
	mux := http.NewServeMux()
	mux.Handle("/", securityHeaders(http.FileServer(http.FS(sub))))
	mux.HandleFunc("/api/", apiHandler)
	srv := &http.Server{Handler: hostGuard(mux), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		if err := srv.Serve(ln); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Printf("server error: %v", err)
		}
	}()
	log.Printf("serving on %s", listenAddr)

	if *noBrowser {
		fmt.Println("BL_URL=" + url)
		select {}
	}
	if err := openWindow(url, filepath.Join(localDir(), "BL", "window")); err != nil {
		log.Printf("could not open a window: %v", err)
		fatal("BL could not open a window. Please make sure Microsoft Edge or Google Chrome is installed.\n\n" + err.Error())
	}
	beatMu.Lock()
	lastBeat = time.Now().Add(80 * time.Second) // grace period for the window to load
	beatMu.Unlock()
	for {
		time.Sleep(3 * time.Second)
		beatMu.Lock()
		idle := time.Since(lastBeat)
		beatMu.Unlock()
		if idle > 20*time.Second {
			log.Printf("window closed; exiting")
			return
		}
	}
}

func resolveDataDir(override string, portable bool, exe string) string {
	if override != "" {
		return override
	}
	if portable {
		return filepath.Join(filepath.Dir(exe), "BL-data")
	}
	if d := os.Getenv("APPDATA"); d != "" {
		return filepath.Join(d, "BL")
	}
	if d, err := os.UserConfigDir(); err == nil {
		return filepath.Join(d, "BL")
	}
	return filepath.Join(filepath.Dir(exe), "BL-data")
}

func localDir() string {
	if d := os.Getenv("LOCALAPPDATA"); d != "" {
		return d
	}
	if d, err := os.UserCacheDir(); err == nil {
		return d
	}
	return os.TempDir()
}

// ---------------------------------------------------------------- security
func hostGuard(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != listenAddr { // blocks DNS-rebinding attacks
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func securityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Cache-Control", "no-cache")
		next.ServeHTTP(w, r)
	})
}

// ---------------------------------------------------------------- API
func apiHandler(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("X-BL-Token") != token {
		http.Error(w, "unauthorised", http.StatusUnauthorized)
		return
	}
	path := strings.TrimPrefix(r.URL.Path, "/api/")
	switch {
	case path == "heartbeat":
		beatMu.Lock()
		if time.Now().After(lastBeat) {
			lastBeat = time.Now()
		} else if lastBeat.Sub(time.Now()) < 70*time.Second {
			lastBeat = time.Now()
		}
		beatMu.Unlock()
		w.WriteHeader(http.StatusNoContent)
	case path == "info":
		writeJSON(w, map[string]string{"version": version, "dataDir": dataDir})
	case path == "settings":
		file := filepath.Join(dataDir, "settings.json")
		if r.Method == http.MethodPut {
			body, err := readBody(r, 1<<20)
			if err != nil || !json.Valid(body) {
				http.Error(w, "invalid settings", http.StatusBadRequest)
				return
			}
			if err := atomicWrite(file, body); err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
		data, err := os.ReadFile(file)
		if err != nil || !json.Valid(data) {
			writeJSON(w, map[string]any{})
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write(data)
	case path == "saves":
		writeJSON(w, listSaves())
	case path == "mods":
		writeJSON(w, listMods())
	case strings.HasPrefix(path, "mods/"):
		name := strings.TrimPrefix(path, "mods/")
		if !slotRe.MatchString(name) {
			http.Error(w, "bad mod name", http.StatusBadRequest)
			return
		}
		file := filepath.Join(dataDir, "mods", name+".json")
		switch r.Method {
		case http.MethodPut:
			body, err := readBody(r, 2<<20)
			if err != nil || !json.Valid(body) {
				http.Error(w, "mods must be valid JSON (max 2 MB)", http.StatusBadRequest)
				return
			}
			if err := atomicWrite(file, body); err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
			w.WriteHeader(http.StatusNoContent)
		case http.MethodDelete:
			_ = os.Remove(file)
			w.WriteHeader(http.StatusNoContent)
		default:
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		}
	case strings.HasPrefix(path, "timeline/"):
		// Time Machine snapshots: one file per save slot, no rolling backups (they can be large)
		slot := strings.TrimPrefix(path, "timeline/")
		if !slotRe.MatchString(slot) {
			http.Error(w, "bad slot", http.StatusBadRequest)
			return
		}
		dir := filepath.Join(dataDir, "timelines")
		file := filepath.Join(dir, slot+".json")
		switch r.Method {
		case http.MethodGet:
			data, err := os.ReadFile(file)
			if err != nil || !json.Valid(data) {
				http.Error(w, "not found", http.StatusNotFound)
				return
			}
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write(data)
		case http.MethodPut:
			body, err := readBody(r, 400<<20)
			if err != nil || !json.Valid(body) {
				http.Error(w, "invalid timeline", http.StatusBadRequest)
				return
			}
			_ = os.MkdirAll(dir, 0o755)
			if err := atomicWrite(file, body); err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
			w.WriteHeader(http.StatusNoContent)
		case http.MethodDelete:
			_ = os.Remove(file)
			w.WriteHeader(http.StatusNoContent)
		default:
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		}
	case strings.HasPrefix(path, "saves/"):
		slot := strings.TrimPrefix(path, "saves/")
		if !slotRe.MatchString(slot) {
			http.Error(w, "bad slot", http.StatusBadRequest)
			return
		}
		switch r.Method {
		case http.MethodGet:
			loadSave(w, slot)
		case http.MethodPut:
			putSave(w, r, slot)
		case http.MethodDelete:
			deleteSave(w, slot)
		default:
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		}
	default:
		http.NotFound(w, r)
	}
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(v)
}

func readBody(r *http.Request, max int64) ([]byte, error) {
	return io.ReadAll(io.LimitReader(r.Body, max))
}

func savePath(slot string) string  { return filepath.Join(dataDir, "saves", slot+".json") }
func metaPath(slot string) string  { return filepath.Join(dataDir, "saves", slot+".meta.json") }
func backupDir(slot string) string { return filepath.Join(dataDir, "backups", slot) }

// atomicWrite writes to a temp file, flushes it to disk, then renames over the target.
func atomicWrite(target string, data []byte) error {
	writeLock.Lock()
	defer writeLock.Unlock()
	dir := filepath.Dir(target)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, ".tmp-*")
	if err != nil {
		return err
	}
	name := tmp.Name()
	if _, err := tmp.Write(data); err != nil {
		tmp.Close()
		os.Remove(name)
		return err
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		os.Remove(name)
		return err
	}
	if err := tmp.Close(); err != nil {
		os.Remove(name)
		return err
	}
	return os.Rename(name, target)
}

type saveFile struct {
	Meta  json.RawMessage `json:"meta"`
	State json.RawMessage `json:"state"`
}

func putSave(w http.ResponseWriter, r *http.Request, slot string) {
	body, err := readBody(r, 200<<20)
	if err != nil {
		http.Error(w, "read error", http.StatusBadRequest)
		return
	}
	var sf saveFile
	if err := json.Unmarshal(body, &sf); err != nil || len(sf.Meta) == 0 || len(sf.State) == 0 {
		http.Error(w, "invalid save data", http.StatusBadRequest)
		return
	}
	// keep the previous good save as a rolling backup before replacing it
	if prev, err := os.ReadFile(savePath(slot)); err == nil && json.Valid(prev) {
		bdir := backupDir(slot)
		_ = os.MkdirAll(bdir, 0o755)
		stamp := time.Now().Format("20060102-150405.000")
		if err := os.WriteFile(filepath.Join(bdir, stamp+".json"), prev, 0o644); err == nil {
			pruneBackups(bdir, 6)
		}
	}
	if err := atomicWrite(savePath(slot), body); err != nil {
		http.Error(w, "write failed: "+err.Error(), http.StatusInternalServerError)
		return
	}
	if err := atomicWrite(metaPath(slot), sf.Meta); err != nil {
		http.Error(w, "meta write failed: "+err.Error(), http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func pruneBackups(dir string, keep int) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return
	}
	var names []string
	for _, e := range entries {
		if strings.HasSuffix(e.Name(), ".json") && !strings.HasPrefix(e.Name(), "deleted-") {
			names = append(names, e.Name())
		}
	}
	sort.Strings(names)
	for len(names) > keep {
		_ = os.Remove(filepath.Join(dir, names[0]))
		names = names[1:]
	}
}

func loadSave(w http.ResponseWriter, slot string) {
	data, err := os.ReadFile(savePath(slot))
	if err == nil && json.Valid(data) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write(data)
		return
	}
	// recovery: newest valid backup
	entries, _ := os.ReadDir(backupDir(slot))
	var names []string
	for _, e := range entries {
		names = append(names, e.Name())
	}
	sort.Sort(sort.Reverse(sort.StringSlice(names)))
	for _, n := range names {
		b, err := os.ReadFile(filepath.Join(backupDir(slot), n))
		if err == nil && json.Valid(b) {
			log.Printf("recovered %s from backup %s", slot, n)
			w.Header().Set("Content-Type", "application/json")
			w.Header().Set("X-BL-Recovered", n)
			_, _ = w.Write(b)
			return
		}
	}
	if errors.Is(err, os.ErrNotExist) {
		http.NotFound(w, nil)
		return
	}
	http.Error(w, "save is corrupted and no backup could be found", http.StatusInternalServerError)
}

func deleteSave(w http.ResponseWriter, slot string) {
	// never destroy a save outright: move it into the backup folder
	if data, err := os.ReadFile(savePath(slot)); err == nil {
		_ = os.MkdirAll(backupDir(slot), 0o755)
		_ = os.WriteFile(filepath.Join(backupDir(slot), "deleted-"+time.Now().Format("20060102-150405")+".json"), data, 0o644)
	}
	_ = os.Remove(savePath(slot))
	_ = os.Remove(metaPath(slot))
	w.WriteHeader(http.StatusNoContent)
}

type modEntry struct {
	File string          `json:"file"`
	JSON json.RawMessage `json:"json,omitempty"`
	Err  string          `json:"error,omitempty"`
}

// listMods returns every *.json file in the mods folder. Mods are data only;
// the game validates them and never executes anything from them.
func listMods() []modEntry {
	dir := filepath.Join(dataDir, "mods")
	_ = os.MkdirAll(dir, 0o755)
	readme := filepath.Join(dir, "README.txt")
	if _, err := os.Stat(readme); err != nil {
		_ = os.WriteFile(readme, []byte("Put BL mod files (*.json) in this folder, then restart BL.\r\nMods are data only and are validated before use. See docs/MODDING.md.\r\nEnable, disable or remove mods in Settings > Mods.\r\n"), 0o644)
	}
	out := []modEntry{}
	entries, _ := os.ReadDir(dir)
	for _, e := range entries {
		if e.IsDir() || !strings.HasSuffix(strings.ToLower(e.Name()), ".json") {
			continue
		}
		b, err := os.ReadFile(filepath.Join(dir, e.Name()))
		if err != nil || len(b) > 2<<20 || !json.Valid(b) {
			out = append(out, modEntry{File: e.Name(), Err: "not valid JSON or larger than 2 MB"})
			continue
		}
		out = append(out, modEntry{File: e.Name(), JSON: b})
	}
	return out
}

func listSaves() []json.RawMessage {
	out := []json.RawMessage{}
	entries, err := os.ReadDir(filepath.Join(dataDir, "saves"))
	if err != nil {
		return out
	}
	type item struct {
		raw json.RawMessage
		at  float64
	}
	var items []item
	for _, e := range entries {
		if !strings.HasSuffix(e.Name(), ".meta.json") {
			continue
		}
		b, err := os.ReadFile(filepath.Join(dataDir, "saves", e.Name()))
		if err != nil || !json.Valid(b) {
			continue
		}
		var m struct {
			SavedAt float64 `json:"savedAt"`
		}
		_ = json.Unmarshal(b, &m)
		items = append(items, item{b, m.SavedAt})
	}
	sort.Slice(items, func(i, j int) bool { return items[i].at > items[j].at })
	for _, it := range items {
		out = append(out, it.raw)
	}
	return out
}
