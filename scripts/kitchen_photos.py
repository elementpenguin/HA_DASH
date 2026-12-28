"""Copies the kitchen iCloud shared album to Home Assistant for the photo screen saver (shell_command.kitchen_photos).

Read only on iCloud's side and needs no login: the album has a public link. The link is as good as a password, so it is
only in /config/.kitchen_photos_link on Home Assistant, never here. Uses the same requests as Apple's own album page, so it
can stop working if Apple changes that page; the photos already copied then stay.
"""
import hashlib
import json
import os
import pathlib
import re
import time
import urllib.parse
import urllib.request

LINK = pathlib.Path("/config/.kitchen_photos_link")
FOLDER = pathlib.Path("/media/kitchen-photos")
HOST = "https://ckdatabasews.icloud.com"
DB = "/database/1/com.apple.photos.cloud/production/"
HEADERS = {"Origin": "https://photos.icloud.com", "Content-Type": "text/plain", "User-Agent": "Mozilla/5.0"}
MOST = 500  # photos and videos kept
BIGGEST = {"jpg": 15_000_000, "mp4": 80_000_000}  # bytes; anything larger is skipped
STOP = time.monotonic() + 45  # Home Assistant ends a command after 60 seconds; the rest follows next time


def apple(url):
    host = urllib.parse.urlsplit(url)
    if host.scheme != "https" or not re.search(r"\.(icloud|icloud-content)\.com$", host.hostname or ""):
        raise ValueError("unexpected address")
    return url


def post(url, body):
    with urllib.request.urlopen(urllib.request.Request(apple(url), json.dumps(body).encode(), HEADERS), timeout=15) as r:
        return json.load(r)


def album():
    key = LINK.read_text().strip().rstrip("/").split("/")[-1].split("#")[-1]
    found = post(f"{HOST}{DB}public/records/resolve", {"shortGUIDs": [{"value": key}]})["results"][0]
    access = found["anonymousPublicAccess"]
    query = urllib.parse.urlencode({"publicAccessAuthToken": access["token"], "sharing_url_key": key, "remapEnums": "true"})
    url = f"{access['databasePartition']}{DB}shared/records/query?{query}"
    records, more = [], None
    for _ in range(40):
        body = {"zoneID": found["zoneID"], "resultsLimit": 100, "query": {
            "recordType": "CPLAssetAndMasterByAssetDateWithoutHiddenOrDeleted", "filterBy": [
                {"fieldName": "direction", "comparator": "EQUALS", "fieldValue": {"value": "ASCENDING", "type": "STRING"}},
                {"fieldName": "startRank", "comparator": "EQUALS", "fieldValue": {"value": 0, "type": "INT64"}}]}}
        if more:
            body["continuationMarker"] = more
        answer = post(url, body)
        records += answer["records"]
        more = answer.get("continuationMarker")
        if not more:
            return records
    raise ValueError("album too long")


def photos(records):
    """File name -> address. p = portrait, l = landscape; an edited photo gets a new name, so it is copied again.
    A Live Photo also gets its few seconds of video, same name with .mp4 (Apple's medium size, easier on an old iPad).
    A real video ends in -v: its poster picture (.jpg) and the video (.mp4)."""
    masters = {r["recordName"]: r["fields"] for r in records if r["recordType"] == "CPLMaster"}
    out = []
    for r in records:
        if r["recordType"] != "CPLAsset":
            continue
        own = r["fields"]
        master = masters.get(own.get("masterRef", {}).get("value", {}).get("recordName"), {})
        kind = str(master.get("itemType", {}).get("value", ""))
        film = bool(re.search("movie|video|mpeg|mp4", kind, re.I))
        # small pictures come without a medium size: then the original, if it is a JPEG
        choices = ["resJPEGMed"] + (["resJPEGThumb"] if film else ["resOriginal"] if kind == "public.jpeg" else [])
        found = next(((g, k) for k in choices for g in (own, master) if f"{k}Res" in g), None)
        if not found:
            continue
        size = lambda g, k: (g.get(f"{k}Width", {}).get("value", 0), g.get(f"{k}Height", {}).get("value", 0))
        pic = found[0][f"{found[1]}Res"]["value"]
        w, h = size(*found)
        mark = hashlib.sha256(f"{r['recordName']}{pic.get('fileChecksum')}".encode()).hexdigest()[:20]
        name = f"{'p' if h > w else 'l'}-{mark}{'-v' if film else ''}"
        files = {f"{name}.jpg": pic["downloadURL"].replace("${f}", "photo.jpg")}
        clip = next(((g, k) for k in (["resVidMed", "resVidSmall", "resOriginal"] if film else ["resVidMed"])
                     for g in (own, master) if f"{k}Res" in g), None)
        if film:
            if not clip or (clip[0][f"{clip[1]}Res"]["value"].get("size") or 0) > BIGGEST["mp4"]:
                continue
        elif clip:
            vw, vh = size(*clip)
            # a photo cropped after it was taken no longer matches its video: leave that one still
            if "resOriginalVidComplRes" not in master or not (w and h and vw and vh) or abs(w / h - vw / vh) >= 0.03:
                clip = None
        if clip:
            files[f"{name}.mp4"] = clip[0][f"{clip[1]}Res"]["value"]["downloadURL"].replace("${f}", "clip.mp4")
        out.append(files)
    return {n: u for files in out[-MOST:] for n, u in files.items()}


try:
    want = photos(album())
except Exception as err:  # never print the address: it holds the link
    raise SystemExit(f"The album did not answer ({type(err).__name__})")

FOLDER.mkdir(exist_ok=True)
have = {p.name for ext in ("jpg", "mp4") for p in FOLDER.glob(f"[pl]-*.{ext}")}
new = failed = 0
for name, url in sorted(want.items(), key=lambda x: x[0].endswith(".mp4")):  # pictures first
    if name in have:
        continue
    if time.monotonic() > STOP:
        break
    try:
        part, most, got = FOLDER / ".part", BIGGEST[name[-3:]], 0
        with urllib.request.urlopen(apple(url), timeout=12) as r, part.open("wb") as f:
            while block := r.read(1 << 20):
                if not got and (block[4:8] != b"ftyp" if name.endswith(".mp4") else block[:2] != b"\xff\xd8"):
                    raise ValueError("not a picture or video")
                got += len(block)
                if got > most or time.monotonic() > STOP + 8:
                    raise ValueError("too large or too slow")
                f.write(block)
        os.replace(part, FOLDER / name)
        new += 1
    except Exception:
        failed += 1
gone = have - set(want) if want else set()  # an empty answer never clears the folder
for name in gone:
    (FOLDER / name).unlink(missing_ok=True)
print(json.dumps({"files": len(want), "new": new, "removed": len(gone), "failed": failed}))
