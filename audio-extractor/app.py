"""
Audio Extractor — pull the audio track out of a video file or a video URL.

Two ways to use it:
  1. Upload a video file (MP4, MOV, AVI, MKV, WMV, WebM, ...)
  2. Paste a URL (YouTube, Vimeo, a direct link to a video file, and most
     other sites yt-dlp supports)

Output formats:
  - MP3  (plays anywhere)
  - M4A  (MP4 audio — same quality family, smaller files; when the source
          audio is already AAC it is copied without re-encoding)

Run it:
    pip install -r requirements.txt   # also needs ffmpeg on your PATH
    python app.py
Then open http://localhost:5000
"""

import re
import shutil
import subprocess
import tempfile
import uuid
from pathlib import Path

from flask import Flask, abort, after_this_request, render_template, request, send_file

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4 * 1024 * 1024 * 1024  # 4 GB uploads

ALLOWED_FORMATS = {"mp3", "m4a"}
VIDEO_EXTENSIONS = {
    ".mp4", ".mov", ".avi", ".mkv", ".wmv", ".webm", ".m4v", ".mpg",
    ".mpeg", ".flv", ".3gp", ".ts", ".mts", ".vob", ".ogv", ".asf",
}


def safe_stem(name: str) -> str:
    """Filename stem stripped to characters safe on every OS."""
    stem = Path(name).stem
    stem = re.sub(r"[^\w\s.-]", "", stem).strip() or "audio"
    return stem[:120]


def source_audio_codec(path: Path) -> str | None:
    """Codec of the first audio stream, or None if the file has no audio."""
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "a:0",
         "-show_entries", "stream=codec_name",
         "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        capture_output=True, text=True,
    )
    codec = result.stdout.strip()
    return codec or None


def extract_audio_ffmpeg(src: Path, fmt: str, out_dir: Path) -> Path:
    """Extract the audio track of a local video into MP3 or M4A."""
    codec = source_audio_codec(src)
    if codec is None:
        raise ValueError("This video has no audio track.")

    out = out_dir / f"{safe_stem(src.name)}.{fmt}"
    if fmt == "m4a" and codec == "aac":
        # Source audio is already AAC: copy the stream, no quality loss.
        audio_args = ["-codec:a", "copy"]
    elif fmt == "m4a":
        audio_args = ["-codec:a", "aac", "-b:a", "192k"]
    else:
        audio_args = ["-codec:a", "libmp3lame", "-q:a", "2"]

    result = subprocess.run(
        ["ffmpeg", "-y", "-i", str(src), "-vn", *audio_args, str(out)],
        capture_output=True, text=True,
    )
    if result.returncode != 0 or not out.exists():
        raise ValueError(f"ffmpeg failed: {result.stderr[-500:]}")
    return out


def extract_audio_from_url(url: str, fmt: str, out_dir: Path) -> Path:
    """Download a video from a URL and extract its audio via yt-dlp."""
    import yt_dlp

    opts = {
        "format": "bestaudio/best",
        "outtmpl": str(out_dir / "%(title).120B.%(ext)s"),
        "postprocessors": [{
            "key": "FFmpegExtractAudio",
            "preferredcodec": fmt,
            "preferredquality": "192",
        }],
        "restrictfilenames": True,
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        ydl.download([url])

    files = list(out_dir.glob(f"*.{fmt}"))
    if not files:
        raise ValueError("Could not extract audio from that URL.")
    return files[0]


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/extract")
def extract():
    fmt = request.form.get("format", "mp3").lower()
    if fmt not in ALLOWED_FORMATS:
        abort(400, "Format must be mp3 or m4a.")

    work_dir = Path(tempfile.mkdtemp(prefix="audio-extract-"))

    @after_this_request
    def cleanup(response):
        shutil.rmtree(work_dir, ignore_errors=True)
        return response

    try:
        url = (request.form.get("url") or "").strip()
        upload = request.files.get("video")

        if upload and upload.filename:
            ext = Path(upload.filename).suffix.lower()
            if ext not in VIDEO_EXTENSIONS:
                abort(400, f"Unsupported file type: {ext or '(none)'}")
            src = work_dir / f"upload-{uuid.uuid4().hex}{ext}"
            upload.save(src)
            out = extract_audio_ffmpeg(src, fmt, work_dir)
            download_name = f"{safe_stem(upload.filename)}.{fmt}"
        elif url:
            if not url.lower().startswith(("http://", "https://")):
                abort(400, "URL must start with http:// or https://")
            out = extract_audio_from_url(url, fmt, work_dir)
            download_name = out.name
        else:
            abort(400, "Provide a video file or a URL.")

        mimetype = "audio/mpeg" if fmt == "mp3" else "audio/mp4"
        return send_file(out, as_attachment=True,
                         download_name=download_name, mimetype=mimetype)
    except ValueError as exc:
        abort(422, str(exc))
    except Exception as exc:  # yt-dlp raises its own error types
        abort(422, f"Extraction failed: {exc}")


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
