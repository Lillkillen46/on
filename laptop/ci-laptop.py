#!/usr/bin/env python3
"""Claude Island på laptopen (Linux): skicka filer, länkar och text till och från Windows-datorn.

Samma koppling som telefonappen: X25519 + HKDF-SHA256 + AES-256-GCM, allt krypterat hela vägen.
Pratar direkt med ön på hemnätverket (port 47830). Text kan också gå via ntfy.sh om du slagit på
"internet" för telefonen i ön (ntfy ser bara krypterade data). Filer går bara på samma nätverk.

  ci-laptop pair CI1.xxxx     koppla ihop (koden visas i ön: Inställningar → Laptop)
                              [--name Namn] [--host datorns-ip] om datorn inte hittas själv
  ci-laptop run               kör i bakgrunden (görs av systemd-tjänsten)
  ci-laptop send FIL...       skicka filer till datorn
  ci-laptop text "hej"        skicka text eller en länk
  ci-laptop clip              skicka det du har kopierat
  ci-laptop status            visa kopplingen
  ci-laptop unpair            ta bort kopplingen
"""
import base64, hashlib, json, os, random, shutil, socket, subprocess, sys, threading, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

try:
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    from cryptography.hazmat.primitives import hashes, serialization
except ImportError:
    sys.exit("Saknar python-cryptography. Installera med: sudo pacman -S python-cryptography")

VERSION = 1
SALT = b"claude-island-phone-v1"
DISC_PORT = 47831
NTFY = os.environ.get("CI_NTFY", "https://ntfy.sh")
CFG_DIR = Path(os.environ.get("XDG_CONFIG_HOME", Path.home() / ".config")) / "claude-island-laptop"
STATE = CFG_DIR / "state.json"
APP = "Claude Island"
_lock = threading.Lock()
_save_lock = threading.Lock()
_last_seq = 0


# ---------------- lagring ----------------
def load():
    try:
        return json.loads(STATE.read_text())
    except Exception:
        return {}


def save(st):
  with _save_lock:
    CFG_DIR.mkdir(parents=True, exist_ok=True)
    os.chmod(CFG_DIR, 0o700)
    tmp = STATE.with_suffix(".tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(st, f, indent=1)
    os.replace(tmp, STATE)


def b64(b):
    return base64.b64encode(b).decode()


def unb64(s):
    return base64.b64decode(s)


# ---------------- krypto (samma som phone.cjs i ön) ----------------
class Link:
    def __init__(self, st):
        self.st = st
        self.priv = X25519PrivateKey.from_private_bytes(unb64(st["priv"]))
        self.pub = self.priv.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
        self.id = hashlib.sha256(self.pub).hexdigest()[:16]
        pc = X25519PublicKey.from_public_bytes(unb64(st["pc"]["k"]))
        shared = self.priv.exchange(pc)
        self.key = HKDF(algorithm=hashes.SHA256(), length=32, salt=SALT, info=b"aes-gcm").derive(shared)
        self.aes = AESGCM(self.key)
        h = hashlib.sha256(self.key + b"ntfy-topic").hexdigest()[:28]
        self.up, self.down = "ciu" + h, "cid" + h

    def seal(self, aad, obj):
        n = os.urandom(12)
        return {"n": b64(n), "c": b64(self.aes.encrypt(n, json.dumps(obj).encode(), aad.encode()))}

    def open(self, aad, n, c):
        return json.loads(self.aes.decrypt(unb64(n), unb64(c), aad.encode()))


def next_seq():
    global _last_seq
    with _lock:
        s = max(int(time.time() * 1000), _last_seq + 1)
        _last_seq = s
        return s


# ---------------- nätverk ----------------
def http_post(url, body, timeout=10, raw=False, ctype="application/json"):
    data = body if isinstance(body, (bytes, bytearray)) else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method="POST", headers={"content-type": ctype})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        b = r.read()
        return b if raw else (json.loads(b) if b else {})


def discover(fp, timeout=2.5):
    """Ropar på nätverket efter ön (om datorns adress har ändrats)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    s.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
    s.settimeout(0.5)
    msg = ("CI-PHONE?" + fp).encode()
    targets = {"255.255.255.255"}
    try:
        out = subprocess.run(["ip", "-4", "-o", "addr"], capture_output=True, text=True, timeout=3).stdout
        for line in out.splitlines():
            parts = line.split()
            if "brd" in parts:
                targets.add(parts[parts.index("brd") + 1])
    except Exception:
        pass
    end = time.time() + timeout
    for t in targets:
        try:
            s.sendto(msg, (t, DISC_PORT))
        except OSError:
            pass
    while time.time() < end:
        try:
            d, a = s.recvfrom(64)
            if d.startswith(b"CI-PHONE!"):
                return a[0], int(d[9:].decode() or 47830)
        except socket.timeout:
            continue
        except OSError:
            break
    return None


class Client:
    def __init__(self):
        self.st = load()
        if not self.st.get("pc"):
            sys.exit("Inte kopplad än. Kör: ci-laptop pair <kod från ön>")
        self.link = Link(self.st)
        self.seen = list(self.st.get("seen", []))

    @property
    def base(self):
        pc = self.st["pc"]
        return f"http://{pc['host']}:{pc['port']}"

    def find_pc(self):
        pc = self.st["pc"]
        hosts = [pc.get("host")] + [h for h in pc.get("hosts", []) if h != pc.get("host")]
        for h in hosts:
            if not h:
                continue
            try:
                socket.create_connection((h, pc["port"]), timeout=1.5).close()
                if pc.get("host") != h:
                    pc["host"] = h
                    save(self.st)
                return True
            except OSError:
                pass
        r = discover(pc["f"])
        if r:
            pc["host"], pc["port"] = r
            hs = pc.setdefault("hosts", [])
            if r[0] not in hs:
                hs.insert(0, r[0])
                del hs[6:]
            save(self.st)
            return True
        return False

    def msg(self, path, obj, timeout=10, raw=False):
        obj = {**obj, "seq": next_seq()}
        body = {"id": self.link.id, **self.link.seal(self.link.id, obj)}
        return http_post(self.base + path, body, timeout=timeout, raw=raw)

    def call(self, path, obj, **kw):
        try:
            return self.msg(path, obj, **kw)
        except (urllib.error.URLError, OSError) as e:
            if isinstance(e, urllib.error.HTTPError):
                raise
            if not self.find_pc():
                raise ConnectionError("hittar inte datorn på nätverket")
            return self.msg(path, obj, **kw)

    # ---- skicka ----
    def send_text(self, text):
        text = text[:20000]
        try:
            self.call("/n", {"t": "text", "text": text})
            return "nätverket"
        except Exception as e:
            if not self.st.get("relay"):
                raise ConnectionError(f"{e}. (Slå på Internet för telefonen i ön för att kunna skicka hemifrån.)")
            body = json.dumps({"id": self.link.id, **self.link.seal(self.link.id, {"t": "text", "text": text, "seq": next_seq()})})
            if len(body) > 3800:
                raise ConnectionError("texten är för lång för att skickas via internet")
            http_post(f"{NTFY}/{self.link.up}", body.encode(), timeout=15, ctype="text/plain")
            return "internet"

    def send_file(self, path):
        p = Path(path)
        data = p.read_bytes()
        if len(data) > 200 * 1024 * 1024:
            raise ValueError("filen är större än 200 MB")
        uid = os.urandom(8).hex()
        self.call("/n", {"t": "upstart", "uid": uid, "name": p.name[:120], "size": len(data)})
        n = os.urandom(12)
        enc = n + self.link.aes.encrypt(n, data, f"{self.link.id}|up|{uid}".encode())
        http_post(f"{self.base}/up/{self.link.id}/{uid}", enc, timeout=600, ctype="application/octet-stream")

    def ack(self, what, ok, error=""):
        try:
            self.call("/n", {"t": "ack", "what": what, "ok": ok, "error": error[:200]})
        except Exception:
            pass

    # ---- ta emot ----
    def handle(self, it):
        ps = it.get("pseq")
        if ps is not None:
            if ps in self.seen:
                return
            self.seen.append(ps)
            del self.seen[:-300]
            self.st["seen"] = self.seen[-100:]
        t = it.get("t")
        if t == "cfg":
            if "relay" in it and bool(it["relay"]) != bool(self.st.get("relay")):
                self.st["relay"] = bool(it["relay"])
                save(self.st)
        elif t == "text":
            text = str(it.get("text", ""))
            copied = clip_set(text)
            url = text.strip() if text.strip().startswith(("http://", "https://")) and " " not in text.strip() else None
            short = text if len(text) < 160 else text[:159] + "…"
            if url:
                notify("Länk från datorn", short + ("\n(kopierad)" if copied else ""), [("open", "Öppna")], lambda a: a == "open" and opener(url))
            else:
                notify("Text från datorn", short + ("\n(kopierad)" if copied else ""))
            self.ack("text", True)
        elif t == "file":
            threading.Thread(target=self.fetch, args=(it,), daemon=True).start()

    def fetch(self, it):
        fid, name = str(it.get("fid", "")), safe_name(it.get("name", "fil"))
        try:
            raw = self.call("/fetch", {"t": "fetch", "fid": fid}, timeout=600, raw=True)
            data = self.link.aes.decrypt(raw[:12], raw[12:], f"{self.link.id}|f|{fid}".encode())
            folder = save_dir()
            folder.mkdir(parents=True, exist_ok=True)
            dest, i = folder / name, 1
            while dest.exists():
                dest = folder / f"{Path(name).stem} ({i}){Path(name).suffix}"
                i += 1
            dest.write_bytes(data)
            notify("Fil från datorn", dest.name, [("open", "Öppna"), ("dir", "Visa i mappen")],
                   lambda a: opener(str(dest)) if a == "open" else a == "dir" and opener(str(folder)))
            self.ack("file", True)
        except Exception as e:
            notify("Filen kom inte fram", f"{name}: {e}")
            self.ack("file", False, str(e))

    def poll_loop(self):
        wait = 2
        lost = False
        while True:
            try:
                r = self.msg("/poll", {"t": "poll"}, timeout=40)
                for x in r.get("items", []):
                    try:
                        self.handle(self.link.open(self.link.id + "|pc", x["n"], x["c"]))
                    except Exception as e:
                        log(f"kunde inte läsa ett meddelande: {e}")
                if r.get("items"):
                    save(self.st)
                if lost:
                    log("ansluten till datorn igen")
                lost, wait = False, 2
            except urllib.error.HTTPError as e:
                if e.code == 401:
                    notify("Kopplingen är borttagen", "Datorn känner inte igen laptopen längre. Koppla igen från ön.")
                    time.sleep(300)
                else:
                    time.sleep(wait)
            except Exception:
                if not lost:
                    log("tappade kontakten med datorn, letar…")
                lost = True
                if not self.find_pc():
                    time.sleep(wait)
                    wait = min(wait * 2, 30)

    def relay_loop(self):
        """Tar emot via ntfy.sh när "internet" är på i ön (för när laptopen inte är hemma)."""
        wait = 2
        while True:
            if not self.st.get("relay"):
                time.sleep(15)
                continue
            since = self.st.get("ntfyLast") or "10m"
            try:
                url = f"{NTFY}/{self.link.down}/json?since={urllib.parse.quote(since)}"
                with urllib.request.urlopen(urllib.request.Request(url, headers={"user-agent": "ClaudeIslandLaptop"}), timeout=90) as r:
                    wait = 2
                    for line in r:
                        ev = json.loads(line)
                        if ev.get("event") != "message":
                            continue
                        self.st["ntfyLast"] = ev.get("id")
                        try:
                            j = json.loads(ev["message"])
                            self.handle(self.link.open(self.link.id + "|pc", j["n"], j["c"]))
                        except Exception:
                            pass
                        save(self.st)
                        if not self.st.get("relay"):
                            break
                save(self.st)
            except Exception:
                time.sleep(wait)
                wait = min(wait * 2, 60)


# ---------------- skrivbordet ----------------
def log(s):
    print(time.strftime("%H:%M:%S"), s, flush=True)


def safe_name(n):
    n = "".join("_" if c in '/\\\0' or ord(c) < 32 else c for c in str(n)).lstrip(".")[:120]
    return n or "fil"


def save_dir():
    d = None
    try:
        d = subprocess.run(["xdg-user-dir", "DOWNLOAD"], capture_output=True, text=True, timeout=3).stdout.strip()
    except Exception:
        pass
    return Path(d or Path.home() / "Downloads") / APP


def env():
    e = dict(os.environ)
    if not e.get("WAYLAND_DISPLAY"):
        rd = e.get("XDG_RUNTIME_DIR") or f"/run/user/{os.getuid()}"
        if os.path.exists(os.path.join(rd, "wayland-0")):
            e["WAYLAND_DISPLAY"] = "wayland-0"
    return e


def clip_set(text):
    e = env()
    for cmd in (["wl-copy"] if e.get("WAYLAND_DISPLAY") else []) + [["xclip", "-selection", "clipboard"], ["xsel", "-ib"]]:
        if isinstance(cmd, str):
            cmd = [cmd]
        if shutil.which(cmd[0]):
            try:
                subprocess.run(cmd, input=text.encode(), env=e, timeout=5, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return True
            except Exception:
                pass
    return False


def clip_get():
    e = env()
    for cmd in ([["wl-paste", "-n"]] if e.get("WAYLAND_DISPLAY") else []) + [["xclip", "-o", "-selection", "clipboard"], ["xsel", "-ob"]]:
        if shutil.which(cmd[0]):
            try:
                r = subprocess.run(cmd, capture_output=True, env=e, timeout=5)
                if r.returncode == 0:
                    return r.stdout.decode(errors="replace")
            except Exception:
                pass
    return ""


def opener(target):
    subprocess.Popen(["xdg-open", target], env=env(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)


def notify(title, body, actions=None, on_action=None):
    if not shutil.which("notify-send"):
        log(f"{title}: {body}")
        return
    cmd = ["notify-send", "-a", APP, "-i", "computer", title, body]
    if not actions:
        subprocess.run(cmd, env=env(), timeout=5, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return

    def run():
        try:
            c = cmd + sum((["-A", f"{k}={v}"] for k, v in actions), [])
            r = subprocess.run(c, env=env(), capture_output=True, text=True, timeout=600)
            a = r.stdout.strip()
            if a and on_action:
                on_action(a)
        except Exception:
            pass
    threading.Thread(target=run, daemon=True).start()


# ---------------- kommandon ----------------
def cmd_pair(code, name=None, host=None):
    code = code.strip()
    if not code.startswith("CI1."):
        sys.exit("Koden ska börja med CI1. Kopiera den från ön: Inställningar → Laptop → Koppla laptop.")
    try:
        p = json.loads(base64.urlsafe_b64decode(code[4:] + "=" * (-len(code[4:]) % 4)))
        assert p.get("ci") == 1 and len(unb64(p["k"])) == 32
    except Exception:
        sys.exit("Koden går inte att läsa. Kopiera hela koden igen.")
    priv = X25519PrivateKey.generate()
    st = {"v": VERSION, "priv": b64(priv.private_bytes(serialization.Encoding.Raw, serialization.PrivateFormat.Raw, serialization.NoEncryption())),
          "pc": {"k": p["k"], "f": p["f"], "hosts": list(p.get("h") or []), "host": (p.get("h") or [None])[0], "port": int(p.get("p") or 47830)},
          "name": (name or socket.gethostname())[:40]}
    if host:
        st["pc"]["host"] = host
        st["pc"]["hosts"].insert(0, host)
    link = Link(st)
    c = Client.__new__(Client)
    c.st, c.link, c.seen = st, link, []
    if not c.find_pc():
        sys.exit("Hittar inte datorn. Är laptopen på samma nätverk som datorn, och är ön igång?")
    body = {"pub": b64(link.pub), **link.seal(link.id, {"t": "pair", "token": p["t"], "name": st["name"], "kind": "laptop", "seq": next_seq()})}
    try:
        r = http_post(c.base + "/pair", body)
        ok = link.open(link.id, r["n"], r["c"])
        assert ok.get("t") == "ok"
    except urllib.error.HTTPError as e:
        try:
            err = json.loads(e.read()).get("error")
        except Exception:
            err = None
        sys.exit("Ön sa nej: " + (err or f"HTTP {e.code}. Koden kanske har gått ut, skapa en ny i ön."))
    except Exception as e:
        sys.exit(f"Kopplingen misslyckades: {e}")
    st["pcName"] = ok.get("name", "")
    save(st)
    print(f"Kopplad till {st['pcName'] or 'datorn'} ✓")


def cmd_run():
    c = Client()
    log(f"Claude Island-laptop igång, kopplad till {c.st.get('pcName') or 'datorn'} ({c.st['pc'].get('host')})")
    threading.Thread(target=c.relay_loop, daemon=True).start()
    c.poll_loop()


def main(argv):
    if len(argv) < 2 or argv[1] in ("-h", "--help", "help"):
        print(__doc__)
        return
    cmd, args = argv[1], argv[2:]
    if cmd == "pair":
        if not args:
            sys.exit("Användning: ci-laptop pair <kod> [--name Namn]")
        opt = lambda k: args[args.index(k) + 1] if k in args and args.index(k) + 1 < len(args) else None
        return cmd_pair(args[0], opt("--name"), opt("--host"))
    if cmd == "run":
        return cmd_run()
    if cmd == "status":
        st = load()
        if not st.get("pc"):
            print("Inte kopplad.")
        else:
            print(f"Kopplad till {st.get('pcName') or 'datorn'} på {st['pc'].get('host')}:{st['pc'].get('port')}, som \"{st.get('name')}\". Internet: {'på' if st.get('relay') else 'av'}.")
        return
    if cmd == "unpair":
        STATE.unlink(missing_ok=True)
        print("Kopplingen är borttagen här. Ta bort laptopen i ön också (Inställningar → Laptop).")
        return
    c = Client()
    gui = "--gui" in args
    args = [a for a in args if a != "--gui"]
    try:
        if cmd == "text":
            via = c.send_text(" ".join(args) if args else sys.stdin.read())
            print(f"Skickat via {via} ✓")
        elif cmd == "clip":
            t = clip_get()
            if not t:
                raise ValueError("urklippet är tomt")
            c.send_text(t)
            (notify if gui else lambda a, b: print(b))("Skickat till datorn", t[:120])
        elif cmd == "send":
            files = [a for a in args if os.path.isfile(a)]
            if not files:
                raise ValueError("inga filer att skicka")
            for f in files:
                c.send_file(f)
                print(f"Skickat {os.path.basename(f)} ✓")
            if gui:
                notify("Skickat till datorn", ", ".join(os.path.basename(f) for f in files)[:200])
        else:
            sys.exit(f"Okänt kommando: {cmd}. Kör ci-laptop --help")
    except Exception as e:
        if gui:
            notify("Kunde inte skicka", str(e))
        sys.exit(f"Gick inte: {e}")


if __name__ == "__main__":
    try:
        main(sys.argv)
    except KeyboardInterrupt:
        pass
