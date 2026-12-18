#!/usr/bin/env python3
"""Raumanzeige-Agent: liest Netzwerk- und Serverdaten und schreibt sie nach Firebase (room/system).

Nur Python-Standardbibliothek. Läuft am besten unter Linux (Server, Raspberry Pi).
Aufruf:  python3 raumanzeige_agent.py            (Dauerbetrieb)
         python3 raumanzeige_agent.py --once     (einmal senden)
         python3 raumanzeige_agent.py --dry-run  (nur ausgeben, nichts senden)
"""
import argparse, json, os, re, shutil, socket, subprocess, sys, time
import urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))


def sh(cmd, timeout=3):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout).stdout
    except Exception:
        return ""


def read(path):
    try:
        with open(path) as f:
            return f.read().strip()
    except Exception:
        return None


# ---------- Netzwerk ----------
VPN_PREFIX = ("tun", "tap", "wg", "ppp", "tailscale", "zt", "ipsec", "nordlynx", "proton", "utun")
SKIP_PREFIX = ("lo", "docker", "veth", "br-", "virbr", "vmnet", "cni", "flannel")


def iface_kind(name):
    if name.startswith(VPN_PREFIX):
        return "VPN"
    if os.path.isdir(f"/sys/class/net/{name}/wireless") or os.path.isdir(f"/sys/class/net/{name}/phy80211"):
        return "WLAN"
    return "LAN"


def iface_ip(name):
    m = re.search(r"inet (\d+\.\d+\.\d+\.\d+)", sh(["ip", "-4", "-o", "addr", "show", "dev", name]))
    return m.group(1) if m else None


def default_iface():
    m = re.search(r"default .*? dev (\S+)", sh(["ip", "route", "show", "default"]))
    return m.group(1) if m else None


def local_ip_fallback():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("10.255.255.255", 1))  # es wird nichts gesendet
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None


def ssid_of(name):
    out = sh(["iwgetid", "-r", name]).strip() or sh(["iwgetid", "-r"]).strip()
    return out or None


def internet_check(hosts=(("1.1.1.1", 443), ("8.8.8.8", 443), ("9.9.9.9", 443))):
    for host, port in hosts:
        t0 = time.time()
        try:
            with socket.create_connection((host, port), timeout=3):
                return True, round((time.time() - t0) * 1000)
        except Exception:
            continue
    return False, None


def public_ip():
    try:
        with urllib.request.urlopen("https://api.ipify.org", timeout=5) as r:
            return r.read().decode().strip()
    except Exception:
        return None


def network(cfg):
    names = []
    try:
        names = sorted(os.listdir("/sys/class/net"))
    except Exception:
        pass
    up = []
    for n in names:
        if n.startswith(SKIP_PREFIX):
            continue
        if read(f"/sys/class/net/{n}/operstate") in ("up", "unknown"):
            up.append(n)
    vpn_if = [n for n in up if iface_kind(n) == "VPN"]
    phys = [n for n in up if iface_kind(n) != "VPN"]
    dflt = default_iface()
    primary = dflt if dflt in phys else (phys[0] if phys else None)
    if dflt and dflt in vpn_if and phys:
        primary = phys[0]  # Standardroute läuft durch den Tunnel, "Verbindung" zeigt die physische Schnittstelle
    ok, ms = internet_check()
    kind = iface_kind(primary) if primary else None
    ip = (iface_ip(primary) if primary else None) or local_ip_fallback()
    net = {
        "internet": ok, "latenz_ms": ms,
        "verbindung": kind, "schnittstelle": primary,
        "ssid": ssid_of(primary) if kind == "WLAN" else None,
        "ip": ip,
        "vpn": {"aktiv": bool(vpn_if), "name": vpn_if[0] if vpn_if else None},
    }
    if cfg.get("send_public_ip"):
        net["oeffentliche_ip"] = public_ip()
    return net


# ---------- Server ----------
def cpu_temp():
    vals = []
    base = "/sys/class/thermal"
    if os.path.isdir(base):
        for z in os.listdir(base):
            if z.startswith("thermal_zone"):
                v = read(f"{base}/{z}/temp")
                if v and v.lstrip("-").isdigit():
                    vals.append(int(v) / 1000.0)
    hw = "/sys/class/hwmon"
    if os.path.isdir(hw):
        for h in os.listdir(hw):
            if (read(f"{hw}/{h}/name") or "") in ("coretemp", "k10temp", "cpu_thermal", "zenpower", "soc_thermal"):
                for f in os.listdir(f"{hw}/{h}"):
                    if re.fullmatch(r"temp\d+_input", f):
                        v = read(f"{hw}/{h}/{f}")
                        if v and v.isdigit():
                            vals.append(int(v) / 1000.0)
    vals = [v for v in vals if 5 < v < 125]
    return round(max(vals), 1) if vals else None


def cpu_load():
    def snap():
        line = (read("/proc/stat") or "").splitlines()[:1]
        if not line:
            return None
        p = [int(x) for x in line[0].split()[1:8]]
        return sum(p), p[3] + p[4]  # gesamt, idle+iowait
    a = snap()
    if not a:
        return None
    time.sleep(0.5)
    b = snap()
    d_total, d_idle = b[0] - a[0], b[1] - a[1]
    return round(100.0 * (d_total - d_idle) / d_total, 1) if d_total > 0 else None


def ram_percent():
    m = {}
    for line in (read("/proc/meminfo") or "").splitlines():
        k, _, v = line.partition(":")
        m[k] = int(v.split()[0]) if v.split() else 0
    if m.get("MemTotal") and "MemAvailable" in m:
        return round(100.0 * (1 - m["MemAvailable"] / m["MemTotal"]), 1)
    return None


def disk_percent():
    try:
        u = shutil.disk_usage("/")
        return round(100.0 * u.used / u.total, 1)
    except Exception:
        return None


def collect(cfg):
    return {
        "host": socket.gethostname(),
        "cpu": {"temp": cpu_temp(), "last": cpu_load()},
        "ram": ram_percent(),
        "disk": disk_percent(),
        "uptime_s": int(float((read("/proc/uptime") or "0").split()[0])),
        "netzwerk": network(cfg),
    }


# ---------- Firebase (REST) ----------
class Firebase:
    def __init__(self, cfg):
        self.cfg, self.token, self.exp = cfg, None, 0

    def login(self):
        url = "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + self.cfg["apiKey"]
        body = json.dumps({"email": self.cfg["email"], "password": self.cfg["password"], "returnSecureToken": True}).encode()
        req = urllib.request.Request(url, body, {"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=15) as r:
            j = json.load(r)
        self.token = j["idToken"]
        self.exp = time.time() + int(j.get("expiresIn", "3600")) - 300

    def put(self, data):
        if not self.token or time.time() > self.exp:
            self.login()
        data = dict(data)
        data["ts"] = {".sv": "timestamp"}  # Serverzeit von Firebase
        url = self.cfg["databaseURL"].rstrip("/") + "/room/system.json?auth=" + self.token
        req = urllib.request.Request(url, json.dumps(data).encode(), {"Content-Type": "application/json"}, method="PUT")
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                r.read()
        except urllib.error.HTTPError as e:
            if e.code == 401:
                self.token = None
            raise


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default=os.path.join(HERE, "config.json"))
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    cfg = {}
    if os.path.exists(a.config):
        cfg = json.load(open(a.config))
    elif not a.dry_run:
        sys.exit("config.json fehlt – config.example.json kopieren und ausfüllen (siehe README).")
    interval = max(10, int(cfg.get("interval_s", 30)))
    fb = Firebase(cfg) if not a.dry_run else None
    while True:
        data = collect(cfg)
        if a.dry_run:
            print(json.dumps(data, indent=2, ensure_ascii=False))
            return
        try:
            fb.put(data)
            print(time.strftime("%H:%M:%S"), "gesendet", flush=True)
        except Exception as e:
            print(time.strftime("%H:%M:%S"), "Fehler:", e, file=sys.stderr, flush=True)
        if a.once:
            return
        time.sleep(interval)


if __name__ == "__main__":
    main()
