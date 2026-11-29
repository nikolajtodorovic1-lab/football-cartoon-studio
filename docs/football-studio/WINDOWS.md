# Football Cartoon Studio on Windows

Native Windows 10/11. No WSL, no bash, no macOS/Linux needed. Tested on Windows 11 Pro, RTX 4070, Node 24, Python 3.14, ffmpeg 8.

## Install (once)
1. Install the three tools (skip any you have), then open a **new** PowerShell:
   ```powershell
   winget install Gyan.FFmpeg OpenJS.NodeJS.LTS Python.Python.3.12
   ```
2. In the repository folder:
   ```powershell
   powershell -ExecutionPolicy Bypass -File setup.ps1
   ```
   It installs Playwright + Chromium into `kit\node_modules`, makes a Python environment in `%USERPROFILE%\.football-studio\venv`, downloads the Kokoro voice (~350 MB) and the Parakeet word-timing model (~650 MB), and ends with `fcs doctor`. `-NoModels` skips the downloads (then use `--engine sapi`). `-InstallMissing` lets it call winget for you.
3. Check any time: `.\fcs.cmd doctor`

## Use
```powershell
.\fcs.cmd build pilot_rico                 # the 45 s pilot, end to end
.\fcs.cmd build kid_from_sao_miguel        # a full 5-7 min story
.\fcs.cmd render kid_from_sao_miguel --only s014,s022   # re-render two scenes after an edit
.\fcs.cmd final kid_from_sao_miguel        # re-join + re-mux (seconds)
```
Results: `output\<story>.mp4` and `output\<story>.srt`.

## GPU
- Encoding uses **NVENC** (`h264_nvenc`) automatically when your ffmpeg has it and the driver works (`fcs doctor` says so); otherwise libx264 on the CPU. Force one with `--encoder x264|nvenc` or `render.encoder` in `studio/config.json`.
- Drawing happens in Chromium's canvas; `render.chromiumGpu: true` lets Chromium use GPU rasterisation where it can, and silently falls back to the CPU where it cannot. Nothing requires a GPU.
- Speed on an RTX 4070 + 24 threads: ~55-60 frames/s with 8 workers, i.e. a 6-minute video's picture renders in ~3-4 minutes; voice for ~80 lines takes ~2 minutes on the CPU.
- Kokoro and Parakeet run on the CPU (onnxruntime). That is fast enough; CUDA onnxruntime is not needed.

## Configuration
`studio\config.json` holds every tunable (resolution, encoder, quality, workers, character scale, depth of field, handheld amount, grain, vignette, captions, narrator voice, speed, scene padding, mix levels, loudness target, QC thresholds, where models live). A story can override `config`, `voice`, `audio`, `music` in its `story.json`. `FCS_HOME` (environment variable) moves the Python env + models.

## Troubleshooting
| Symptom | Cause / fix |
|---|---|
| `ImportError: DLL load failed ... Der Dateiname oder die Erweiterung ist zu lang` / *filename or extension is too long* | onnxruntime loaded from a too-deep folder (Windows MAX_PATH). Keep `FCS_HOME` short (default `%USERPROFILE%\.football-studio`). Do not put the venv inside the project folder. |
| `fcs.cmd` says the Python environment is missing | Run `setup.ps1`. |
| `running scripts is disabled on this system` | Use `powershell -ExecutionPolicy Bypass -File setup.ps1`; `fcs.cmd` is a batch file and needs no policy change. |
| `ffmpeg` / `node` not found right after installing | Open a new terminal (PATH is read at start). |
| `cannot load playwright` / browser missing | `cd kit; npm install; npx playwright install chromium` |
| NVENC errors (`No capable devices found`, `OpenEncodeSessionEx failed`) | Update the NVIDIA driver, or `--encoder x264`. Consumer GPUs allow several parallel sessions; lower `--workers` if a driver limits them. |
| A scene failed | `build\scenes\<id>.error.txt` has the reason and the page log; fix `story.json`, then `fcs render <story> --only <id>`. Validation errors name the bad field (unknown action, location, character...). |
| Voice sounds wrong for one line | Edit the line's text (or its `voice`) and run `fcs voice` again - only that line is re-synthesised. |
| Words out of sync | `fcs timeline` must run after `fcs voice`; `audio\manifest.json` shows `timing: parakeet n/m` per line (or `estimated` if the aligner is missing). |
| Kokoro model missing | `setup.ps1` again, or `fcs voice <story> --engine sapi` (built-in Windows voices, no download). |
| Video too short / long | 850-1000 words for 5.5-7 min; `voice.speed` (0.9-1.05) and `hold` per scene fine-tune pacing. |
| Chromium uses a lot of RAM | Each worker is one page (~300-500 MB); `--workers 4` on 16 GB machines. |
