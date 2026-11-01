"""Generate Indian English narration and mix it to the existing scene timings."""
import asyncio, json, subprocess, wave, array
from pathlib import Path
import edge_tts

BASE=Path(__file__).resolve().parent
VOICE='en-IN-NeerjaNeural'
SCENES=[
    (0,5,'Planning a move? With Om Rudra, make your next move simple.'),
    (5,5,'Home shifting, with packing, loading and transport planned around you.'),
    (10,5,"Moving your office? Let's plan a fresh start for your team."),
    (15,5,"Taking your car or bike? Let's plan pickup and handover."),
    (20,4,"Tell us where you're moving, and when."),
    (24,6,'Based in Patna. Call or WhatsApp Om Rudra for your free moving quote.'),
]

def run(args):
    return subprocess.run(args,check=True,capture_output=True,text=True).stdout

async def main():
    files=[]
    for i,(start,slot,text) in enumerate(SCENES):
        path=BASE/'assets'/f'voice-{i}.mp3'
        if not path.exists():
            await edge_tts.Communicate(text,VOICE,rate='+0%',pitch='+0Hz').save(str(path))
        duration=float(json.loads(run(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(path)]))['format']['duration'])
        tempo=max(1,duration/(slot-.45))
        files.append((path,tempo,int((start+.18)*1000)))
        print(f'Scene {i+1}: {duration:.2f}s; tempo {tempo:.3f}',flush=True)
    music_path=BASE/'assets/music-48k.wav'
    run(['ffmpeg','-v','error','-y','-i',str(BASE/'assets/music.wav'),'-ar','48000','-ac','1',str(music_path)])
    with wave.open(str(music_path),'rb') as wav:
        music=array.array('h',wav.readframes(wav.getnframes()))
    narration=[0]*(48000*30)
    gain=[.45]*(48000*30)
    for i,(path,tempo,delay) in enumerate(files):
        decoded=BASE/'assets'/f'voice-{i}.wav'
        run(['ffmpeg','-v','error','-y','-i',str(path),'-af',f'atempo={tempo:.5f}', '-ar','48000','-ac','1',str(decoded)])
        with wave.open(str(decoded),'rb') as wav:
            samples=array.array('h',wav.readframes(wav.getnframes()))
        offset=int(delay*48)
        for j,sample in enumerate(samples):
            if offset+j<len(narration):
                narration[offset+j]+=sample
                gain[offset+j]=.18
    mixed=array.array('h',(max(-30000,min(30000,int(narration[i]+music[i]*gain[i]))) for i in range(len(narration))))
    with wave.open(str(BASE/'assets/voiceover-mix.wav'),'wb') as wav:
        wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(48000);wav.writeframes(mixed.tobytes())
    run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(BASE/'silent.mp4'),'-i',str(BASE/'assets/voiceover-mix.wav'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',str(BASE.parent/'om-rudra-ad-female-indian-voice.mp4')])
    (BASE/'voiceover-script.txt').write_text('\n\n'.join(f'{s:02d}–{s+d:02d}s: {t}' for s,d,t in SCENES),encoding='utf-8')
    print('Voiceover video complete.',flush=True)

asyncio.run(main())
