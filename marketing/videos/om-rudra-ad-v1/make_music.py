"""Original gentle instrumental bed, generated without external recordings."""
import math, wave, struct
from pathlib import Path
rate=22050
chords=[(130.81,164.81,196),(110,130.81,164.81),(87.31,110,130.81),(98,123.47,146.83)]
out=bytearray()
for i in range(rate*30):
    t=i/rate
    chord=chords[int(t/4)%4]
    beat=t%0.5
    value=sum(math.sin(2*math.pi*f*t)*.032 for f in chord)
    note=chord[int(t*2)%3]*2
    value+=math.sin(2*math.pi*note*t)*math.exp(-beat*8)*.065
    value+=math.sin(2*math.pi*55*t)*math.exp(-beat*22)*.06
    fade=min(1,t/1.5,(30-t)/2)
    sample=int(max(-1,min(1,value*fade))*32767)
    out.extend(struct.pack('<h',sample))
with wave.open(str(Path(__file__).parent/'assets/music.wav'),'wb') as f:
    f.setnchannels(1);f.setsampwidth(2);f.setframerate(rate);f.writeframes(out)
