# Om Rudra promotional video

30-second vertical advertisement, 1080 × 1920, 30 fps.

The music-only delivery file is `../om-rudra-ad-v1.mp4`. The narrated delivery file is `../om-rudra-ad-female-indian-voice.mp4`, using the synthetic Indian English female voice `en-IN-NeerjaNeural`. Narration is aligned to the six scenes and background music is reduced under the speech. Website service imagery is illustrative.

To rebuild the narrated version, install `edge-tts` and run `python marketing/videos/om-rudra-ad-v1/add_voiceover.py`. The six generated voice clips are cached locally; delete a clip before regenerating it after a script change. The exact timed narration is in `voiceover-script.txt`.

Edit `index.html` to change the text, timing, colors, or contact information. Assets are local so the composition does not depend on hosted logo URLs. `make_music.py` produces the original soundtrack.

Render from the repository root:

```powershell
npx --yes hyperframes render marketing/videos/om-rudra-ad-v1 --output marketing/videos/om-rudra-ad-v1/silent.mp4 --workers 1 --quality delivery
ffmpeg -i marketing/videos/om-rudra-ad-v1/silent.mp4 -i marketing/videos/om-rudra-ad-v1/assets/music.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest marketing/videos/om-rudra-ad-v1.mp4
```

Suggested caption:

Your next move, made simple. Home, office, car or bike—let’s plan it together. Get a free moving quote: +91 7033488691.

Optional voiceover script:

Planning a move? Start with a clear plan. With Om Rudra Packers and Movers, discuss packing, loading and transport for your home or office. Taking your car or bike along? Ask about your route and handover. Tell us what you’re moving, where, and when. Based in Patna. Call or WhatsApp seven zero three three four eight eight six nine one for a free moving quote.
