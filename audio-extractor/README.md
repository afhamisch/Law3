# Audio Extractor

A small web app that pulls the audio track out of any video and saves it as
**MP3** or **M4A** (MP4 audio). Two ways to feed it a video:

1. **Upload a file** — MP4, MOV, AVI, MKV, WMV, WebM, and most other formats.
2. **Paste a URL** — YouTube, Vimeo, a direct link to a video file, or any of
   the many sites [yt-dlp](https://github.com/yt-dlp/yt-dlp) supports.

Useful for turning deposition videos, hearing recordings, or bodycam footage
into audio files you can listen to in the car or run through transcription.

## Setup (one time)

You need Python 3.10+ and **ffmpeg** installed:

- **Mac:** `brew install ffmpeg`
- **Windows:** `winget install ffmpeg` (or download from ffmpeg.org)
- **Linux:** `sudo apt install ffmpeg`

Then install the Python dependencies:

```bash
cd audio-extractor
pip install -r requirements.txt
```

## Run it

```bash
python app.py
```

Open **http://localhost:5000** in your browser, drop in a video or paste a
link, pick MP3 or M4A, and click **Extract audio**. The audio file downloads
automatically when it's done.

## Notes

- **MP3** plays on absolutely everything.
- **M4A** is the audio-only flavor of MP4 — same quality, usually smaller
  files. When the source video's audio is already AAC, the app copies it
  without re-encoding, so it's fast and lossless.
- Uploads up to 4 GB are accepted; long videos take longer to convert.
- Everything runs locally on your machine — no files are sent to any
  third-party service (URL downloads go straight from the source site to
  your computer).
- Only download from URLs when you have the right to use the content.
