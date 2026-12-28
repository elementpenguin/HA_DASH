# Kitchen card

A one-screen kitchen dashboard for Home Assistant, made for an iPad on its side (1024 x 768): calendar, cameras, lights, rooms, music, TVs and a photo screen saver, in one card.

![Home page with sample data](images/home.png)

A personal project, shared as it is. It has only been used in one home, with Home Assistant 2026.12. It also opens on a phone, but the iPad is what it is made for.

## Install

1. Copy `kitchen-card.js` and `LICENSE-flatwhite.txt` to `/config/www/kitchen-card/` in Home Assistant. If you had to create the `www` folder, restart Home Assistant once.
2. Settings > Dashboards > three dots > Resources > Add: `/local/kitchen-card/kitchen-card.js?v=1`, type JavaScript module.
3. Make a new, empty dashboard and paste in [example-dashboard.yaml](example-dashboard.yaml) with your own entities. Every part is optional.

After an update, raise the number after `?v=`, or tablets keep the old version.

`hacs.json` is there so it can be added as a custom repository (type Dashboard) in the Marketplace or HACS. That way is not tested yet.

## Optional parts

**Music search, playlists, moving music between speakers.** Needs [Music Assistant](https://www.music-assistant.io/) with its Home Assistant integration. Set `ma:` on each speaker, and `music:` to the integration's config entry id.

**Who is watching Plex.** Needs the Tautulli integration. Copy `scripts/plex_activity.py` to `/config/` and add to `configuration.yaml`:

```yaml
shell_command:
  plex_activity: python3 /config/plex_activity.py
```

Then set `plex: shell_command.plex_activity` on the card.

## Photo screen saver

Without a `photos:` section there is no screen saver and no Photos button. With one, but no pictures in the folder, the button stays hidden.

**From a folder:** put JPEG, PNG or WebP pictures in `/media/kitchen-photos` and set `folder:`. Start a file name with `p-` if the picture is upright, and two of them are shown side by side. Leave `sync:` out.

**From your own iCloud shared album:**

1. In Photos on your iPhone, make a shared album and turn on its public link. Copy the link. It should look like `https://photos.icloud.com/shared/album/...`; the older `www.icloud.com/sharedalbum/#...` links don't work with this script.
2. Save the link, and nothing else, in a file called `/config/.kitchen_photos_link`.
3. Copy `scripts/kitchen_photos.py` to `/config/` and add to `configuration.yaml`, under the same `shell_command:` as above if you have it:

   ```yaml
   shell_command:
     kitchen_photos: python3 /config/kitchen_photos.py
   ```

4. Restart Home Assistant, then add the `photos:` section with `sync: shell_command.kitchen_photos`.

New pictures follow within about an hour while the screen saver runs. Live Photos move once, videos play without sound.

Treat the album link like a password. Anyone who has it can see the photos, your name and iCloud address, and where the photos were taken unless you share them with Location turned off. Never put it in the dashboard settings or on GitHub.

The script reads the album the way Apple's own web page does, so it can stop working if Apple changes that page. Pictures already copied stay.

## Credits

The glass look comes from [Flatwhite](https://github.com/flatwhiteflow/flatwhite-ha) by Fabio Petriccione, MIT License, see `LICENSE-flatwhite.txt`. The rest is under the MIT License too, see `LICENSE`.
