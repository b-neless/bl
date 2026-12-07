package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func setup(t *testing.T) http.Handler {
	t.Helper()
	dataDir = t.TempDir()
	_ = os.MkdirAll(filepath.Join(dataDir, "saves"), 0o755)
	token = "secret"
	listenAddr = "127.0.0.1:1234"
	mux := http.NewServeMux()
	mux.HandleFunc("/api/", apiHandler)
	return hostGuard(mux)
}

func do(h http.Handler, method, path, body string, tok string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, "http://127.0.0.1:1234"+path, strings.NewReader(body))
	req.Host = "127.0.0.1:1234"
	if tok != "" {
		req.Header.Set("X-BL-Token", tok)
	}
	rr := httptest.NewRecorder()
	h.ServeHTTP(rr, req)
	return rr
}

const save1 = `{"meta":{"slot":"a","savedAt":1},"state":{"year":2030}}`
const save2 = `{"meta":{"slot":"a","savedAt":2},"state":{"year":2031}}`

func TestAuthAndHostGuard(t *testing.T) {
	h := setup(t)
	if rr := do(h, "GET", "/api/saves", "", ""); rr.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 without token, got %d", rr.Code)
	}
	req := httptest.NewRequest("GET", "http://evil.example/api/saves", nil)
	req.Header.Set("X-BL-Token", "secret")
	rr := httptest.NewRecorder()
	h.ServeHTTP(rr, req)
	if rr.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for foreign host, got %d", rr.Code)
	}
}

func TestSaveLoadBackupRecovery(t *testing.T) {
	h := setup(t)
	if rr := do(h, "PUT", "/api/saves/a", save1, "secret"); rr.Code != 204 {
		t.Fatalf("save1: %d %s", rr.Code, rr.Body.String())
	}
	if rr := do(h, "PUT", "/api/saves/a", save2, "secret"); rr.Code != 204 {
		t.Fatalf("save2: %d", rr.Code)
	}
	rr := do(h, "GET", "/api/saves/a", "", "secret")
	if !strings.Contains(rr.Body.String(), "2031") {
		t.Fatalf("expected latest save, got %s", rr.Body.String())
	}
	backups, _ := os.ReadDir(backupDir("a"))
	if len(backups) != 1 {
		t.Fatalf("expected 1 rolling backup, got %d", len(backups))
	}
	// simulate a save interrupted mid-write / corrupted on disk
	if err := os.WriteFile(savePath("a"), []byte(`{"meta":{"slot":"a"`), 0o644); err != nil {
		t.Fatal(err)
	}
	rr = do(h, "GET", "/api/saves/a", "", "secret")
	if rr.Code != 200 || !strings.Contains(rr.Body.String(), "2030") || rr.Header().Get("X-BL-Recovered") == "" {
		t.Fatalf("expected recovery from backup, got %d %s", rr.Code, rr.Body.String())
	}
	// invalid payloads are rejected and never replace a good save
	if rr := do(h, "PUT", "/api/saves/a", `not json`, "secret"); rr.Code != 400 {
		t.Fatalf("expected 400 for invalid JSON, got %d", rr.Code)
	}
	if rr := do(h, "PUT", "/api/saves/..%2fetc", save1, "secret"); rr.Code == 204 {
		t.Fatalf("path traversal slot accepted")
	}
}

func TestListAndDelete(t *testing.T) {
	h := setup(t)
	do(h, "PUT", "/api/saves/a", save1, "secret")
	do(h, "PUT", "/api/saves/b", strings.Replace(save2, `"slot":"a"`, `"slot":"b"`, 1), "secret")
	rr := do(h, "GET", "/api/saves", "", "secret")
	body := rr.Body.String()
	if strings.Index(body, `"b"`) > strings.Index(body, `"a"`) {
		t.Fatalf("list should be newest first: %s", body)
	}
	do(h, "DELETE", "/api/saves/a", "", "secret")
	if rr := do(h, "GET", "/api/saves/a", "", "secret"); rr.Code != 404 && !strings.Contains(rr.Body.String(), "2030") {
		t.Fatalf("unexpected after delete: %d", rr.Code)
	}
	entries, _ := os.ReadDir(backupDir("a"))
	found := false
	for _, e := range entries {
		if strings.HasPrefix(e.Name(), "deleted-") {
			found = true
		}
	}
	if !found {
		t.Fatalf("deleted save should be kept as a backup")
	}
}

func TestAtomicWriteLeavesNoTempFiles(t *testing.T) {
	setup(t)
	target := filepath.Join(dataDir, "x.json")
	for i := 0; i < 20; i++ {
		if err := atomicWrite(target, []byte(`{"i":1}`)); err != nil {
			t.Fatal(err)
		}
	}
	entries, _ := os.ReadDir(dataDir)
	for _, e := range entries {
		if strings.HasPrefix(e.Name(), ".tmp-") {
			t.Fatalf("temp file left behind: %s", e.Name())
		}
	}
}

func TestPruneBackups(t *testing.T) {
	setup(t)
	for i := 0; i < 12; i++ {
		do(setup0(), "PUT", "/api/saves/z", save1, "secret")
	}
	entries, _ := os.ReadDir(backupDir("z"))
	if len(entries) > 6 {
		t.Fatalf("expected at most 6 backups, got %d", len(entries))
	}
}

func setup0() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/", apiHandler)
	return hostGuard(mux)
}

func TestTimelineRoundTrip(t *testing.T) {
	h := setup0()
	if rr := do(h, "PUT", "/api/timeline/a", `{"snaps":[{"id":"t1"}],"seq":1}`, "secret"); rr.Code != 204 {
		t.Fatalf("put timeline: %d", rr.Code)
	}
	rr := do(h, "GET", "/api/timeline/a", "", "secret")
	if rr.Code != 200 || !strings.Contains(rr.Body.String(), "t1") {
		t.Fatalf("get timeline: %d %s", rr.Code, rr.Body.String())
	}
	if rr := do(h, "PUT", "/api/timeline/..%2fx", `{}`, "secret"); rr.Code == 204 {
		t.Fatal("path traversal accepted")
	}
	do(h, "DELETE", "/api/timeline/a", "", "secret")
	if rr := do(h, "GET", "/api/timeline/a", "", "secret"); rr.Code != 404 {
		t.Fatalf("deleted timeline still there: %d", rr.Code)
	}
}
