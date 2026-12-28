"""Prints who is watching Plex right now, for the kitchen screen (shell_command.plex_activity in Home Assistant).

Read only. Uses the Tautulli address and key Home Assistant already has, so no key is kept here.
"""
import base64
import json
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

entries = json.load(open("/config/.storage/core.config_entries"))["data"]["entries"]
data = next(e["data"] for e in entries if e["domain"] == "tautulli")
base = f"{data['url'].rstrip('/')}/api/v2?apikey={data['api_key']}&cmd="


def poster(session):
    """The show's or film's poster as a small inline picture, so the key never reaches the screen."""
    img = (session.get("grandparent_thumb") if session.get("media_type") in ("episode", "track") else "") or session.get("thumb")
    if not img:
        return None
    query = urllib.parse.urlencode({"img": img, "width": 360, "height": 540, "fallback": "poster", "img_format": "jpg"})
    try:
        with urllib.request.urlopen(f"{base}pms_image_proxy&{query}", timeout=6) as r:
            kind = r.headers.get_content_type()
            raw = r.read(600_000)
        return f"data:{kind};base64,{base64.b64encode(raw).decode()}" if kind.startswith("image/") else None
    except Exception:  # a missing poster is fine
        return None


try:
    with urllib.request.urlopen(base + "get_activity", timeout=8) as r:
        sessions = json.load(r)["response"]["data"].get("sessions", [])
except Exception as err:  # never print the address: it holds the key
    raise SystemExit(f"Tautulli did not answer ({type(err).__name__})")

with ThreadPoolExecutor(4) as pool:
    posters = list(pool.map(poster, sessions))

out = []
for s, art in zip(sessions, posters):
    show = s.get("grandparent_title") or ""
    episode = s.get("media_type") == "episode"
    left = max(0, int(s.get("duration") or 0) - int(s.get("view_offset") or 0)) // 60000
    out.append({
        "title": show if episode and show else s.get("title") or "",
        "sub": (f"S{s.get('parent_media_index')} E{s.get('media_index')} \u00b7 {s.get('title')}" if episode else str(s.get("year") or "")),
        "summary": (s.get("summary") or "")[:400],
        "poster": art,
        "user": s.get("friendly_name") or "",
        "device": s.get("player") or s.get("product") or "",
        "state": s.get("state") or "",
        "progress": int(s.get("progress_percent") or 0),
        "left": left,
        "live": str(s.get("live")) == "1",
    })
print(json.dumps(out))
