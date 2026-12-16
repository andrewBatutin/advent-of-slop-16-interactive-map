"""Render Vespers for the Soul to public/vespers.mp3.

Optional offline art tool. Requires NumPy, SciPy, and imageio-ffmpeg.
Pass a cache directory containing the VSCO 2 CE WAVs, or use --fetch to
populate it. The site itself only needs the rendered stereo master.
"""
import argparse
from functools import lru_cache
from pathlib import Path
import subprocess
from urllib import request, parse
import warnings
import imageio_ffmpeg
import numpy as np
from scipy import signal
from scipy.io import wavfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('cache', type=Path)
parser.add_argument('--fetch', action='store_true')
args = parser.parse_args()
ROOT = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/'
rate = 32000
rng = np.random.default_rng(1516)
warnings.filterwarnings('ignore', category=wavfile.WavFileWarning)

# Keys refer to the measured concert pitches. Different instruments in
# the collection use different octave numbering conventions.
sources = {}
def add(inst, directory, stems, keys):
    sources[inst] = {}
    for pitch, stem in zip(keys, stems, strict=True):
        path = args.cache / (stem + '.wav')
        if args.fetch and not path.exists():
            path.parent.mkdir(exist_ok=True, parents=True)
            request.urlretrieve(ROOT + parse.quote(directory + '/' + path.name), path)
        sources[inst][pitch] = path

add('flute', 'Keys/Organ/Quiet', [f'NT5_Man3Quiet_{n}_rr1' for n in range(122,165,6)], range(36,79,6))
add('great', 'Keys/Organ/Loud', [f'Rode_Man3Open_{n:02}' for n in range(7,44,6)], range(42,79,6))
add('pedal', 'Keys/Organ/Loud', [f'Rode_Pedal_{n}' for n in [13,19,25]], [36,42,48])
add('harp', 'Strings/Harp', [f'KSHarp_{n}_mf' for n in 'F2 C3 E3 G3 B3 D4 F4 A4 C5'.split()], [41,48,52,55,59,62,65,69,72])
add('cello', 'Strings/Cello Section/susvib', [f'susvib_{n}_v1_1' for n in 'E1 G1 B1 D2 F2 A2 C3 E3'.split()], [40,43,47,50,53,57,60,64])
add('violin', 'Strings/Violin Section/susVib', [f'VlnEns_susVib_{n}_v1' for n in 'B2 D3 F#3 A3 C4 E4'.split()], [59,62,66,69,72,76])
add('drum', 'VSCO 1 Percussion/drums/bass', ['bdrum3_mp_1'], [36])

# Each bar has one pedal note, three manual voices, and the melody.
# A colon specifies a duration in quarter notes. The first theme returns
# an octave up after a quiet bridge. D minor, with a Neapolitan cadence.
music = [
    (38,50,53,57, '62:1.5 64:.5 65 69'),
    (36,48,52,55, '67:2.5 65:.5 64'),
    (34,46,50,53, '62:2 60 58'),
    (33,45,52,55, '57:3 61'),
    (38,50,53,57, '62:1.5 64:.5 65 69'),
    (41,48,53,57, '72:2 70 69'),
    (43,50,55,58, '67 65 64 62'),
    (33,49,52,57, '61:2.5 57:.5 61'),
    (38,50,53,57, '62:3 69'),
    (46,50,53,58, '70:1.5 69:.5 65 62'),
    (43,50,55,58, '63:2 62 60'),
    (45,52,55,61, '61:3 64'),
    (41,48,53,57, '65:2 67:.5 69:.5 72'),
    (36,48,52,55, '70:2 69 67'),
    (34,46,50,53, '65:2 64 62'),
    (33,45,52,55, '61:3 57'),
    (38,45,50,53, '57:2 53 52'),
    (36,48,52,55, '55:1.5 53:.5 52 48'),
    (34,46,50,53, '50:2 53 58'),
    (43,46,51,55, '55:3 51'),
    (38,45,50,53, '50:1.5 52:.5 53 57'),
    (41,48,53,57, '60:2 58 57'),
    (40,46,52,55, '55 53 52 50'),
    (33,45,52,55, '49:3 57'),
    (38,50,53,57, '74:1.5 76:.5 77 81'),
    (36,48,52,55, '79:2.5 77:.5 76'),
    (34,46,50,53, '74:2 72 70'),
    (33,49,52,57, '69:3 73'),
    (38,50,53,57, '74:1.5 76:.5 77 81'),
    (41,48,53,57, '84:2 82 81'),
    (43,50,55,58, '79 77 76 74'),
    (33,49,52,55, '73:3 76'),
    (34,46,50,53, '77:2 76 74'),
    (43,46,51,55, '75:2.5 74:.5 72'),
    (45,50,53,57, '74:2 69 65'),
    (33,49,52,55, '64:3 61'),
    (38,50,53,57, '62:2 57 53'),
    (34,46,50,53, '50:3 53'),
    (33,49,52,57, '52:2 49:2'),
    (38,45,50,53, '50:4'),
]
tempi = [63,67,66,60, 66,68,66,61, 69,69,68,65, 70,70,67,60,
         56,60,61,59, 64,68,70,66, 70,72,71,69, 72,72,69,65,
         66,63,59,54, 58,56,52,44]
levels = [.68,.58,.6,.51,.76,.82,.83,.68, .84,.74,.78,.75,.83,.84,.8,.61,
          .46,.49,.56,.53,.61,.72,.86,.86, .96,.92,.9,.79,1,1,.96,.85,
          .89,.76,.67,.63,.57,.44,.37,.36]
bar = 1.82 + np.r_[0, np.cumsum(240/np.array(tempi))]
length = int((bar[-1]+6)*rate)
dry = np.zeros((2,length), np.float32)

def filter_audio(x, freq, kind='lowpass'):
    return signal.sosfilt(signal.butter(2, freq, btype=kind, fs=rate, output='sos'), x)

@lru_cache(None)
def recording(path):
    sr, samples = wavfile.read(path)
    samples = samples.astype(float)
    if samples.ndim == 2:
        samples = samples.mean(axis=1)
    samples = signal.resample_poly(samples, rate, sr)
    samples = filter_audio(samples, 29, 'highpass')
    samples /= np.sqrt(np.mean(samples[:rate]**2))
    start = np.argmax(abs(samples) > .07)
    return samples[max(start-int(.025*rate),0):].astype(np.float32)

def strike(pitch, t):
    """Tower bell with a minor third, hum and slightly stretched partials."""
    phase = t*(2*np.pi*440*2**((pitch-69)/12))
    wave = np.zeros_like(t)
    for ratio, vol, decay in [(.5,.62,3.1),(1,1,2.5),(1.197,.36,1.85),(1.502,.3,1.9),
                              (2.005,.73,1.26),(2.66,.29,.99),(3.04,.14,.83),(4.012,.21,.57),
                              (5.45,.13,.23),(6.5,.09,.2),(8.4,.15,.075)]:
        wave += vol*np.exp(-t/decay)*np.sin(phase*ratio+.4)
    return wave

def choir(pitch,t):
    # A small, slightly asynchronous choir singing a rounded vowel.
    wave = np.zeros_like(t)
    f0 = 440 * 2**((pitch-69)/12)
    for _ in range(4):
        freq = f0 * rng.uniform(.995,1.005)
        phase = 2*np.pi*(freq*t + freq*.00018*np.sin(t*rng.uniform(26,32)+rng.uniform(0,6)) +
                         freq*.0012*np.sin(t*rng.uniform(2,5)) + rng.random())
        for n in range(1, int(3400/freq)+1):
            power = sum(v*np.exp(-((n*freq-f)/width)**2)
                        for f,width,v in [(490,135,1),(880,155,.55),(2500,300,.25)])
            wave += (.07+power)/n*np.sin(phase*n)
    return wave / max(.1,np.sqrt(np.mean(wave**2)))

def note(inst,pitch,onset,duration,level,pan=0):
    onset += rng.uniform(.002,.028)
    attack,release = {'harp':(.004,.6),'drum':(.004,1),'bell':(.006,1),
                      'choir':(.56,.69),'cello':(.10,.26),'violin':(.16,.32)}.get(inst,(.055,.15))
    t = np.arange(round((duration+release)*rate))/rate
    if inst == 'bell':
        x = strike(pitch,t)
    elif inst == 'choir':
        x = choir(pitch,t)
    else:
        samples = sources[inst]
        base = min(samples,key=lambda k:abs(pitch-k))
        audio = recording(samples[base])
        speed = 2**((pitch-base+(.07 if inst=='harp' else 0))/12)
        x = np.interp(t*(rate*speed),np.arange(len(audio)),audio,right=0)
    env = np.sin(np.pi/2*np.clip(t/attack,0,1))**2
    env *= np.cos(np.pi/2*np.clip((t-duration)/release,0,1))**2
    if inst in ['violin','cello','choir']:
        env *= .65+.35*np.sin(np.pi*np.minimum(1,t/duration))
    signal_in = x*env*level*rng.uniform(.95,1.05)
    j = int(onset*rate)
    size = min(length-j,len(t))
    dry[:,j:j+size] += signal_in[:size]*np.sqrt([[1-pan],[1+pan]])

note('bell',50,0,7,1.08,-.19)
note('bell',62,1.01,5,.37,.48)

for i, (bass,tenor,alto,soprano,melody) in enumerate(music):
    t = bar[i]
    q = 60/tempi[i]
    v = levels[i]
    bridge = 16<=i<23
    climax = 23<=i<35
    chord = [tenor,alto,soprano]
    if i in [0,4,8,15,16,23,24,28,32,36,39]:
        note('bell',50 if i in [0,4,8,16,24,28,36,39] else bass+12,t,6,.9*v,-.23)
    if i in [0,8,12,23,24,28,32,36] or climax:
        note('drum',36,t,3,.56*v,.17)
    if not bridge and i<36:
        note('pedal',bass,t,q*3.79,.27*v,.02)
    note('flute',bass,t,q*3.9,.47*v)
    if not bridge or i>=20:
        for j,pitch in enumerate(chord):
            note('flute',pitch,t+j*.028,q*3.89,.30*v,j*.28-.27)
            if climax or 7<=i<=14 or i<2:
                note('great',pitch,t+j*.022,q*3.76,(.21 if climax else .2)*v,.3-j*.28)
    if (i<4 or 8<=i<20 or 22<=i<36):
        note('choir',alto,t,q*3.82,.26*v,-.42)
        note('choir',soprano,t+.14,q*3.73,.21*v,.45)
    if 8<=i<16 or 21<=i<36:
        note('violin',soprano+12,t,q*3.73,.25*v,-.36)
    if climax:
        note('cello',bass+12,t,q*2.72,.53*v,.19)
        note('cello',tenor,t+q*3,q*.81,.43*v,.19)
    harp = [bass+12,alto,soprano,tenor+12,soprano,alto,tenor+12,soprano]
    if i%2: harp[3:6] = [alto+12,tenor+12,soprano]
    if bridge:
        harp = [tenor,alto,soprano,tenor+12,alto+12,soprano+12,alto+12,tenor+12]
    for k,pitch in enumerate(harp):
        if (k%2==1 and not (bridge or climax or 5<=i<8)) or (i==39 and k>=4):
            continue
        note('harp',pitch,t+q*k/2,q*1.86,(.46 if bridge else .31)*v,-.44)
    offset = 0
    for item in melody.split():
        pitch,_,dur = item.partition(':')
        n = int(pitch)
        beats = float(dur or 1)
        here = t+q*offset
        if i<24 or i>=35:
            note('cello',n,here,q*beats*.94,.64*v,.25)
            note('flute',n+12 if bridge else n,here,q*beats*.91,.23*v,-.25)
        else:
            note('violin',n,here,q*beats*.95,.57*v,-.22)
            note('great',n-12,here,q*beats*.9,.44*v,.27)
        if i in (0,4,8,12,28,32,36,39) and offset==0:
            note('harp',n+12 if n<70 else n,here,3,.34*v,.3)
        offset += beats
    assert offset==4

# Early reflections followed by a diffuse, frequency-dependent cathedral tail.
out = dry.copy()
for channel in range(2):
    t = np.arange(rate*6)/rate
    ir = rng.normal(size=t.size)
    ir = filter_audio(ir,3800)*np.exp(-t*1.95)+filter_audio(ir,1050)*np.exp(-t*1.36)
    ir *= np.clip((t-.056)/.095,0,1)
    ir /= np.sqrt(np.sum(ir**2))
    for m in range(12):
        ir[int(rate*rng.uniform(.025,.11))] += rng.uniform(.03,.12)
    source = dry[channel]*.56+dry[1-channel]*.44
    wet = signal.oaconvolve(source, ir.astype(np.float32))[:length]
    wet = filter_audio(wet,150,'highpass')
    out[channel] = filter_audio(dry[channel]+wet*.45,35,'highpass')

out /= np.sqrt(np.mean(out**2)) * 5.0
out = np.tanh(.81*out)*.92
out[:,-rate*4:] *= np.linspace(1,0,rate*4)**2
print('Duration, seconds:',round(length/rate,2))
print('Peak, RMS dBFS:',20*np.log10([abs(out).max(),np.sqrt(np.mean(out**2))]))
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-',
                '-codec:a','libmp3lame','-b:a','144k','-metadata','title=Vespers for the Soul','public/vespers.mp3'],
               input=out.T.astype('<f4').tobytes(),check=True)
